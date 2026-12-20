"""Tests for check_import.py: it must pass on a faithful import and fail otherwise."""
import hashlib
import os
import shutil
import subprocess
import tempfile
import unittest

import check_import

FILES = {"README.md": b"# Open Jam\n", "dist/ear.js": b"// ear\n", "Guide.pdf": b"%PDF private"}
IMPORTED = {k: v for k, v in FILES.items() if k != "Guide.pdf"}


def sha(data):
    return hashlib.sha256(data).hexdigest()


class Repo:
    """A throwaway git repository with a manifest of FILES in docs/."""

    def __init__(self, test):
        self.root = tempfile.mkdtemp()
        test.addCleanup(shutil.rmtree, self.root, True)
        self.git("init", "-q")
        self.git("config", "user.name", "test")
        self.git("config", "user.email", "test@example.invalid")
        manifest = "".join(f"{sha(d)}  {n}\n" for n, d in FILES.items()).encode()
        self.digest = sha(manifest)
        self.write("docs/manifest.sha256", manifest)

    def git(self, *args):
        return subprocess.run(["git", "-C", self.root, *args], check=True, capture_output=True)

    def write(self, path, data):
        full = os.path.join(self.root, path)
        os.makedirs(os.path.dirname(full), exist_ok=True)
        with open(full, "wb") as handle:
            handle.write(data)

    def remove(self, path):
        os.remove(os.path.join(self.root, path))

    def commit(self, files=None, message="change"):
        for name, data in (files or {}).items():
            self.write("web/" + name, data)
        self.git("add", "-A")
        self.git("commit", "-q", "-m", message)

    def merge_into_main(self):
        """Mark HEAD as merged: what origin/main would be after the merge."""
        self.git("update-ref", "refs/remotes/origin/main", "HEAD")

    def check(self, root=None, digest=None):
        return check_import.check(root or self.root, "docs/manifest.sha256", digest or self.digest,
                                  "web", "web/README.md", frozenset({"Guide.pdf"}))[1]


class SingleCommitTest(unittest.TestCase):
    def test_faithful_import_passes(self):
        repo = Repo(self)
        repo.commit(IMPORTED)
        self.assertEqual(repo.check(), [])

    def test_changed_byte_fails(self):
        repo = Repo(self)
        repo.commit({**IMPORTED, "README.md": b"# Open Jam!\n"})
        repo.merge_into_main()
        self.assertEqual(repo.check(), ["changed: README.md"])

    def test_missing_file_fails(self):
        repo = Repo(self)
        repo.commit({"README.md": IMPORTED["README.md"]})
        repo.merge_into_main()
        self.assertEqual(repo.check(), ["missing: dist/ear.js"])

    def test_extra_file_fails(self):
        repo = Repo(self)
        repo.commit({**IMPORTED, "notes.txt": b"x"})
        repo.merge_into_main()
        self.assertEqual(repo.check(), ["not in the manifest: notes.txt"])

    def test_left_out_file_present_fails(self):
        repo = Repo(self)
        repo.commit(dict(FILES))
        repo.merge_into_main()
        self.assertEqual(repo.check(), ["should have been left out: Guide.pdf"])

    def test_changed_manifest_fails(self):
        repo = Repo(self)
        repo.commit(IMPORTED)
        self.assertEqual(repo.check(digest="0" * 64), ["the manifest's SHA-256 is not the pinned one"])

    def test_squash_shaped_commit_passes(self):
        """The import lands together with tools and documents in one commit."""
        repo = Repo(self)
        repo.write("tools/check.py", b"pass\n")
        repo.write("PROVENANCE.md", b"# Provenance\n")
        repo.commit(IMPORTED, "squash of the import pull request")
        repo.merge_into_main()
        self.assertEqual(repo.check(), [])


class HistoryTest(unittest.TestCase):
    def test_later_change_after_merge_passes(self):
        repo = Repo(self)
        repo.commit(IMPORTED, "import")
        repo.merge_into_main()
        repo.commit({"README.md": b"# Open Jam, reworded\n"})
        self.assertEqual(repo.check(), [])

    def test_later_change_before_merge_fails(self):
        """In the import's own pull request, the final tree is what a squash lands."""
        repo = Repo(self)
        repo.commit(IMPORTED, "import")
        repo.commit({"dist/ear.js": b"// ear, tuned\n"})
        self.assertEqual(repo.check(), ["changed: dist/ear.js (at HEAD, before merging)"])

    def test_before_merge_with_main_at_a_base_fails(self):
        """CI's own case: origin/main exists, at a commit without the import."""
        repo = Repo(self)
        repo.write("LICENSE", b"CC0\n")
        repo.commit(message="base")
        repo.merge_into_main()
        repo.commit(IMPORTED, "import")
        repo.commit({"dist/ear.js": b"// ear, tuned\n"})
        self.assertEqual(repo.check(), ["changed: dist/ear.js (at HEAD, before merging)"])

    def test_delete_and_readd_uses_the_oldest_commit(self):
        repo = Repo(self)
        repo.commit(IMPORTED, "import")
        repo.remove("web/README.md")
        repo.commit(message="remove")
        repo.commit({"README.md": b"# A different README\n"}, "re-add")
        repo.merge_into_main()
        self.assertEqual(repo.check(), [])

    def test_file_added_later_does_not_count(self):
        repo = Repo(self)
        repo.commit(IMPORTED, "import")
        repo.merge_into_main()
        repo.commit({"new.txt": b"a later file\n"})
        self.assertEqual(repo.check(), [])

    def test_shallow_clone_refused(self):
        repo = Repo(self)
        repo.commit(IMPORTED, "import")
        repo.commit({"README.md": b"# Open Jam, reworded\n"})
        clone = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, clone, True)
        subprocess.run(["git", "clone", "-q", "--depth", "1", "file://" + repo.root, clone],
                       check=True, capture_output=True)
        self.assertEqual(repo.check(root=clone),
                         ["shallow clone: fetch the full history (git fetch --unshallow)"])


if __name__ == "__main__":
    unittest.main()
