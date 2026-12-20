"""Check that the web prototype, as first committed, is Codex's delivery.

Usage: python3 tools/check_import.py   (from the repository root; exits 1 on problems)

The prototype in prototype/web/ will change as it is developed, so this check
does not look at the current files. It finds the commit that first added the
prototype (on main, the squash of pull request #2) and compares every file in
it with Codex's delivery manifest,
docs/provenance/open-jam-06-complete-studio.sha256. The manifest itself is
pinned below, so it can't change without this file changing too.

Before that commit is on main (in the import's own pull request), a squash
merge would replace it with the pull request's final tree. So while the first
commit is not yet an ancestor of origin/main, HEAD is checked as well.

Exactly one delivered file is allowed to be missing: the Field Guide PDF, which
was left out because it links to Codex's private hosted studio and to private
Drive files (PROVENANCE.md). The commit must hold nothing that the manifest
doesn't list.

Needs the repository's full history (CI checks out with fetch-depth 0), and
refuses to run in a shallow clone, where the oldest commit present would look
like the first.
"""
import hashlib
import subprocess
import sys

MANIFEST = "docs/provenance/open-jam-06-complete-studio.sha256"
MANIFEST_SHA256 = "a78967eee0afdda1879429ed094e4332a55bbc40d279e4851d03e5790495183e"
FOLDER = "prototype/web"
FIRST_FILE = "prototype/web/README.md"
LEFT_OUT = {"Open-Jam-Field-Guide.pdf"}
BASE = "origin/main"


def git(repo, *args):
    return subprocess.run(["git", "-C", repo, *args], check=True, capture_output=True).stdout


def first_commit(repo, path):
    """The oldest commit that added this path, or None."""
    found = git(repo, "log", "--diff-filter=A", "--format=%H", "--", path).decode().split()
    return found[-1] if found else None


def is_shallow(repo):
    return git(repo, "rev-parse", "--is-shallow-repository").decode().strip() == "true"


def on_base(repo, commit, base):
    """True when commit is already part of base (for example, merged into main)."""
    exists = subprocess.run(["git", "-C", repo, "rev-parse", "--verify", "--quiet", base + "^{commit}"],
                            capture_output=True).returncode == 0
    if not exists:
        return False
    return subprocess.run(["git", "-C", repo, "merge-base", "--is-ancestor", commit, base],
                          capture_output=True).returncode == 0


def compare(repo, revision, entries, folder, left_out):
    """Problems with the prototype folder at this revision, against the manifest."""
    listed = git(repo, "ls-tree", "-r", "-z", "--name-only", revision, "--", folder).decode()
    present = {name[len(folder) + 1:] for name in listed.split("\0") if name}
    problems = [f"not in the manifest: {name}" for name in sorted(present - set(entries))]
    for name, digest in sorted(entries.items()):
        if name not in present:
            if name not in left_out:
                problems.append("missing: " + name)
            continue
        if name in left_out:
            problems.append("should have been left out: " + name)
            continue
        blob = git(repo, "show", f"{revision}:{folder}/{name}")
        if hashlib.sha256(blob).hexdigest() != digest:
            problems.append("changed: " + name)
    return problems


def read_manifest(data):
    entries = {}
    for line in data.decode("utf-8").splitlines():
        digest, name = line.split("  ", 1)
        if name in entries:
            raise ValueError("listed twice: " + name)
        entries[name] = digest
    return entries


def check(repo=".", manifest=MANIFEST, manifest_sha256=MANIFEST_SHA256, folder=FOLDER,
          first_file=FIRST_FILE, left_out=frozenset(LEFT_OUT), base=BASE):
    """Return (commit, problems). An empty problem list means the import matches."""
    with open(f"{repo}/{manifest}", "rb") as handle:
        data = handle.read()
    if hashlib.sha256(data).hexdigest() != manifest_sha256:
        return None, ["the manifest's SHA-256 is not the pinned one"]
    if is_shallow(repo):
        return None, ["shallow clone: fetch the full history (git fetch --unshallow)"]
    entries = read_manifest(data)
    commit = first_commit(repo, first_file)
    if commit is None:
        return None, ["no commit adds " + first_file]
    problems = compare(repo, commit, entries, folder, left_out)
    if not on_base(repo, commit, base):
        # Not merged yet: a squash merge would land HEAD's tree, so check it too.
        problems += [p + " (at HEAD, before merging)" for p in compare(repo, "HEAD", entries, folder, left_out)]
    return commit, problems


def main():
    commit, problems = check()
    for problem in problems:
        print(problem)
    if any(p.endswith("(at HEAD, before merging)") for p in problems):
        print("If pull request #2 is already merged, run `git fetch origin` so that "
              "origin/main is current, then check again.")
    if problems:
        return 1
    print(f"import {commit[:12]} matches Codex's manifest; "
          f"left out as recorded: {', '.join(sorted(LEFT_OUT))}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
