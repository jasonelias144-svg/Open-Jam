"""Tests for check_import.py: it must pass on a faithful import and fail otherwise."""
import hashlib
import os
import subprocess
import tempfile
import unittest

import check_import


def sha(data):
    return hashlib.sha256(data).hexdigest()


class CheckImportTest(unittest.TestCase):
    FILES = {"README.md": b"# Open Jam\n", "dist/ear.js": b"// ear\n", "Guide.pdf": b"%PDF private"}

    def make_repo(self, committed, manifest_files=None):
        """A throwaway repository: a manifest of manifest_files, then one commit of committed."""
        root = tempfile.mkdtemp()
        self.addCleanup(subprocess.run, ["rm", "-rf", root])
        run = lambda *a: subprocess.run(["git", "-C", root, *a], check=True, capture_output=True)
        run("init", "-q")
        run("config", "user.name", "test")
        run("config", "user.email", "test@example.invalid")
        manifest = "".join(f"{sha(d)}  {n}\n" for n, d in (manifest_files or self.FILES).items()).encode()
        os.makedirs(f"{root}/docs")
        with open(f"{root}/docs/manifest.sha256", "wb") as handle:
            handle.write(manifest)
        for name, data in committed.items():
            path = f"{root}/web/{name}"
            os.makedirs(os.path.dirname(path), exist_ok=True)
            with open(path, "wb") as handle:
                handle.write(data)
        run("add", "-A")
        run("commit", "-q", "-m", "import")
        return root, sha(manifest)

    def run_check(self, root, digest):
        return check_import.check(root, "docs/manifest.sha256", digest, "web", "web/README.md",
                                  frozenset({"Guide.pdf"}))[1]

    def test_faithful_import_passes(self):
        root, digest = self.make_repo({k: v for k, v in self.FILES.items() if k != "Guide.pdf"})
        self.assertEqual(self.run_check(root, digest), [])

    def test_changed_byte_fails(self):
        root, digest = self.make_repo({"README.md": b"# Open Jam!\n", "dist/ear.js": b"// ear\n"})
        self.assertEqual(self.run_check(root, digest), ["changed: README.md"])

    def test_missing_file_fails(self):
        root, digest = self.make_repo({"README.md": b"# Open Jam\n"})
        self.assertEqual(self.run_check(root, digest), ["missing: dist/ear.js"])

    def test_extra_file_fails(self):
        files = {k: v for k, v in self.FILES.items() if k != "Guide.pdf"}
        root, digest = self.make_repo({**files, "notes.txt": b"x"})
        self.assertEqual(self.run_check(root, digest), ["not in the manifest: notes.txt"])

    def test_left_out_file_present_fails(self):
        root, digest = self.make_repo(dict(self.FILES))
        self.assertEqual(self.run_check(root, digest), ["should have been left out: Guide.pdf"])

    def test_changed_manifest_fails(self):
        root, digest = self.make_repo({k: v for k, v in self.FILES.items() if k != "Guide.pdf"})
        self.assertEqual(self.run_check(root, "0" * 64), ["the manifest's SHA-256 is not the pinned one"])


if __name__ == "__main__":
    unittest.main()
