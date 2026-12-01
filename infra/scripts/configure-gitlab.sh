#!/usr/bin/env bash
set -euo pipefail
umask 077

APP_NAME=thoughty
GITLAB_PROJECT_PATH="${GITLAB_PROJECT_PATH:-swirl/$APP_NAME}"
GITLAB_NAMESPACE="${GITLAB_NAMESPACE:-${GITLAB_PROJECT_PATH%/*}}"
GITLAB_URL="${GITLAB_URL:-}"
GITLAB_REGISTRY_HOST="${GITLAB_REGISTRY_HOST:-registry.swirlit.dev}"
REGISTRY_DEPLOY_TOKEN_NAME="${REGISTRY_DEPLOY_TOKEN_NAME:-$APP_NAME-cluster-pull}"
INFRA_NAMESPACE="${INFRA_NAMESPACE:-infra}"
APP_NAMESPACE="${APP_NAMESPACE:-apps}"
VAULT_POD="${VAULT_POD:-vault-0}"
VAULT_TOKEN_FILE="${VAULT_BOOTSTRAP_TOKEN_FILE:-/var/lib/swirl-cloud/vault-bootstrap-token}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPOSITORY_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"

info() { printf '[INFO] %s\n' "$*"; }
fail() { printf '[ERROR] %s\n' "$*" >&2; exit 1; }

for command_name in curl git jq kubectl openssl sudo; do
  command -v "$command_name" >/dev/null || fail "$command_name is required"
done

[[ -n "${GITLAB_ADMIN_TOKEN:-}" ]] || \
  fail "Set GITLAB_ADMIN_TOKEN to an API token that can manage $GITLAB_PROJECT_PATH"
sudo test -s "$VAULT_TOKEN_FILE" || fail "Vault bootstrap token is missing from $VAULT_TOKEN_FILE"

if [[ -z "$GITLAB_URL" ]]; then
  gitlab_service_ip="$(kubectl get service gitlab -n "$INFRA_NAMESPACE" -o jsonpath='{.spec.clusterIP}')"
  [[ -n "$gitlab_service_ip" ]] || fail "Unable to resolve the internal GitLab service"
  GITLAB_URL="http://$gitlab_service_ip"
fi

work_dir="$(mktemp -d /tmp/$APP_NAME-gitlab.XXXXXX)"
trap 'rm -r -- "$work_dir"; unset GITLAB_ADMIN_TOKEN vault_token registry_password' EXIT
api_config="$work_dir/curl-api.conf"
printf 'silent\nshow-error\nheader = "PRIVATE-TOKEN: %s"\n' "$GITLAB_ADMIN_TOKEN" > "$api_config"

api_json() {
  local method="$1" path="$2"
  shift 2
  curl --config "$api_config" --fail-with-body --request "$method" \
    "$GITLAB_URL/api/v4/$path" "$@"
}

encoded_project_path="$(jq -rn --arg value "$GITLAB_PROJECT_PATH" '$value|@uri')"
project_status="$(curl --config "$api_config" --request GET \
  --output "$work_dir/project.json" --write-out '%{http_code}' \
  "$GITLAB_URL/api/v4/projects/$encoded_project_path")"
case "$project_status" in
  200)
    info "Using existing GitLab project $GITLAB_PROJECT_PATH"
    ;;
  404)
    api_json GET "namespaces?search=$GITLAB_NAMESPACE&per_page=100" > "$work_dir/namespaces.json"
    namespace_id="$(jq -er --arg path "$GITLAB_NAMESPACE" \
      '.[] | select(.full_path==$path) | .id' "$work_dir/namespaces.json" | head -n 1)"
    info "Creating GitLab project $GITLAB_PROJECT_PATH"
    jq -n --arg name "$APP_NAME" --arg path "$APP_NAME" --argjson namespace_id "$namespace_id" \
      '{name:$name,path:$path,namespace_id:$namespace_id,visibility:"public",container_registry_access_level:"private",package_registry_access_level:"private",builds_access_level:"enabled",ci_push_repository_for_job_token_allowed:true}' \
      > "$work_dir/create-project.json"
    api_json POST projects --header 'Content-Type: application/json' \
      --data-binary "@$work_dir/create-project.json" > "$work_dir/project.json"
    ;;
  *)
    cat "$work_dir/project.json" >&2
    fail "GitLab returned HTTP $project_status while looking up $GITLAB_PROJECT_PATH"
    ;;
