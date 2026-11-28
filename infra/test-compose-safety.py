"""Fast destructive-path checks with a fake Docker CLI; never contact a daemon."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
PROJECT = "pmh-ci-safety-test"
FAKE_DOCKER = r"""#!/usr/bin/env python3
import json, os, pathlib, sys
a = sys.argv[1:]
with open("calls.jsonl", "a") as f:
    f.write(json.dumps(a) + "\n")
s = json.loads(os.environ.get("FAKE_STATE", "{}"))
if a[:1] == ["compose"]:
    if "build" in a: sys.exit(9)  # exercise EXIT cleanup on failure
    if "down" in a and a[a.index("-p")+1] == s.get("fail_down"): sys.exit(8)
elif len(a) > 1 and a[1] == "inspect":
    name = a[-1]
    if name not in s.get("named", {}): sys.exit(1)
    if "--format" in a: print(s["named"][name])
elif (a[:1] == ["ps"] or (len(a) > 1 and a[1] == "ls")):
    if s.get("fail_list"): sys.exit(7)
    if "--format" in a:
        for name in s.get("named", {}):
            if name.endswith("_pmh_pgdata" if a[0] == "volume" else "_default"): print(name)
    project = a[-1].split("=")[-1]
    if project == s.get("existing"): print("existing-resource")
"""


class ComposeSafety(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.cwd = Path(self.tmp.name)
        (self.cwd / "bin").mkdir()
        docker = self.cwd / "bin/docker"
        docker.write_text(FAKE_DOCKER)
        docker.chmod(0o755)
        git = self.cwd / "bin/git"
        git.write_text("#!/usr/bin/env bash\necho synthetic-revision\n")
        git.chmod(0o755)
        (self.cwd / "infra").mkdir()
        shutil.copy(ROOT / "infra/cleanup-compose.sh", self.cwd / "infra")
        self.evidence = self.cwd / "generated-artifacts/compose"
        self.evidence.mkdir(parents=True)

    def run_script(self, script, state=None, project=PROJECT, password="synthetic"):
        env = {**os.environ, "PATH": f"{self.cwd / 'bin'}:{os.environ['PATH']}",
               "COMPOSE_PROJECT_NAME": project, "PMH_DB_PASSWORD": password,
               "FAKE_STATE": json.dumps(state or {})}
        return subprocess.run(["bash", str(ROOT / "infra" / script)], cwd=self.cwd,
                              env=env, capture_output=True, text=True)

    def calls(self):
        log = self.cwd / "calls.jsonl"
        return [json.loads(line) for line in log.read_text().splitlines()] if log.exists() else []

    def markers(self):
        (self.evidence / "owned-project").write_text(PROJECT + "\n")
        (self.evidence / "owned-restore-project").write_text(PROJECT + "-restore\n")

    def down_projects(self):
        return [a[a.index("-p") + 1] for a in self.calls() if "down" in a]

    def test_requires_ci_project_and_password(self):
        for project, password in [("", "x"), ("pmh-development", "x"), ("pmh-ci-X", "x"), (PROJECT, "")]:
            with self.subTest(project=project, password=password):
                self.assertNotEqual(self.run_script("verify-compose.sh", project=project, password=password).returncode, 0)
                self.assertEqual(self.calls(), [])

    def test_rejects_existing_source_or_target_before_arming_cleanup(self):
        for project in (PROJECT, PROJECT + "-restore"):
            with self.subTest(project=project):
                self.assertNotEqual(self.run_script("verify-compose.sh", {"existing": project}).returncode, 0)
                self.assertEqual(self.down_projects(), [])
                self.assertFalse((self.evidence / "owned-project").exists())

    def test_rejects_unlabelled_named_volumes_and_networks(self):
        for project in (PROJECT, PROJECT + "-restore"):
            for suffix in ("_pmh_pgdata", "_default"):
                with self.subTest(project=project, suffix=suffix):
                    self.assertNotEqual(self.run_script("verify-compose.sh", {"named": {project + suffix: ""}}).returncode, 0)
                    self.assertEqual(self.down_projects(), [])

    def test_cleanup_without_markers_never_deletes(self):
        self.assertEqual(self.run_script("cleanup-compose.sh").returncode, 0)
        self.assertEqual(self.calls(), [])

    def test_docker_query_errors_never_authorize_deletion(self):
        state = {"fail_list": True}
        self.assertNotEqual(self.run_script("verify-compose.sh", state).returncode, 0)
        self.assertEqual(self.down_projects(), [])
        self.markers()
        self.assertNotEqual(self.run_script("cleanup-compose.sh", state).returncode, 0)
        self.assertEqual(self.down_projects(), [])

    def test_marker_mismatch_never_deletes_that_stack(self):
        self.markers()
        (self.evidence / "owned-restore-project").write_text("pmh-development")
        self.assertNotEqual(self.run_script("cleanup-compose.sh").returncode, 0)
        self.assertEqual(self.down_projects(), [PROJECT])

    def test_unowned_volume_or_network_prevents_deletion_but_other_stack_cleans(self):
        for suffix in ("_pmh_pgdata", "_default"):
            with self.subTest(suffix=suffix):
                self.markers()
                (self.cwd / "calls.jsonl").write_text("")
                state = {"named": {PROJECT + "-restore" + suffix: "another-owner"}}
                self.assertNotEqual(self.run_script("cleanup-compose.sh", state).returncode, 0)
                self.assertEqual(self.down_projects(), [PROJECT])
                self.assertTrue((self.evidence / "owned-restore-project").exists())

    def test_cleanup_attempts_both_stacks_on_failure_and_retains_failed_marker(self):
        self.markers()
        self.assertNotEqual(self.run_script("cleanup-compose.sh", {"fail_down": PROJECT + "-restore"}).returncode, 0)
        self.assertEqual(self.down_projects(), [PROJECT + "-restore", PROJECT])
        self.assertTrue((self.evidence / "owned-restore-project").exists())
        self.assertFalse((self.evidence / "owned-project").exists())

    def test_build_failure_triggers_cleanup_of_both_owned_stacks(self):
        self.assertNotEqual(self.run_script("verify-compose.sh").returncode, 0)
        self.assertEqual(self.down_projects(), [PROJECT + "-restore", PROJECT])
        self.assertFalse((self.evidence / "owned-project").exists())
        self.assertFalse((self.evidence / "owned-restore-project").exists())


if __name__ == "__main__":
    unittest.main(verbosity=2)
