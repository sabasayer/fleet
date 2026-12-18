import json
import os
import subprocess
import tempfile
import unittest

BIN = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "bin", "crew-finding")


class CrewFindingTest(unittest.TestCase):
    def setUp(self):
        self.root = tempfile.mkdtemp()

    def find(self, *args):
        return subprocess.run([BIN, *args, "--run", f"{self.root}/ENG-1-mr2"], capture_output=True, text=True)

    def lines(self):
        with open(f"{self.root}/ENG-1/findings.jsonl") as f:
            return [json.loads(l) for l in f]

    def test_findings_go_to_the_ship_folder_one_line_each(self):
        ok = self.find("review-spec", "missing-null-guard", "download crashes with no birth date", "--file", "app/x.ts", "--outcome", "fixed", "--gate", "test")
        self.assertEqual(ok.returncode, 0, ok.stderr)
        self.assertEqual(self.find("captain", "wrong-dialog-name", "dialog title says image", "--outcome", "rejected", "--reason", "copy is right").returncode, 0)
        first, second = self.lines()
        self.assertEqual(
            {k: first[k] for k in ("source", "kind", "summary", "file", "outcome", "gate", "run")},
            {"source": "review-spec", "kind": "missing-null-guard", "summary": "download crashes with no birth date", "file": "app/x.ts", "outcome": "fixed", "gate": "test", "run": "ENG-1-mr2"},
        )
        self.assertRegex(first["at"], r"^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$")
        self.assertEqual((second["file"], second["gate"], second["reason"]), (None, None, "copy is right"))

    def test_bad_findings_are_refused(self):
        bad = [
            ("someone", "x", "y", "--outcome", "fixed"),
            ("review-spec", "Not A Slug", "y", "--outcome", "fixed"),
            ("review-spec", "kind", " ", "--outcome", "fixed"),
            ("review-spec", "kind", "x" * 201, "--outcome", "fixed"),
            ("review-spec", "kind", "y", "--outcome", "maybe"),
            ("review-spec", "kind", "y", "--outcome", "rejected"),
            ("review-spec", "kind", "y", "--outcome", "fixed", "--gate", "vibes"),
        ]
        for args in bad:
            self.assertNotEqual(self.find(*args).returncode, 0, args)
        self.assertFalse(os.path.exists(f"{self.root}/ENG-1/findings.jsonl"))


if __name__ == "__main__":
    unittest.main()
