#!/usr/bin/env python3
"""Local contract/rendering and publication-safety tests; no remote services."""
import datetime
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import unittest

import yaml

ROOT = Path(__file__).resolve().parents[2]
CONTRACT = json.loads((ROOT / "infra/onboarding.json").read_text())
SWIRL_WEBSITE = CONTRACT["readiness"]["deployments"] == ["swirl-website"]
PROFILE = "infra/k8s" if SWIRL_WEBSITE else "infra/k8s/overlays/swirl-cloud"


def context(domain="cluster.example", project="team/product"):
    return {
        "PUBLIC_DOMAIN": domain, "INTERNAL_DNS_ZONE": "services.internal",
        "APP_SUBDOMAIN": "portal", "APP_HOST": "portal." + domain,
        "APP_ALIAS": "welcome", "POD_CIDR": "10.60.0.0/16",
        "TRUSTED_PROXY_CIDRS": "10.60.0.0/16",
        "TLS_SECRET_NAME": "cluster-example-tls",
        "GITLAB_PROJECT_PATH": project, "GITLAB_PROJECT_ID": "42",
        "GITLAB_PUBLIC_URL": "https://gitlab." + domain,
        "GITLAB_INTERNAL_URL": "http://gitlab.services.internal",
        "GITLAB_REPOSITORY_URL": "http://gitlab.services.internal/" + project + ".git",
        "REGISTRY_HOST": "registry." + domain,
        "REGISTRY_PUSH_HOST": "gitlab-registry.services.internal:5050",
        "GITHUB_OWNER": "operator", "GITHUB_REPOSITORY": "product",
        "DEFAULT_BRANCH": "production", "KEYCLOAK_REALM": "company",
        "SONAR_PROJECT_KEY": project.replace("/", ":"),
    }


def expand(value, values):
    return re.sub(r"\{\{([A-Z_]+)\}\}", lambda match: values[match[1]], value)


def render(directory, values):
    """Exercise the documented simultaneous replacement contract on a copy."""
    state_path = directory / "infra/onboarding-values.json"
    state = json.loads(state_path.read_text()) if state_path.exists() else {}
    prior = state.get("bindings", {})
    substitutions = {}
    bindings = {}
    for rule in CONTRACT["replacements"]:
        before = prior.get(rule["from"], rule["from"])
        after = expand(rule["to"], values)
        if before in substitutions and substitutions[before] != after:
            raise AssertionError("Ambiguous prior rendering")
        substitutions[before] = after
        bindings[rule["from"]] = after
    pattern = re.compile("|".join(re.escape(old) for old in sorted(substitutions, key=len, reverse=True)))
    for filename in CONTRACT["files"]:
        path = directory / filename
        path.write_text(pattern.sub(lambda match: substitutions[match[0]], path.read_text()))
    # Application source/revision are normalized by the platform orchestrator.
    path = directory / CONTRACT["application"]
    application = yaml.safe_load(path.read_text())
    application["spec"]["source"].update(repoURL=values["GITLAB_REPOSITORY_URL"], targetRevision=values["DEFAULT_BRANCH"])
    path.write_text(yaml.safe_dump(application, sort_keys=False))
    state_path.write_text(json.dumps({"version": 1, "context": values, "bindings": bindings}))


def copy_repository(destination):
    shutil.copytree(ROOT / "infra", destination / "infra")
    for name in CONTRACT["files"]:
        path = destination / name
        if not path.exists():
            path.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(ROOT / name, path)
    return destination


def git(directory, *args):
    return subprocess.check_output(["git", *args], cwd=directory, text=True, stderr=subprocess.DEVNULL).strip()


def job_when(pipeline, name, **values):
    for rule in pipeline[name]["rules"]:
        condition = rule.get("if")
        if condition:
            result = subprocess.run(["bash", "-c", "if [[ " + condition + " ]]; then exit 0; else exit 1; fi"],
                                    env={**os.environ, **values}, capture_output=True)
            if result.returncode:
                continue
        return rule.get("when", "on_success")
    return "never"


