# Deployment Guide

Thoughty runs on the shared K3s platform [`swirl-cloud`](https://github.com/chefzaid/swirl-cloud) at `https://thoughty.swirlit.dev`. The platform provides shared services (GitLab, Argo CD, Vault, Traefik, PostgreSQL, Redis, Keycloak, monitoring). This repository owns CI, Vault contracts, the Argo CD `Application`, manifests, and DNS. Day-2 work is in the [Operations Runbook](./operations.md); first-time setup is in [Repository Onboarding](./onboarding.md).

## Workloads and Profiles

| Workload | Notes |
|---|---|
| `thoughty-web` | NGINX serving the React build; 2 replicas |
| `thoughty-server` | NestJS API on port `3001`; 2 replicas |
| `thoughty-cloud-sync-worker` | same image as the API; runs cloud sync, memoir delivery, and the recycle-bin and account purges; always 1 replica |
| `postgres-backup` | daily `pg_dump` CronJob; suspended in production until configured |
| `thoughty-unleash` | Unleash feature flag server on port `4242`, swirl-cloud only, internal (no Ingress); 1 replica. See [Operations › Unleash](./operations.md#unleash) |

| Profile | Use |
|---|---|
| `infra/k8s/overlays/swirl-cloud` | production in `apps`, deployed by Argo CD |
| `infra/k8s/overlays/swirl-cloud-canary` | canary, applied by hand on top of production |
| `infra/overlays/ha` | opt-in multi-node production |
| `infra/k8s/overlays/standalone` | independent install in `thoughty` |

Overlays build on `infra/k8s/base` and `infra/k8s/components`. Render one with `kubectl kustomize <dir>`.

### Shutdown

Kubernetes stops an API pod (rollout, eviction, node drain) with its `preStop` hook, a 5-second `sleep` that keeps it serving while the Service and the ingress stop routing to it, then a `SIGTERM`. Node is PID 1 in the container (the image's exec-form `CMD`, or `exec node` where `infra/k8s/base/server.yaml` and the canary source Vault secrets first), so it receives the signal itself. The API (`thoughty-server/src/graceful-shutdown.ts`) then waits for the emails it is still sending in the background (sign-up links and notices, password reset links, new-browser sign-in emails), closes the real-time sockets (`1001`, so the browsers reconnect to another pod) and its `LISTEN` connection, closes the HTTP listener once the requests in progress finish, closes the database pool and the Redis connection (closed at once rather than with a `QUIT`, which would wait for a Redis that is reconnecting or stalled), and exits with code 0. `terminationGracePeriodSeconds: 60` bounds the whole stop, `preStop` included; past it Kubernetes kills the container. The worker handles `SIGTERM` the same way in `cloud-sync-worker.ts`, waiting for its current runs.

## Production Desired State

Argo CD syncs `infra/k8s/overlays/swirl-cloud` from `main` of `swirl/thoughty` into `apps`, with prune and self-heal. Sync order:

1. Wave `-2`: ConfigMap and External Secrets.
2. Wave `-1`: `thoughty-db-setup` hook creates the `thoughty` role and database if missing.
3. Wave `0`: `thoughty-db-migrate` hook runs `node dist/scripts/migrate.js` from the release image.
4. Wave `1`: API, web, and worker Deployments.
5. Waves `2` to `4`: Unleash, after the app so it never holds back an API rollout: its ExternalSecret and NetworkPolicy, the `thoughty-unleash-db-setup` hook (its role and database, as wave `-1` does for the app's), then its Deployment and Service.
6. The log dashboard ConfigMap is labeled `swirl-cloud.io/kibana-saved-objects`: the platform's application discovery imports it within a minute, and Thoughty holds no Kibana credential.

The sync, and so the release pipeline's wait for a Healthy application, still needs Unleash healthy: create Vault `apps/thoughty/unleash` before the first sync that includes it ([Operations › Unleash](./operations.md#unleash)). Unleash runs `docker.io/unleashorg/unleash-server:8.3.1`, pinned by its multi-arch index digest under `images:` like the PostgreSQL client.

The setup hook and the `postgres-backup` CronJob run the PostgreSQL client image set under `images:` in the overlay's `kustomization.yaml`: `docker.io/library/postgres:18.6-alpine3.24`, pinned by its multi-arch index digest (amd64 and arm64 among others), not a single-platform manifest. Its major version must be at least the platform server's (PostgreSQL 18), or `pg_dump` refuses to dump. To update it, take the tag's index digest (the `Docker-Content-Digest` of the tag's manifest, or `digest` from `https://hub.docker.com/v2/repositories/library/postgres/tags/<tag>`), scan it as in [Security](./security.md#container-images), and change `newTag` and `digest` together.

The UI and `/api` are public, so local accounts can register and sign in. Only `/api/auth/sso` (`overlays/swirl-cloud/sso-ingress.yaml`, and the matching canary routes) goes through the `thoughty-sso` ForwardAuth Middleware and the shared Keycloak OAuth2 Proxy; as the longer path it wins over `/api` (see [Security](./security.md#authentication-and-sessions)). Every route caps request bodies at 10 MiB (`thoughty-upload-limit`), except `POST /api/attachments/upload`: its own Ingress (`thoughty-upload-ingress`, exact path, patched by `overlays/swirl-cloud/upload-ingress-patch.yaml`; the canary IngressRoute has the matching routes) uses `thoughty-video-upload-limit`, 51 MiB, for videos of up to 50 MB with their multipart framing; the Markdown archive import's `POST /api/io/archive/preview` and `/import` are on the same Ingress (and the same canary routes), for archives of up to 50 MB (`importArchiveMb`). Those routes write the archive to `/tmp` too, so allow room there for a few 50 MB archives at once. Traefik's buffering middleware keeps the first 1 MiB of a body in memory and the rest on disk. The API writes each upload to `/tmp` (the pod's `tmp` emptyDir, as the root filesystem is read-only) and streams it to object storage, so a video never sits whole in the server's 512 Mi of memory; allow `/tmp` room for a few concurrent 50 MB uploads. Where the web image's NGINX proxies `/api` itself, it allows 51 MB bodies (`client_max_body_size`). The real-time socket (`/api/realtime`) has its own Ingress too, `thoughty-realtime-ingress`, without the buffering middleware (and the matching canary routes), and its own NGINX location that passes the upgrade ([Operations](./operations.md#real-time-socket)).

The web NGINX answers every path without a file with the app (`try_files … /index.html`), so the public pages open from a link or a reload like any other; under `/fr/` and `/es/` it answers with that language's copy of the app, `fr/index.html` or `es/index.html`, which the build writes beside `index.html` (`scripts/localizedEntryPlugin.ts`, from `src/utils/localizedEntryHtml.ts`) with `<html lang>` and the search description in that language, so crawlers and link previews read them before the app runs. Those copies, like `index.html`, are never cached (`Cache-Control: no-cache`) and carry the security headers. It serves `/sitemap.xml`, `/robots.txt` and `/.well-known/security.txt` (as `text/plain; charset=utf-8`; see [Security](./security.md#vulnerability-reports)) from the build, filling in the site's address from the request (`$host`, and `https` when the ingress sends `X-Forwarded-Proto: https`), so they follow whichever host the ingress routes to the web Service; nothing is configured per domain. `security.txt` expires 364 days after the image was built: release at least once a year so it stays valid.

## Configuration and Secrets

Non-secret settings are in `infra/k8s/base/configmap.yaml`, overridden by `infra/k8s/overlays/swirl-cloud/configmap-patch.yaml` (hosts, `CORS_ORIGIN`, `FRONTEND_URL`, `CONTACT_EMAIL`, `KEYCLOAK_*`, and `FEATURE_FLAG_PROVIDER`/`FEATURE_FLAG_PROVIDER_URL` for Unleash). `CONTACT_EMAIL` is the inbox of the Contact page's messages ([Operations](./operations.md#email-delivery)). The S3 and backup endpoints are AWS placeholders; set them, to buckets in the European Union as the Privacy Policy says, before enabling attachments or backups.

| Vault KV path | Contents |
|---|---|
| `apps/thoughty/database` | `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` |
| `apps/thoughty/app` | signing, encryption, S3, AI, OAuth, SMTP and web push (VAPID) values; `FEATURE_FLAG_PROVIDER_TOKEN`, the Unleash backend token |
| `apps/thoughty/prod/mail` | platform mail-relay SMTP credentials and sender address (`thoughty-mail` ExternalSecret, overrides empty SMTP keys in `apps/thoughty/app`) |
| `apps/thoughty/unleash` | Unleash's `DATABASE_USERNAME`, `DATABASE_PASSWORD`, `DATABASE_NAME`, `UNLEASH_DEFAULT_ADMIN_PASSWORD` |
| `apps/thoughty/backup` | backup bucket credentials |
| `apps/thoughty/registry` | read-only registry pull credential |
| `apps/thoughty/postgres-admin` | Thoughty's PostgreSQL provisioning login (`thoughty_provisioner`), setup hooks only: it may create Thoughty's database and roles and manage `thoughty` and Unleash's `thoughty_unleash`, nothing of other applications; the platform creates it from `postgres` in `infra/onboarding.json` |

Always set `CONFIG_ENCRYPTION_SECRET`: the API and worker do not start without it, and losing it makes stored provider tokens unreadable. Always set `JWT_SECRET` and `REFRESH_SECRET` (and `TWO_FACTOR_SECRET` and `UNSUBSCRIBE_SECRET`) to at least 32 random characters: in production the API and worker refuse to start when one is missing or an example value. `UNSUBSCRIBE_SECRET` signs the unsubscribe links in the "On this day", monthly recap, year in review and writing reminder emails; until it is in Vault both processes derive one from `JWT_SECRET` (the standalone Vault Agent templates export it only when the key exists), so an existing deployment keeps working, and adding it later only voids the links in emails already sent. Onboarding and `infra/scripts/configure-gitlab.sh` generate these, the database password and the `apps/thoughty/unleash` passwords when missing, and never overwrite them; re-run onboarding on an existing deployment to add `UNSUBSCRIBE_SECRET`. Other values start empty. `FEATURE_FLAG_PROVIDER_TOKEN` is not generated: it is created in Unleash and added by hand ([Operations › Unleash](./operations.md#unleash)); until then the API keeps every feature on. The writing reminder on devices needs `WEB_PUSH_VAPID_PUBLIC_KEY`, `WEB_PUSH_VAPID_PRIVATE_KEY` and `WEB_PUSH_SUBJECT` in `apps/thoughty/app`: onboarding and `configure-gitlab.sh` create them empty (devices off), the standalone Vault Agent templates export each only when it is set, and the owner generates the pair once ([Operations › Web push](./operations.md#web-push)). `TRUST_PROXY` must match the proxies in front of the API (swirl-cloud sets `2` in its ConfigMap patch; see [Security](./security.md#abuse-controls)). Google sign-in needs `GOOGLE_CLIENT_ID` on the server, equal to the web's build-time `VITE_GOOGLE_CLIENT_ID`; production signs in through Keycloak and sets neither. Never commit secrets. Full list: [Security](./security.md#secrets).

## Delivery Pipeline

| Stage | Jobs | Behavior |
|---|---|---|
| `build` | `01-build` → `03-package`, and alongside them `02-test: [server]` and `02-test: [web]` → `02-test-coverage` | `01-build` and both `02-test` jobs start together. Build and package must pass; `01-build` also type-checks both apps with their specs (`tsc --noEmit -p tsconfig.json` in the server, `npm run typecheck` in the web). Each `02-test` job lints and tests one app with coverage; `02-test-coverage` checks the 80% rule on their combined lines. Tests and coverage only report. |
| `verify` | `01-e2e`, `02-quality`, `03-security`, `04-postgres` | Reports only. E2E is manual, offered once `03-package` passes. `04-postgres` starts with the pipeline and runs the PostgreSQL integration, migration and real-API contract specs against a PostgreSQL 18 service ([Testing](./testing.md#postgresql-in-ci)). SonarQube runs automatically on `main` once both `02-test` jobs end, with the npm audits running beside the scan. Trivy is manual and needs no other job. |
| `release` | `01-release` → `02-deploy` | Needs only build and package to pass; `01-release` also waits for `02-test-coverage`, so it starts once the test results are in. |
| `version` | `set-major-version` | Manual; sets `<NEW_MAJOR_VERSION>.0.0`. |

A push to `main` first waits 10 minutes (`.settle-default-branch-push` holds `01-build`, both `02-test` jobs and `04-postgres`, and the rest waits on them): a newer push cancels the pipeline before it has used the node, so a burst of commits is built and tested once, at its last commit. Branches, merge requests, **Run pipeline**, API (onboarding) and scheduled pipelines start at once.

The test jobs (`02-test`, `01-e2e` and `04-postgres`) ask the platform runner for 8 CPUs and 12 GiB (`KUBERNETES_CPU_LIMIT`, `KUBERNETES_MEMORY_LIMIT`); other jobs keep its 4 CPUs and 8 GiB. Jest, Vitest, ESLint and Playwright would size their pools from the node's threads, so `infra/scripts/ci-workers.sh` reads the job's CPU quota from its cgroup: Jest and Vitest workers and ESLint threads get one fewer than the job's CPUs, and Playwright one per CPU, since each worker drives a Chromium and the e2e build's static server beside them needs next to nothing ([Testing › Run time](./testing.md#run-time)). `01-e2e` runs as two parallel jobs, `01-e2e 1/2` and `01-e2e 2/2`, each running half the specs (`--shard="$CI_NODE_INDEX/$CI_NODE_TOTAL"`) and keeping its own report. `01-build` installs both apps and saves the npm cache; the `02-test` jobs and `04-postgres` only restore it.

Kaniko (`03-package` and `01-release`, through `infra/scripts/ci-container-build.sh`) pulls Docker Hub base images through the `swirl` group's GitLab Dependency Proxy (`--registry-mirror "$CI_DEPENDENCY_PROXY_GROUP_IMAGE_PREFIX"`, signed in with the job's `CI_DEPENDENCY_PROXY_*` credentials), so image builds are not held to Docker Hub's anonymous pull limit. It falls back to Docker Hub when the proxy fails, and images from other registries are pulled directly.

**Quality reports.** `02-quality` (`infra/scripts/ci-quality.sh`, checked by `infra/scripts/test-quality.sh`) runs `npm audit --audit-level=high` in both apps beside the SonarQube scan and ends with `Quality reporting complete: sonar=<status> security=<status>`. SonarJS analyzes the TypeScript in a Node.js process of its own, which would take the pipeline-wide `NODE_OPTIONS` heap (`--max-old-space-size=1536`, a 1728 MB limit): from 2026-12-02 the analysis outgrew it and stopped with "the Node.js process running out of memory" and "The bridge server is unresponsive", so nothing reached SonarQube. The script now passes `sonar.javascript.node.maxspace=4096` (the flag SonarJS puts on Node.js's command line wins over `NODE_OPTIONS`; `SONAR_NODE_MAXSPACE` changes it, `SONAR_NODE_DEBUG_MEMORY=true` logs the heap as it is used). Run locally against SonarQube Community Build 26.12 (SonarJS 14.6) on 2026-12-05 with the job's `NODE_OPTIONS`, the scan failed at 1728 MB as in CI and passed at 2560 and 4096 MB (Node.js peaked at 4.2 GB resident with 4096, the scanner's JVM under 1 GB, within the job's 8 GiB); leaving the data files out alone did not bring it under 1728 MB, since most of the heap is the TypeScript programs of the three `tsconfig.json` files. `sonar-project.properties` also leaves out generated code (`thoughty-web/src/generated/`) and pure data (the help articles under `thoughty-web/src/help/<language>/` and the translation tables `thoughty-web/src/utils/translations.*.ts`, whose logic lives in `translations.ts` and `apiErrorTranslationKeys.ts`): no rule applies to them, their lines would only count as covered, and the same structure in three languages read as duplicated code (11.7% of the lines before, 0.7% after). Their lines in the `lcov.info` reports are then skipped ("Could not resolve N file paths"), which is expected. `utils/translations.test.ts` fails if a translation file exports a function. The web suite writes its coverage even when a test fails (`--coverage.reportOnFailure` in `infra/scripts/ci-verify.sh`): from 2026-12-06 three failing spreadsheet-import test files left `thoughty-web/coverage/lcov.info` unwritten, so SonarQube counted every new web line as uncovered (30.7% on new code) and the quality gate failed while `02-quality` itself passed.

Release is manual on `main`. It runs automatically from **Run pipeline** with `PIPELINE_MODE=full` (which also runs quality and security) and from onboarding pipelines. It never runs on other branches, merge requests, or `SONAR_SCAN_ONLY=true` pipelines, which the platform starts when analysis is older than 24 hours.

`01-release`:

1. Builds and pushes `registry.swirlit.dev/swirl/thoughty/thoughty-{server,web}:<version>` with Kaniko.
2. Uploads both archives and `SHA256SUMS` to the Generic Package Registry.
3. Stops if `main` moved during the pipeline.
4. Commits `release: <version>` with the new image tags, tags `v<version>`, commits the next minor baseline, and pushes.
5. Creates a GitLab Release.

`02-deploy` applies the `Application`, hard-refreshes it, waits up to 15 minutes for the pushed commit to be `Synced` and `Healthy`, then smoke-checks the internal API and web URLs. Release jobs share the `thoughty-production` resource group. CI artifacts expire after 7 days. In `swirl-cloud`, `allow-thoughty-ingress` restricts ingress to Thoughty pods, Traefik, Prometheus (`3001`), and GitLab CI jobs (`8080`/`3001`), `restrict-thoughty-web-egress` limits `thoughty-web` and `thoughty-web-canary` egress to cluster DNS (`kube-dns` TCP/UDP `53`) and `thoughty-server`/`thoughty-server-canary` (`3001`), and the database setup and migration Jobs enforce `activeDeadlineSeconds: 600`.

**Versioning.** [`VERSION`](../VERSION) holds the baseline (for example `1.9.0`). Each later first-parent commit adds one to the patch. Releasing `1.9.3` prepares `1.10.0`. Only `set-major-version` changes the major number.

**Repository sync.** `.github/workflows/sync-gitlab.yml` mirrors every GitHub and GitLab push without force-pushing or rewriting tags.

**Admin helpers.** `infra/scripts/configure-gitlab.sh` (manual, on the control-plane host, with `GITLAB_ADMIN_TOKEN` and `GITHUB_ADMIN_TOKEN`) reconciles project settings, SonarQube, sync credentials, Vault values, and the `Application`. `ansible-playbook -i infra/ansible/inventory.ini infra/ansible/site.yaml` re-syncs committed `main` without a pipeline.

## Public DNS

This repository owns the app host record; the platform supplies the zone, TLS, and ingress. Use a proxied Cloudflare record:

| Mode | Record |
|---|---|
| Direct ingress | `A` to `kubectl get service traefik -n infra -o jsonpath='{.status.loadBalancer.ingress[0].ip}'` |
| HA Tunnel | `CNAME` to `<publishedTunnelID>.cfargotunnel.com`, only after HA activation succeeds |

Get the tunnel target (no output means not ready):

```sh
kubectl get configmap swirl-cloud-public-ingress -n infra -o json | \
  jq -er '.data | select(.mode == "tunnel" and .domain == "swirlit.dev" and
    .publishedTunnelID != null and .publishedTunnelID != "" and
    .publishedTunnelID == .tunnelID) | .publishedTunnelID + ".cfargotunnel.com"'
```

Remove conflicting A/AAAA/CNAME records for the host first, keep MX and TXT, then check the URL and API health.

## Other Profiles

### Canary (`infra/k8s/overlays/swirl-cloud-canary`)

Adds one-replica `thoughty-server-canary` and `thoughty-web-canary`, the `thoughty-canary-ingress` IngressRoute, and weighted TraefikServices. Config, secrets, and auth stay with the stable profile. Argo CD does not manage it.

- Replace the placeholder `canary` image tags with published versions.
- It has no migration hook. Only canary a version whose migrations are applied and safe for the stable version.
- It has no worker. The worker moves with the next release.

Steps: [canary runbook](./operations.md#canary-rollouts).

### Multi-node HA (`infra/overlays/ha`)

Spreads the API and web replicas across two nodes and adds a PodDisruptionBudget for each. The worker stays single: its lease recovers jobs, but sync is not exactly-once ([ADR 0006](./adr/0006-database-backed-cloud-sync-worker.md)). To enable, commit `spec.source.path: infra/overlays/ha` in `infra/argocd/application.yaml`. First confirm the shared services survive a host loss, and test login, attachments, throttling, and a node drain.

### Standalone (`infra/k8s/overlays/standalone`)

Bundles PostgreSQL 16 with WAL archiving, Redis, the worker, and an active backup CronJob. Secrets come from Vault Agent: see [Standalone Vault Setup](./standalone-vault.md). Before applying, set image references, the ingress host and TLS secret, `CORS_ORIGIN`, `FRONTEND_URL`, and the S3 and backup endpoints. It needs Traefik with Ingress and CRD providers. It has no migration hook: [run migrations](./operations.md#migrations) after each deploy. Never apply it to the production cluster.

## Rollback and Database Safety

Roll back in Git. Argo CD reverts `kubectl set image`.

1. Run `infra/scripts/set-image-tags.sh <previous version>`.
2. Commit and push `infra/k8s/overlays/swirl-cloud/kustomization.yaml` to `main`.
3. Let Argo CD sync.

Migrations only move forward and a rollback does not undo them, so the previous image must work with the current schema. Fix schema problems with a new migration, never by editing an applied one. Back up before a risky schema release.