esac

project_id="$(jq -er '.id' "$work_dir/project.json")"
current_visibility="$(jq -er '.visibility' "$work_dir/project.json")"
jq -n --arg current_visibility "$current_visibility" \
  '{container_registry_access_level:"private",package_registry_access_level:"private",builds_access_level:"enabled",ci_push_repository_for_job_token_allowed:true,shared_runners_enabled:true}
   + if $current_visibility == "public" then {} else {visibility:"public"} end' \
  > "$work_dir/update-project.json"
api_json PUT "projects/$project_id" --header 'Content-Type: application/json' \
  --data-binary "@$work_dir/update-project.json" >/dev/null

api_json GET "projects/$project_id/runners?type=instance_type&per_page=100" > "$work_dir/runners.json"
jq -e '.[] | select(.description == "swirl-cloud-kubernetes")' \
  "$work_dir/runners.json" >/dev/null || \
  fail "The swirl-cloud instance runner is not enabled for $GITLAB_PROJECT_PATH"

vault_token="$(sudo cat "$VAULT_TOKEN_FILE")"
registry_username="$({ printf '%s\n' "$vault_token"; } | \
  kubectl exec -i -n "$INFRA_NAMESPACE" "$VAULT_POD" -- sh -ceu "
    IFS= read -r VAULT_TOKEN
    export VAULT_TOKEN VAULT_ADDR=http://127.0.0.1:8200
    vault kv get -field=username secret/apps/$APP_NAME/registry 2>/dev/null || true
  ")"
registry_password="$({ printf '%s\n' "$vault_token"; } | \
  kubectl exec -i -n "$INFRA_NAMESPACE" "$VAULT_POD" -- sh -ceu "
    IFS= read -r VAULT_TOKEN
    export VAULT_TOKEN VAULT_ADDR=http://127.0.0.1:8200
    vault kv get -field=password secret/apps/$APP_NAME/registry 2>/dev/null || true
  ")"

api_json GET "projects/$project_id/deploy_tokens" > "$work_dir/deploy-tokens.json"
deploy_token_id="$(jq -r --arg name "$REGISTRY_DEPLOY_TOKEN_NAME" \
  '.[] | select(.name==$name and .revoked==false) | .id' "$work_dir/deploy-tokens.json" | head -n 1)"
if [[ -z "$deploy_token_id" || -z "$registry_username" || -z "$registry_password" ]]; then
  if [[ -n "$deploy_token_id" ]]; then
    info "Rotating the managed registry pull token"
    api_json DELETE "projects/$project_id/deploy_tokens/$deploy_token_id" >/dev/null
  else
    info "Creating the managed registry pull token"
  fi
  api_json POST "projects/$project_id/deploy_tokens" \
    --form-string "name=$REGISTRY_DEPLOY_TOKEN_NAME" \
    --form-string "username=$APP_NAME-cluster-pull" \
    --form-string 'scopes[]=read_registry' > "$work_dir/deploy-token.json"
  registry_username="$(jq -er '.username' "$work_dir/deploy-token.json")"
  registry_password="$(jq -er '.token' "$work_dir/deploy-token.json")"
fi

