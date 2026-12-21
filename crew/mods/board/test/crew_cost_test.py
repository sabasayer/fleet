import json
import os
import subprocess
import tempfile
import unittest

BIN = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "bin", "crew-cost")
SID = "11111111-2222-3333-4444-555555555555"


def line(**d):
    return json.dumps(d) + "\n"


def reply(mid, at, out=10, read=100, w5=0, w1h=0, inp=1):
    usage = {"input_tokens": inp, "output_tokens": out, "cache_read_input_tokens": read,
             "cache_creation_input_tokens": w5 + w1h,
             "cache_creation": {"ephemeral_5m_input_tokens": w5, "ephemeral_1h_input_tokens": w1h}}
    return line(type="assistant", timestamp=at, message={"id": mid, "usage": usage})


def human(text, at):
    return line(type="user", timestamp=at, message={"role": "user", "content": text})


class CrewCostTest(unittest.TestCase):
    def setUp(self):
        self.root = tempfile.mkdtemp()
        self.env = {**os.environ, "CREW_BOARD_ROOT": f"{self.root}/crew", "CLAUDE_CONFIG_DIR": f"{self.root}/claude"}
        os.makedirs(f"{self.root}/crew/ship-a")
        with open(f"{self.root}/crew/ship-a/ship.json", "w") as f:
            json.dump({"ship": "ship-a", "session": {"id": SID, "updated": "x"}}, f)
        with open(f"{self.root}/crew/ship-a/decisions.jsonl", "w") as f:
            f.write(line(who="captain", gate="gate-spec", verdict="yes"))
            f.write(line(who="captain", note="kept the drawer"))
        proj = f"{self.root}/claude/projects/-some-repo"
        os.makedirs(f"{proj}/{SID}/subagents")
        with open(f"{proj}/{SID}.jsonl", "w") as f:
            f.write(human("/crew build the thing", "2026-01-01T10:00:00Z"))
            f.write(reply("m1", "2026-01-01T10:00:30Z", out=100, read=1000, w1h=200))
            f.write(reply("m1", "2026-01-01T10:00:31Z", out=100, read=1000, w1h=200))
            f.write(line(type="user", timestamp="2026-01-01T10:01:00Z", message={"role": "user", "content": [{"type": "tool_result", "content": "ok"}]}))
            f.write(human("<task-notification>done</task-notification>", "2026-01-01T10:02:00Z"))
            f.write(human("yes, spec is fine", "2026-01-01T11:00:00Z"))
            f.write(human("also make it blue", "2026-01-01T11:01:00Z"))
            f.write(reply("m2", "2026-01-01T11:02:00Z", out=50, read=0, w5=40, inp=10))
        with open(f"{proj}/{SID}/subagents/agent-x.jsonl", "w") as f:
            f.write(reply("s1", "2026-01-01T10:05:00Z", out=1000, read=500))

    def run_cost(self, *args):
        return subprocess.run([BIN, *args], capture_output=True, text=True, env=self.env)

    def test_counts_tokens_once_per_message_across_main_and_subagents(self):
        r = self.run_cost("ship-a", "--json")
        self.assertEqual(r.returncode, 0, r.stderr)
        got = json.loads(r.stdout)
        self.assertEqual(got["tokens"], {"input": 1 + 10 + 1, "cache_write_5m": 40, "cache_write_1h": 200, "cache_read": 1500, "output": 1150})
        self.assertAlmostEqual(got["weighted"], 12 * 1 + 40 * 1.25 + 200 * 2 + 1500 * 0.1 + 1150 * 5)
        self.assertEqual(got["sessions"], 2)

    def test_active_time_caps_long_gaps_and_counts_captain_messages(self):
        got = json.loads(self.run_cost("ship-a", "--json").stdout)
        # gaps in seconds: 30, 1, 29, 60, 180 (to the sub-agent line), 3300 capped to 300, 60, 60
        self.assertEqual(got["active_minutes"], 12.0)
        # the first message starts the run; one captain line in decisions.jsonl is a gate answer
        self.assertEqual((got["captain_messages"], got["gate_answers"], got["stepped_in"]), (2, 1, 1))

    def write_main(self, *lines):
        with open(f"{self.root}/claude/projects/-some-repo/{SID}.jsonl", "w") as f:
            f.writelines(lines)

    def test_slash_launch_is_the_start_and_only_real_captain_text_counts(self):
        at = "2026-01-01T10:00:00Z"
        for name in ("crew", "crew-b"):
            self.write_main(
                human("a question before the run", at),
                human(f"<command-message>{name}</command-message>\n<command-name>/{name}</command-name>\n<command-args>x</command-args>", at),
                human("yes, spec is fine", at),
                line(type="user", timestamp=at, isCompactSummary=True, message={"role": "user", "content": "This session is being continued"}),
                human("<pasted_content id=\"1\">log</pasted_content> fix this", at),
                human("<task-notification>done</task-notification>", at),
            )
            got = json.loads(self.run_cost("ship-a", "--json").stdout)
            self.assertEqual((got["captain_messages"], got["gate_answers"], got["stepped_in"]), (2, 1, 1))

    def test_missing_ship_or_session_fails(self):
        self.assertNotEqual(self.run_cost("nope").returncode, 0)

    def test_blind_writes_two_diffs_and_a_hidden_key(self):
        repo = f"{self.root}/repo"
        g = lambda *a, cwd=repo: subprocess.run(["git", "-C", cwd, *a], check=True, capture_output=True, text=True).stdout.strip()
        os.makedirs(repo)
        g("init", "-q"); g("config", "user.email", "t@t"); g("config", "user.name", "t")
        open(f"{repo}/f.txt", "w").write("base\n"); g("add", "f.txt"); g("commit", "-qm", "base")
        base = g("rev-parse", "HEAD")
        for name, text in (("a", "from a\n"), ("b", "from b\n")):
            g("worktree", "add", "-q", f"{self.root}/{name}", "-b", name)
            open(f"{self.root}/{name}/f.txt", "w").write(text)
            g("commit", "-qam", name, cwd=f"{self.root}/{name}")
        out = f"{self.root}/blind"
        open(f"{self.root}/a/new.txt", "w").write("not committed\n")
        r = self.run_cost("blind", base, f"{self.root}/a", f"{self.root}/b", "--out", out)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("uncommitted", r.stderr)
        os.remove(f"{self.root}/a/new.txt")
        r = self.run_cost("blind", base, f"{self.root}/a", f"{self.root}/b", "--out", out)
        self.assertEqual(r.returncode, 0, r.stderr)
        key = json.load(open(f"{out}/.key.json"))
        self.assertEqual(sorted(key), ["X", "Y"])
        self.assertEqual(sorted(key.values()), [f"{self.root}/a", f"{self.root}/b"])
        for label, tree in key.items():
            self.assertIn("+from " + tree[-1], open(f"{out}/{label}.diff").read())
        self.assertNotIn("/a", r.stdout + r.stderr)


if __name__ == "__main__":
    unittest.main()