class OnboardingTests(unittest.TestCase):
    def test_publication_commit_marks_only_onboarding_and_supports_same_image(self):
        with tempfile.TemporaryDirectory(prefix="onboarding-commit-test.") as directory:
            work = Path(directory)
            def run(*arguments, environment=None, check=True):
                return subprocess.run(arguments, cwd=work, env=environment, check=check,
                                      text=True, capture_output=True)
            run("git", "init", "-q", "-b", "main")
            run("git", "config", "user.name", "Onboarding test")
            run("git", "config", "user.email", "test@example.invalid")
            run("git", "config", "commit.gpgsign", "false")
            (work / "config").write_text("public settings")
            run("git", "add", ".")
            helper = str(ROOT / "infra/scripts/commit-deployment.sh")
            ordinary = {**os.environ, "APP_ONBOARDING": "false"}
            run("bash", helper, "ordinary deployment", environment=ordinary)
            initial = run("git", "rev-parse", "HEAD").stdout.strip()
            self.assertNotIn("Onboarding-", run("git", "show", "-s", "--format=%B").stdout)
            environment = {**os.environ, "APP_ONBOARDING": "true", "CI_PIPELINE_ID": "73", "CI_COMMIT_SHA": initial}
            # Even an unchanged image gets an identifiable successful publication.
            run("bash", helper, "onboarding deployment", environment=environment)
            published = run("git", "rev-parse", "HEAD").stdout.strip()
            self.assertNotEqual(published, initial)
            trailers = run("git", "show", "-s", "--format=%(trailers)").stdout
            self.assertEqual(trailers.splitlines(), ["Onboarding-Pipeline: 73", "Onboarding-Source: " + initial, ""])
            result = run("bash", helper, "invalid metadata", environment={**environment, "CI_PIPELINE_ID": ""}, check=False)
            self.assertNotEqual(result.returncode, 0)
            self.assertEqual(run("git", "rev-parse", "HEAD").stdout.strip(), published)

    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory(prefix="app-onboarding-test.")
        self.addCleanup(self.temporary.cleanup)
        self.directory = Path(self.temporary.name)
        self.copy = copy_repository(self.directory / "repository")

    def test_custom_domain_group_and_repeat_configuration(self):
        first = context()
        render(self.copy, first)
        before = {name: (self.copy / name).read_bytes() for name in CONTRACT["files"]}
        render(self.copy, first)
        self.assertEqual(before, {name: (self.copy / name).read_bytes() for name in CONTRACT["files"]})
        values = context("replacement.example", "different/copied-app")
        render(self.copy, values)
        pipeline = yaml.safe_load((self.copy / ".gitlab-ci.yml").read_text())
        self.assertEqual(pipeline["variables"]["REGISTRY_PUSH_HOST"], values["REGISTRY_PUSH_HOST"])
        application = yaml.safe_load((self.copy / CONTRACT["application"]).read_text())
        self.assertEqual(application["spec"]["source"]["repoURL"], values["GITLAB_REPOSITORY_URL"])
        self.assertEqual(application["spec"]["source"]["targetRevision"], "production")
        self.assertIn(values["SONAR_PROJECT_KEY"], (self.copy / "sonar-project.properties").read_text())
        workflow = yaml.safe_load((self.copy / ".github/workflows/sync-gitlab.yml").read_text())
        workflow_env = workflow["jobs"]["sync-repository"]["env"]
        if workflow_env.get("GITLAB_REPOSITORY") == "${{ vars.GITLAB_REPOSITORY }}":
            # The platform-installed reconciler takes settings from GitHub Variables.
            self.assertEqual(workflow_env["GITLAB_API_URL"], "${{ vars.GITLAB_API_URL }}")
            self.assertEqual(workflow_env["GITLAB_HOST"], "${{ vars.GITLAB_HOST }}")
        else:
            self.assertEqual(workflow_env["GITLAB_REPOSITORY"],
                             values["GITLAB_PUBLIC_URL"] + "/" + values["GITLAB_PROJECT_PATH"] + ".git")

        manifest = yaml.safe_load((self.copy / PROFILE / "kustomization.yaml").read_text())
        if SWIRL_WEBSITE:
            subprocess.run(["bash", "infra/scripts/set-image-digest.sh", "sha256:" + "b" * 64], cwd=self.copy, check=True)
            updated = yaml.safe_load((self.copy / PROFILE / "kustomization.yaml").read_text())
            self.assertEqual(updated["images"][0]["digest"], "sha256:" + "b" * 64)
            self.assertEqual(updated["images"][0]["name"], values["REGISTRY_HOST"] + "/" + values["GITLAB_PROJECT_PATH"] + "/site")
            self.assertIn("https://" + values["APP_HOST"], (self.copy / "data/site.ts").read_text())
            self.assertIn("email: 'contact@swirlit.dev'", (self.copy / "data/site.ts").read_text())
        else:
            subprocess.run(["sh", "infra/scripts/set-image-tags.sh", "9.8.7"], cwd=self.copy, check=True)
            updated = yaml.safe_load((self.copy / PROFILE / "kustomization.yaml").read_text())
            images = {item["name"]: item for item in updated["images"]}
            for name in ("thoughty-server", "thoughty-web"):
                self.assertEqual(images[name]["newTag"], "9.8.7")
                self.assertEqual(images[name]["newName"], values["REGISTRY_HOST"] + "/" + values["GITLAB_PROJECT_PATH"] + "/" + name)
            self.assertEqual(images["postgres"], next(item for item in manifest["images"] if item["name"] == "postgres"))
            config = yaml.safe_load((self.copy / PROFILE / "configmap-patch.yaml").read_text())["data"]
            self.assertEqual(config["KEYCLOAK_ISSUER"], "https://keycloak.replacement.example/auth/realms/company")
            self.assertEqual(config["CORS_ORIGIN"], "https://" + values["APP_HOST"])

        if not shutil.which("kubectl"):
            return  # CI still checks configuration; local tooling also renders both profiles.
        for profile in (PROFILE, "infra/overlays/ha"):
            docs = list(yaml.safe_load_all(subprocess.check_output(["kubectl", "kustomize", str(self.copy / profile)], text=True)))
            ingress_hosts = {rule["host"] for doc in docs if doc["kind"] == "Ingress" for rule in doc["spec"]["rules"]}
            self.assertEqual(ingress_hosts, {expand(host, values) for host in CONTRACT["dns"]["hosts"]})
            for doc in docs:
                if doc["kind"] == "Ingress":
                    self.assertEqual(doc["spec"]["ingressClassName"], "traefik")
                    self.assertTrue(all(tls["secretName"] == values["TLS_SECRET_NAME"] for tls in doc["spec"]["tls"]))
            if SWIRL_WEBSITE:
                deployment = next(doc for doc in docs if doc["kind"] == "Deployment")
                env = {item["name"]: item for item in deployment["spec"]["template"]["spec"]["containers"][0]["env"]}
                self.assertEqual(env["PUBLIC_ORIGIN"]["value"], "https://" + values["APP_HOST"])
                self.assertEqual(env["PUBLIC_ALIAS_HOST"]["value"], "welcome.replacement.example")
                self.assertEqual(env["TRUSTED_PROXY_CIDRS"]["value"], values["TRUSTED_PROXY_CIDRS"])
                self.assertEqual(env["CONTACT_SENDER"]["value"], "noreply@swirlit.dev")
                if profile == PROFILE:
                    self.assertEqual(deployment["spec"]["replicas"], 1)
                    self.assertEqual(deployment["spec"]["strategy"]["type"], "Recreate")

        if not SWIRL_WEBSITE:
            # Canary configuration is part of the same repeatable onboarding contract.
            canary = list(yaml.safe_load_all(subprocess.check_output([
                "kubectl", "kustomize", str(self.copy / "infra/k8s/overlays/swirl-cloud-canary")
            ], text=True)))
            route = next(doc for doc in canary if doc["kind"] == "IngressRoute")
            self.assertEqual(route["spec"]["tls"]["secretName"], values["TLS_SECRET_NAME"])
            for entry in route["spec"]["routes"]:
                self.assertIn("Host(`" + values["APP_HOST"] + "`)", entry["match"])
                # Only the SSO exchange goes through the authentication middleware; the rest of
                # /api serves local accounts and authenticates requests itself.
                if "Path(`/api/auth/sso`)" in entry["match"]:
                    self.assertEqual(entry["middlewares"], [{"name": "thoughty-sso"}, {"name": "thoughty-upload-limit"}])
                elif "Path(`/api`)" in entry["match"]:
                    self.assertEqual(entry["middlewares"], [{"name": "thoughty-upload-limit"}])
            weighted = [doc for doc in canary if doc["kind"] == "TraefikService"]
            self.assertEqual(len(weighted), 2)
            for service in weighted:
                self.assertEqual([item["weight"] for item in service["spec"]["weighted"]["services"]], [100, 0])
            for deployment in (doc for doc in canary if doc["kind"] == "Deployment"):
                pod = deployment["spec"]["template"]["spec"]
                self.assertEqual(pod["imagePullSecrets"], [{"name": "thoughty-registry-auth"}])
                self.assertTrue(pod["containers"][0]["image"].startswith(values["REGISTRY_HOST"] + "/" + values["GITLAB_PROJECT_PATH"] + "/"))

    def test_imported_sync_workflow_uses_github_variables(self):
        path = self.copy / ".github/workflows/sync-gitlab.yml"
        workflow = yaml.safe_load(path.read_text())
        env = workflow["jobs"]["sync-repository"]["env"]
        env.pop("GITLAB_PROJECT_ID", None)
        for key in ("GITLAB_REPOSITORY", "GITLAB_API_URL", "GITLAB_HOST"):
            env[key] = "${{ vars." + key + " }}"
        path.write_text(yaml.safe_dump(workflow))
        self.test_custom_domain_group_and_repeat_configuration()

    def test_secret_requests_and_bootstrap_are_bounded(self):
        self.assertEqual(CONTRACT["registry"]["path"], "apps/" + ("swirl-website" if SWIRL_WEBSITE else "thoughty") + "/registry")
        requests = {item["path"]: item["fields"] for item in CONTRACT["vault"]}
        if SWIRL_WEBSITE:
            self.assertEqual(requests, {"apps/swirl-website/contact": {"RESEND_API_KEY": {"value": ""}}})
            self.assertNotIn("apps/swirl-website/database", requests)
        else:
            self.assertEqual(requests["apps/thoughty/database"]["POSTGRES_PASSWORD"], {"generate": 24, "encoding": "hex"})
            required = requests["apps/thoughty/app"]
            for key in ("JWT_SECRET", "REFRESH_SECRET", "TWO_FACTOR_SECRET", "UNSUBSCRIBE_SECRET", "CONFIG_ENCRYPTION_SECRET"):
                self.assertGreaterEqual(required[key]["generate"], 32)
                self.assertEqual(required[key]["encoding"], "hex")
            self.assertEqual(required["S3_ACCESS_KEY"], {"value": ""})
        for name in CONTRACT.get("bootstrap", []):
            for doc in yaml.safe_load_all((self.copy / name).read_text()):
                self.assertIn(doc["kind"], {"Namespace", "Role", "RoleBinding", "ExternalSecret"})
        self.assertNotIn("scripts", CONTRACT)

    def test_release_rules_preserve_manual_and_scan_only_pipelines(self):
        pipeline = yaml.safe_load((ROOT / ".gitlab-ci.yml").read_text())
        job = "release" if SWIRL_WEBSITE else "01-release"
        defaults = dict(CI_DEFAULT_BRANCH="main", CI_COMMIT_BRANCH="main", CI_PIPELINE_SOURCE="api",
                        SONAR_SCAN_ONLY="false", APP_ONBOARDING="true", PIPELINE_MODE="standard")
        self.assertEqual(job_when(pipeline, job, **defaults), "on_success")
        settings = {**defaults, "CI_COMMIT_MESSAGE": "Configure repository [skip ci]", "CI_OPEN_MERGE_REQUESTS": "1"}
        self.assertEqual(job_when(pipeline, "workflow", **settings), "on_success")
        self.assertEqual(job_when(pipeline, job, **{**defaults, "SONAR_SCAN_ONLY": "true"}), "never")
        self.assertEqual(job_when(pipeline, job, **{**defaults, "CI_COMMIT_BRANCH": "feature"}), "never")
        if not SWIRL_WEBSITE:
            for source in ("api", "push"):
                self.assertEqual(job_when(pipeline, job, **{**defaults, "CI_PIPELINE_SOURCE": source, "APP_ONBOARDING": "false"}), "manual")
            self.assertEqual(job_when(pipeline, job, **{**defaults, "CI_PIPELINE_SOURCE": "web", "APP_ONBOARDING": "false", "PIPELINE_MODE": "full"}), "on_success")

    @unittest.skipIf(SWIRL_WEBSITE, "the website has no database specs")
    def test_postgres_specs_report_without_gating_release(self):
        pipeline = yaml.safe_load((ROOT / ".gitlab-ci.yml").read_text())
        job = pipeline["04-postgres"]
        self.assertIs(job["allow_failure"], True)
        self.assertTrue(all("allow_failure" not in rule for rule in job["rules"]))
        self.assertRegex(job["services"][0]["name"], r"^docker\.io/library/postgres:18\.[0-9.]+-[a-z0-9.]+@sha256:[0-9a-f]{64}$")
        self.assertEqual(job["services"][0]["variables"]["POSTGRES_DB"], "thoughty_ha_test")
        self.assertRegex(job["variables"]["THOUGHTY_PG_TEST_URL"], r"^postgresql://postgres@127\.0\.0\.1:5432/thoughty_ha_test$")
        for name, settings in pipeline.items():
            if isinstance(settings, dict) and "stage" in settings:
                self.assertNotIn("04-postgres", [need["job"] if isinstance(need, dict) else need
                                                 for need in settings.get("needs", [])], name)
        defaults = dict(CI_DEFAULT_BRANCH="main", CI_COMMIT_BRANCH="main", CI_PIPELINE_SOURCE="push",
                        SONAR_SCAN_ONLY="false", PIPELINE_MODE="standard")
        # A push to the default branch settles first (below); a branch push starts at once
        self.assertEqual(job_when(pipeline, "04-postgres", **defaults), "delayed")
        self.assertEqual(job_when(pipeline, "04-postgres", **{**defaults, "CI_COMMIT_BRANCH": "feature"}), "on_success")
        self.assertEqual(job_when(pipeline, "04-postgres", **{**defaults, "SONAR_SCAN_ONLY": "true"}), "never")

    @unittest.skipIf(SWIRL_WEBSITE, "the website's pipeline has no settle")
    def test_default_branch_pushes_settle_before_any_job_runs(self):
        pipeline = yaml.safe_load((ROOT / ".gitlab-ci.yml").read_text())
        push = dict(CI_DEFAULT_BRANCH="main", CI_COMMIT_BRANCH="main", CI_PIPELINE_SOURCE="push",
                    SONAR_SCAN_ONLY="false", PIPELINE_MODE="standard", APP_ONBOARDING="false")
        jobs = {name: job for name, job in pipeline.items() if isinstance(job, dict) and "stage" in job}
        first_stage = pipeline["stages"][0]
        for name, job in jobs.items():
            needs = job.get("needs")
            starts_with_pipeline = needs == [] or (needs is None and job["stage"] == first_stage)
            if starts_with_pipeline and job_when(pipeline, name, **push) not in ("manual", "never"):
                # Nothing runs at once on a push to main: a newer push cancels the pipeline before it uses the node
                self.assertEqual(job_when(pipeline, name, **push), "delayed", name)
                rule = next(rule for rule in job["rules"] if rule.get("when") == "delayed")
                self.assertEqual(rule["start_in"], "10 minutes", name)
                for other in ({"CI_COMMIT_BRANCH": "feature"}, {"CI_PIPELINE_SOURCE": "web"}, {"CI_PIPELINE_SOURCE": "schedule"}):
                    self.assertEqual(job_when(pipeline, name, **{**push, **other}), "on_success", (name, other))

    def published_copy(self):
        """Commits the copy and pushes it to a bare origin; returns the origin and the commit."""
        remote = self.directory / "remote.git"
        git(self.directory, "init", "--bare", str(remote))
        git(self.copy, "init", "-b", "main")
        git(self.copy, "config", "user.name", "Onboarding test")
        git(self.copy, "config", "user.email", "test@example.invalid")
        git(self.copy, "add", ".")
        git(self.copy, "commit", "-qm", "fixture")
        git(self.copy, "remote", "add", "origin", str(remote))
        git(self.copy, "push", "-qu", "origin", "main")
        return remote, git(self.copy, "rev-parse", "HEAD")

    def cluster_commands(self):
        """A kubectl reporting MOCK_ARGO_REVISION (default DEPLOY_REVISION) synced and healthy, logging its calls; a curl
        that succeeds; a clock that moves five minutes per read and a sleep that returns, so a deadline passes at once."""
        commands = self.directory / "bin"
        commands.mkdir()
        log = self.directory / "cluster-calls"
        kubectl = commands / "kubectl"
        kubectl.write_text('#!/usr/bin/env python3\nimport json, os, sys\n'
                           'with open(os.environ["MOCK_CLUSTER_LOG"], "a") as stream: stream.write(sys.argv[1] + "\\n")\n'
                           'revision = os.environ.get("MOCK_ARGO_REVISION", os.environ["DEPLOY_REVISION"])\n'
                           'if sys.argv[1] == "get": print(json.dumps({"status":{"sync":{"revision":revision,"status":"Synced"},"health":{"status":"Healthy"}}}))\n')
        clock = self.directory / "clock"
        (commands / "date").write_text('#!/bin/sh\nnow=$(cat "%s" 2>/dev/null || echo 0)\necho $((now + 300)) > "%s"\necho "$now"\n'
                                       % (clock, clock))
        (commands / "curl").write_text('#!/bin/sh\nexit 0\n')
        (commands / "sleep").write_text('#!/bin/sh\nexit 0\n')
        for command in commands.iterdir():
            command.chmod(0o700)
        return commands, log

    def test_expected_revision_guards_before_publication_and_deployment(self):
        _, revision = self.published_copy()
        environment = {**os.environ, "APP_ONBOARDING": "true", "CI_PIPELINE_SOURCE": "api",
                       "CI_COMMIT_BRANCH": "main", "CI_DEFAULT_BRANCH": "main",
                       "CI_COMMIT_SHA": revision, "ONBOARDING_EXPECTED_SHA": revision}
        command = 'set -eu; . infra/scripts/check-onboarding.sh; check_onboarding_source; check_onboarding_head "$CI_COMMIT_SHA"'
        result = subprocess.run(["sh", "-c", command], cwd=self.copy, env=environment, capture_output=True)
        self.assertEqual(result.returncode, 0, result.stderr)
        commands, log = self.cluster_commands()
        environment.update(PATH=str(commands) + ':' + os.environ['PATH'],
                           MOCK_CLUSTER_LOG=str(log), DEPLOY_REVISION=revision, APP_VERSION="1.2.3")
        result = subprocess.run(["bash", "infra/scripts/ci-release.sh", "deploy"],
                                cwd=self.copy, env=environment, capture_output=True)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn('apply', log.read_text().splitlines())
        log.write_text('')
        for bad in ({"ONBOARDING_EXPECTED_SHA": "a" * 40}, {"ONBOARDING_EXPECTED_SHA": ""},
                    {"CI_PIPELINE_SOURCE": "push"}, {"CI_COMMIT_BRANCH": "feature"}):
            changed = {**environment, **bad}
            for phase in (["publish", "deploy"] if not SWIRL_WEBSITE else [""]):
                result = subprocess.run(["bash", "infra/scripts/ci-release.sh", phase],
                                        cwd=self.copy, env=changed, capture_output=True)
                self.assertNotEqual(result.returncode, 0)
                self.assertFalse((self.copy / "release.env").exists())
                self.assertEqual(log.read_text(), '', 'Rejected onboarding cannot change cluster resources')
            builder = "ci-build-image.sh" if SWIRL_WEBSITE else "ci-container-build.sh"
            changed.update(CI_PROJECT_DIR=str(self.copy), CI_PROJECT_PATH="team/product",
                           CI_REGISTRY_USER="fixture", CI_REGISTRY_PASSWORD="private-fixture",
                           REGISTRY_PUSH_HOST="registry.invalid:5050", APP_VERSION="1.2.3",
                           KANIKO_EXECUTOR="/unavailable-builder")
            result = subprocess.run(["sh" if SWIRL_WEBSITE else "bash", "infra/scripts/" + builder, "publish"],
                                    cwd=self.copy, env=changed, capture_output=True, text=True)
            self.assertNotEqual(result.returncode, 0)
            self.assertNotIn("unavailable-builder", result.stderr)
            self.assertNotIn("private-fixture", result.stderr + result.stdout)
        git(self.copy, "commit", "--allow-empty", "-qm", "new source")
        git(self.copy, "push", "-q", "origin", "main")
        git(self.copy, "checkout", "-q", "--detach", revision)
        result = subprocess.run(["sh", "-c", command], cwd=self.copy, env=environment, capture_output=True)
        self.assertNotEqual(result.returncode, 0, "A stale default branch must block publication")

    @unittest.skipIf(SWIRL_WEBSITE, "the website deploys from its release job")
    def test_deployment_accepts_a_later_revision_only_while_it_pins_the_release(self):
        remote, fixture = self.published_copy()
        def commit(directory, message, tag=None):
            if tag:
                subprocess.run(["sh", "infra/scripts/set-image-tags.sh", tag], cwd=directory, check=True)
            else:
                (directory / "notes.md").write_text(message)
            git(directory, "add", ".")
            git(directory, "commit", "-qm", message)
            git(directory, "push", "-q", "origin", "main")
            return git(directory, "rev-parse", "HEAD")
        release = commit(self.copy, "release: 1.2.3", "1.2.3")
        # Later commits land on main from elsewhere, so the deploy job has to fetch them.
        other = self.directory / "other"
        git(self.directory, "clone", "-q", "-b", "main", str(remote), str(other))
        git(other, "config", "user.name", "Onboarding test")
        git(other, "config", "user.email", "test@example.invalid")
        documentation = commit(other, "A later documentation change")
        next_release = commit(other, "release: 1.3.0", "1.3.0")
        commands, log = self.cluster_commands()
        environment = {**os.environ, "PATH": str(commands) + ":" + os.environ["PATH"], "MOCK_CLUSTER_LOG": str(log),
                       "APP_ONBOARDING": "false", "CI_DEFAULT_BRANCH": "main",
                       "DEPLOY_REVISION": release, "APP_VERSION": "1.2.3"}
        def deploy(revision, **values):
            (self.directory / "clock").unlink(missing_ok=True)
            return subprocess.run(["bash", "infra/scripts/ci-release.sh", "deploy"], cwd=self.copy, text=True,
                                  env={**environment, "MOCK_ARGO_REVISION": revision, **values}, capture_output=True)
        for revision in (release, documentation):
            result = deploy(revision)
            self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertIn("a later revision still pinning 1.2.3", result.stdout)
        for revision, values in ((next_release, {}), (fixture, {}), ("", {}), (documentation, {"APP_VERSION": "1.2"})):
            result = deploy(revision, **values)
            self.assertNotEqual(result.returncode, 0, revision)
            self.assertIn("synced and healthy within 15 minutes", result.stderr)

    @unittest.skipIf(SWIRL_WEBSITE, "the website has no database")
    def test_backup_job_prunes_dumps_older_than_the_retention(self):
        def upload_script(name):
            job = yaml.safe_load((ROOT / name).read_text())["spec"]["jobTemplate"]["spec"]["template"]["spec"]
            return next(item for item in job["containers"] if item["name"] == "backup-upload")["args"][0]
        base = upload_script("infra/k8s/base/postgres-backup.yaml")
        production = upload_script("infra/k8s/overlays/swirl-cloud/postgres-backup-patch.yaml")
        self.assertEqual(base.replace(". /vault/secrets/backup\n", ""), production, "The overlay runs the base script")
        config = yaml.safe_load((ROOT / "infra/k8s/base/configmap.yaml").read_text())["data"]
        self.assertEqual(config["POSTGRES_BACKUP_RETENTION_DAYS"], "35", "The Privacy Policy states 35 days")
        now = datetime.datetime.now(datetime.timezone.utc)
        def dump(days):
            return "thoughty-postgres-" + (now - datetime.timedelta(days=days)).strftime("%Y%m%dT%H%M%SZ") + ".dump"
        old, kept, today = dump(36), dump(34), dump(0)
        listing = "".join("2026-01-01 02:15:00 100 " + name + "\n"
                          for name in (old, old + ".sha256", kept, kept + ".sha256", today, "notes.txt"))
        commands = self.directory / "bin"
        commands.mkdir()
        log = self.directory / "aws-calls"
        (commands / "aws").write_text('#!/bin/sh\necho "$*" >> "%s"\ncase "$*" in *" s3 ls "*) printf "%%s" "$LISTING" ;; esac\n'
                                      % log)
        (commands / "aws").chmod(0o700)
        temporary = self.directory / "tmp"
        temporary.mkdir()
        environment = {**os.environ, **{key: value for key, value in config.items() if key.startswith("POSTGRES_BACKUP_")},
                       "PATH": str(commands) + ":" + os.environ["PATH"], "LISTING": listing}
        result = subprocess.run(["sh", "-c", production.replace("/tmp/", str(temporary) + "/")], env=environment,
                                capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stderr)
        removed = [line.split()[-2].rsplit("/", 1)[1] for line in log.read_text().splitlines() if " s3 rm " in line]
        self.assertEqual(removed, [old, old + ".sha256"])
        self.assertIn("s3 ls s3://thoughty-postgres-backups/base/", log.read_text())


if __name__ == "__main__":
    unittest.main()