{ printf '%s\n%s\n%s\n%s\n' \
    "$vault_token" "$GITLAB_REGISTRY_HOST" "$registry_username" "$registry_password"; } | \
  kubectl exec -i -n "$INFRA_NAMESPACE" "$VAULT_POD" -- sh -ceu "
    IFS= read -r VAULT_TOKEN
    IFS= read -r registry
    IFS= read -r username
    IFS= read -r password
    export VAULT_TOKEN VAULT_ADDR=http://127.0.0.1:8200
    vault kv put secret/apps/$APP_NAME/registry \\
      registry=\"\$registry\" username=\"\$username\" password=\"\$password\" >/dev/null
  "
unset registry_password

# The variables in this quoted program expand inside the Vault pod.
# shellcheck disable=SC2016
if ! { printf '%s\n' "$vault_token"; } | \
  kubectl exec -i -n "$INFRA_NAMESPACE" "$VAULT_POD" -- sh -ceu '
    IFS= read -r VAULT_TOKEN
    export VAULT_TOKEN VAULT_ADDR=http://127.0.0.1:8200
    vault kv get secret/apps/thoughty/database >/dev/null 2>&1
  '; then
  info "Creating Thoughty database credentials in Vault"
  database_password="$(openssl rand -hex 24)"
  { printf '%s\n%s\n' "$vault_token" "$database_password"; } | \
    kubectl exec -i -n "$INFRA_NAMESPACE" "$VAULT_POD" -- sh -ceu '
      IFS= read -r VAULT_TOKEN
      IFS= read -r database_password
      export VAULT_TOKEN VAULT_ADDR=http://127.0.0.1:8200
      vault kv put secret/apps/thoughty/database \
        POSTGRES_USER=thoughty POSTGRES_PASSWORD="$database_password" POSTGRES_DB=journal >/dev/null
    '
  unset database_password
fi

# The variables in this quoted program expand inside the Vault pod.
# shellcheck disable=SC2016
if ! { printf '%s\n' "$vault_token"; } | \
  kubectl exec -i -n "$INFRA_NAMESPACE" "$VAULT_POD" -- sh -ceu '
    IFS= read -r VAULT_TOKEN
    export VAULT_TOKEN VAULT_ADDR=http://127.0.0.1:8200
    vault kv get secret/apps/thoughty/app >/dev/null 2>&1
  '; then
  info "Creating Thoughty application secrets in Vault"
  jwt_secret="$(openssl rand -hex 48)"
  refresh_secret="$(openssl rand -hex 48)"
  two_factor_secret="$(openssl rand -hex 32)"
  unsubscribe_secret="$(openssl rand -hex 32)"
  config_encryption_secret="$(openssl rand -hex 32)"
  { printf '%s\n%s\n%s\n%s\n%s\n%s\n' \
      "$vault_token" "$jwt_secret" "$refresh_secret" "$two_factor_secret" "$unsubscribe_secret" "$config_encryption_secret"; } | \
    kubectl exec -i -n "$INFRA_NAMESPACE" "$VAULT_POD" -- sh -ceu '
      IFS= read -r VAULT_TOKEN
      IFS= read -r jwt_secret
      IFS= read -r refresh_secret
      IFS= read -r two_factor_secret
      IFS= read -r unsubscribe_secret
      IFS= read -r config_encryption_secret
      export VAULT_TOKEN VAULT_ADDR=http://127.0.0.1:8200
      vault kv put secret/apps/thoughty/app \
        JWT_SECRET="$jwt_secret" \
        REFRESH_SECRET="$refresh_secret" \
        TWO_FACTOR_SECRET="$two_factor_secret" \
        UNSUBSCRIBE_SECRET="$unsubscribe_secret" \
        CONFIG_ENCRYPTION_SECRET="$config_encryption_secret" \
        S3_ACCESS_KEY="" S3_SECRET_KEY="" OPENROUTER_API_KEY="" \
        GOOGLE_DRIVE_CLIENT_ID="" GOOGLE_DRIVE_CLIENT_SECRET="" \
        ONEDRIVE_CLIENT_ID="" ONEDRIVE_CLIENT_SECRET="" \
        DROPBOX_CLIENT_ID="" DROPBOX_CLIENT_SECRET="" \
        SMTP_HOST="" SMTP_PORT=587 SMTP_USER="" SMTP_PASS="" SMTP_FROM="" \
        WEB_PUSH_VAPID_PUBLIC_KEY="" WEB_PUSH_VAPID_PRIVATE_KEY="" WEB_PUSH_SUBJECT="" >/dev/null
    '
  unset jwt_secret refresh_secret two_factor_secret unsubscribe_secret config_encryption_secret
