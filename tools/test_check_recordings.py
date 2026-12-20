"""Tests for check_recordings.py: it must pass on matching audio and fail otherwise."""
import hashlib
import json
import os
import shutil
import tempfile
import unittest

import check_recordings

SCRIPT = b"process.stdout.write(Buffer.from([1,2,3,4]));\n"


@unittest.skipUnless(shutil.which("node"), "needs Node")
class CheckRecordingsTest(unittest.TestCase):
    def setUp(self):
        self.root = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.root, True)
        os.makedirs(os.path.join(self.root, "research"))
        os.makedirs(os.path.join(self.root, "Recordings"))
        self.write("research/render.cjs", SCRIPT)
        self.write("Recordings/piece.mp3", b"ID3 mp3 bytes")
        self.record = os.path.join(self.root, "recordings.json")
        self.save(hashlib.sha256(bytes([1, 2, 3, 4])).hexdigest(), 4,
                  hashlib.sha256(b"ID3 mp3 bytes").hexdigest())

    def write(self, path, data):
        with open(os.path.join(self.root, path), "wb") as handle:
            handle.write(data)

    def save(self, raw, size, mp3):
        piece = {"mp3": "Recordings/piece.mp3", "render": ["research/render.cjs"],
                 "raw_bytes": size, "raw_sha256": raw, "mp3_sha256": mp3}
        with open(self.record, "w", encoding="utf-8") as handle:
            json.dump({"pieces": [piece]}, handle)

    def run_check(self):
        return check_recordings.check(self.record, self.root)

    def test_matching_audio_passes(self):
        self.assertEqual(self.run_check(), [])

    def test_changed_sound_fails(self):
        self.write("research/render.cjs", SCRIPT.replace(b"4]", b"5]"))
        self.assertEqual(len(self.run_check()), 1)
        self.assertIn("renders different audio", self.run_check()[0])

    def test_changed_mp3_fails(self):
        self.write("Recordings/piece.mp3", b"ID3 other bytes")
        self.assertEqual(self.run_check(), ["piece.mp3: the committed MP3 is not the recorded one"])


if __name__ == "__main__":
    unittest.main()
