# Full mode

Feature, bugfix, migration and refactor runs. Read [SKILL.md](SKILL.md) first.

## Phases

Order numbers for the status files are in brackets. Each phase ends on its "Done when" line.

1. **Fetch** (before the chain).
   - Read the repo's `AGENTS.md` and the docs it points to. They hold the tag, deploy and dev-server rules.
   - Run `git fetch origin`. Make a worktree for the run, with a new branch from the fresh default branch. Use the project's setup script when it has one. It copies the env files and installs. Never work in the main checkout. Runs in parallel then do not clash. Move the session into the worktree when you can.
   - The session folder is not a git repo, but holds repos? This is a ship with several MRs. The captain's task names the repos. Ask the captain for the list if it does not.
     - Do the worktree step for each repo, one at a time. Use the same branch name in each repo, unless the repos need different names.
     - Make the ship file with the first repo: `crew-ship create ...`. For every other repo run `crew-ship add-mr <ticket> --repo ... --remote ... --worktree ... --branch ...`. Each MR gets its own run folder.
     - Start the dev server only in a repo that has one. A repo with no dev server skips the server, the `port` file and the captain test URL.
     - Work on one MR at a time, as in "Next MR of the same ticket" below. Do not run two repos in parallel.
   - Start the dev server on a free port (see [e2e.md](e2e.md)). Restart a stale server. Write the port in the spec folder, in the file `port`.
   - Find the fleet name in the `/crew` text (`fleet: <name>`). If there is none, ask the captain. Suggest the repo name.
   - Linear: follow [linear.md](linear.md).
   - `ship: <name>` in the `/crew` text: use that name as the ticket name. The admiral sets it, so ships of one convoy never share a name. Without it, never use a convoy name as the ticket name.
   - `~/.crew/<ticket>/ship.json` already there with `"kind": "scout"`? A scout ran first. The ticket name is the scout's ship name. Read `~/.crew/<ticket>/scout.md`. Run `crew-ship add-mr <ticket> [--task <link>] --repo ... --remote ... --worktree ... --branch ...` in place of `crew-ship create`. Put the findings in the Spec. A task in `ship.json`? Reuse it. Do not make a new one.
   - There with any other `kind`? That name belongs to another ship. Never add an MR to it. Add a short suffix to the ticket name, for example `-2`, and create a new ship file.
   - No ship file yet? Create it: `crew-ship create <ship> --title "<title>" --fleet <fleet> [--task <link>] [--convoy <name>] --repo <main checkout> --remote <host/project path> --worktree <worktree> --branch <branch>`.
   - A Notion page link in the `/crew` text or in the Linear issue description (a proposal or a defect): fetch it with Notion MCP. It is the source for the Spec, next to the issue. Write its link at the top of the Spec. A proposal is large: keep the parts this ticket covers, and name the parts it leaves out.
   - `auto: plan` in the `/crew` text: the plan is already clear. Then `gate-spec` and `gate-tests` do not wait for the captain:
     - Write the Spec from the brief, with no grilling session. Still add its three sections.
     - At each of the two gates, check the work as the captain would: the Spec covers your assignment and shared rules, and each test fails if the code does nothing. Pass the gate yourself, or send the work back.
     - Add one line per gate to `~/.crew/<ticket>/decisions.jsonl`: `{"who":"first-mate","gate":"gate-spec","verdict":"yes","reason":"auto: plan; <one line>","evidence":["<spec path>"],"at":"<ISO time>"}`.
     - `gate-captain` and every later step still wait for the captain.
   - `Images:` lines in the `/crew` text: the captain pasted screenshots in fleet. Read each image. Copy the files into the spec folder, and link them in the Spec where they apply. Sub-agents only see the Spec, so a screenshot that is not in the Spec is lost to them.
   - A message that starts with `Captain (via admiral):` is the captain's answer. The admiral carries it from its own session. Treat it as if the captain typed it here.

   Done when: the worktree is clean, `git log origin/<default>..HEAD` is empty, the server answers HTTP 200 on that port, the port file exists, and `ship.json` exists.
2. **Spec** (10, `gate-spec`). Tell the captain to start a grilling session to make the spec. You cannot start it. Write the spec to the spec folder. Add four sections: allowed behavior changes, how the captain tests it on the dev server, the mocks it needs, and the post-release checklist. The checklist lists what to check on the test environment after the MR is released. One line per check, each with the expected result. It names the URL or command to use. A change with nothing to check after release says so in one line. Give the captain `! crew-open <spec path>` to read the spec in a new herdr tab. Done when: the captain approves the spec.
3. **Spike** (20, `spike`, only when a technical unknown can change the spec). Spawn with [briefs/spike.md](briefs/spike.md). One agent edits the working tree at a time. Done when: the answer is in the spec.
4. **Red or Pin** (30). Spawn with [briefs/red.md](briefs/red.md). Gate (40, `gate-tests`): captain reads the tests. Give the command to see them: `! crew-open diff <worktree>`. Tell the captain to ask of each test: "Would it pass if the code did nothing?" If yes, send it back. The captain's session may not be in the repo, so `/diff` can fail. Back to this phase if they do not pass. After the yes, commit the tests by name. Done when: the captain approves the tests and they are committed.
5. **Green or Move** (50). Spawn with [briefs/green.md](briefs/green.md). It may not edit tests. Check that with `git diff --stat <tests commit> -- <test files>`. It must be empty, except for selectors the spec names. Done when: that check is clean, its specs pass when you run them, and its work is committed.
6. **Review** (60, `review-standards` and `review-spec` run in parallel). Run it when the diff touches auth, sessions, access guards, proxies, security headers or CI config, or when the captain asks. Past runs found real bugs there that nothing else caught. On other diffs, set both review roles to `done` with the summary `skipped`. Spawn with [briefs/review.md](briefs/review.md). They report only. Then one fixer (70) gets the findings. Spawn it with [briefs/fixer.md](briefs/fixer.md). Done when: each finding is fixed or rejected in writing.
7. **Prove** (80, `browser`). Run `/prove` once. Log each failed check with `crew-finding prove`. When the diff changes UI, spawn the browser agent with [briefs/browser.md](briefs/browser.md). Otherwise set `browser` to `done` with the summary `skipped`. Add missing mocks. Done when: `/prove` shows `pass` for every check and each UI is `ok` or `problem`.
8. **Captain test** (90, `gate-captain`). Give the captain the dev server URL with the port from the spec folder, and the steps. Add `! crew-open diff <worktree>` so the captain can read the diff. Log each remark from the captain with `crew-finding captain`. Done when: the captain says okay.
9. **Ship.** Follow [ship.md](ship.md).

Next MR of the same ticket: start phase 4 for it while the last MR waits for review. Use a new run folder. Add its entry first: `crew-ship add-mr <ticket> --repo ... --remote ... --worktree ... --branch ...`. It prints the number N for the run folder.