fi

if ! { printf '%s\n' "$vault_token"; } | \
  kubectl exec -i -n "$INFRA_NAMESPACE" "$VAULT_POD" -- sh -ceu '
    IFS= read -r VAULT_TOKEN
    export VAULT_TOKEN VAULT_ADDR=http://127.0.0.1:8200
    vault kv get secret/apps/thoughty/backup >/dev/null 2>&1
  '; then
  info "Creating the empty Thoughty backup credential contract in Vault"
  { printf '%s\n' "$vault_token"; } | \
    kubectl exec -i -n "$INFRA_NAMESPACE" "$VAULT_POD" -- sh -ceu '
      IFS= read -r VAULT_TOKEN
      export VAULT_TOKEN VAULT_ADDR=http://127.0.0.1:8200
      vault kv put secret/apps/thoughty/backup \
        POSTGRES_BACKUP_ACCESS_KEY="" POSTGRES_BACKUP_SECRET_KEY="" >/dev/null
    '
fi

# The variables in this quoted program expand inside the Vault pod.
# shellcheck disable=SC2016
if ! { printf '%s\n' "$vault_token"; } | \
  kubectl exec -i -n "$INFRA_NAMESPACE" "$VAULT_POD" -- sh -ceu '
    IFS= read -r VAULT_TOKEN
    export VAULT_TOKEN VAULT_ADDR=http://127.0.0.1:8200
    vault kv get secret/apps/thoughty/unleash >/dev/null 2>&1
  '; then
  info "Creating the Unleash database and admin credentials in Vault"
  unleash_database_password="$(openssl rand -hex 24)"
  unleash_admin_password="$(openssl rand -hex 24)"
  { printf '%s\n%s\n%s\n' "$vault_token" "$unleash_database_password" "$unleash_admin_password"; } | \
    kubectl exec -i -n "$INFRA_NAMESPACE" "$VAULT_POD" -- sh -ceu '
      IFS= read -r VAULT_TOKEN
      IFS= read -r unleash_database_password
      IFS= read -r unleash_admin_password
      export VAULT_TOKEN VAULT_ADDR=http://127.0.0.1:8200
      vault kv put secret/apps/thoughty/unleash \
        DATABASE_USERNAME=thoughty_unleash DATABASE_PASSWORD="$unleash_database_password" \
        DATABASE_NAME=unleash UNLEASH_DEFAULT_ADMIN_PASSWORD="$unleash_admin_password" >/dev/null
    '
  unset unleash_database_password unleash_admin_password
fi

git -C "$REPOSITORY_ROOT" show HEAD:.gitlab-ci.yml >/dev/null
GITLAB_URL="$GITLAB_URL" "$SCRIPT_DIR/configure-code-quality.sh"
GITLAB_URL="$GITLAB_URL" "$SCRIPT_DIR/configure-repository-sync.sh"
kubectl apply -f "$REPOSITORY_ROOT/infra/argocd/application.yaml"
if kubectl get externalsecret thoughty-registry-auth -n "$APP_NAMESPACE" >/dev/null 2>&1; then
  kubectl annotate externalsecret thoughty-registry-auth -n "$APP_NAMESPACE" \
    force-sync="$(date +%s)" --overwrite >/dev/null
fi

info "$APP_NAME GitLab project, bidirectional GitHub sync, SonarQube reporting, registry pull secret, runner access, and Argo CD application are configured"
