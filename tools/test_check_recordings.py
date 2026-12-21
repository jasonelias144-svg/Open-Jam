"""Tests for check_recordings.py: it must pass on matching audio and fail otherwise."""
import hashlib
import json
import os
import shutil
import subprocess
import tempfile
import unittest

import check_recordings

SCRIPT = b"process.stdout.write(Buffer.from([1,2,3,4]));\n"
RENDER_SH = b"node research/render.cjs | pack_jam_audio 'Piece' 'piece'\n"


@unittest.skipUnless(shutil.which("node"), "needs Node")
class CheckRecordingsTest(unittest.TestCase):
    def setUp(self):
        self.root = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.root, True)
        os.makedirs(os.path.join(self.root, "research"))
        os.makedirs(os.path.join(self.root, "Recordings"))
        self.write("research/render.cjs", SCRIPT)
        self.write("research/render.sh", RENDER_SH)
        self.write("Recordings/piece.mp3", b"ID3 mp3 bytes")
        self.record = os.path.join(self.root, "recordings.json")
        self.node = subprocess.run(["node", "--version"], capture_output=True, text=True).stdout.strip()
        self.save()

    def write(self, path, data):
        with open(os.path.join(self.root, path), "wb") as handle:
            handle.write(data)

    def save(self, node=None):
        piece = {"mp3": "Recordings/piece.mp3", "render": ["research/render.cjs"], "raw_bytes": 4,
                 "raw_sha256": hashlib.sha256(bytes([1, 2, 3, 4])).hexdigest(),
                 "mp3_sha256": hashlib.sha256(b"ID3 mp3 bytes").hexdigest()}
        with open(self.record, "w", encoding="utf-8") as handle:
            json.dump({"node": node or self.node, "pieces": [piece]}, handle)

    def run_check(self):
        return check_recordings.check(self.record, self.root)

    def test_matching_audio_passes(self):
        self.assertEqual(self.run_check(), [])

    def test_changed_sound_fails(self):
        self.write("research/render.cjs", SCRIPT.replace(b"4]", b"5]"))
        problems = self.run_check()
        self.assertEqual(len(problems), 1)
        self.assertIn("renders different audio", problems[0])
        self.assertNotIn("this is Node", problems[0])

    def test_other_node_version_is_named(self):
        self.write("research/render.cjs", SCRIPT.replace(b"4]", b"5]"))
        self.save(node="v0.0.0")
        self.assertIn("the hashes were recorded with v0.0.0", self.run_check()[0])

    def test_changed_mp3_fails(self):
        self.write("Recordings/piece.mp3", b"ID3 other bytes")
        self.assertEqual(self.run_check(), ["piece.mp3: the committed MP3 is not the recorded one"])

    def test_commented_out_command_does_not_count(self):
        self.write("research/render.sh", b"# " + RENDER_SH + RENDER_SH.replace(b"render.cjs", b"render.cjs 3"))
        self.assertIn("no longer runs", self.run_check()[0])

    def test_command_for_another_file_fails(self):
        self.write("research/render.sh", RENDER_SH.replace(b"'piece'", b"'other'"))
        self.assertIn("into 'piece'", self.run_check()[0])

    def test_render_command_drift_fails(self):
        self.write("research/render.sh", RENDER_SH.replace(b"render.cjs", b"render.cjs 3"))
        problems = self.run_check()
        self.assertEqual(len(problems), 1)
        self.assertIn("no longer runs 'node research/render.cjs'", problems[0])


if __name__ == "__main__":
    unittest.main()
