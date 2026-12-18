---
name: crew
description: Run a ticket through a chain of specialist agents with captain gates.
disable-model-invocation: true
---

# /crew

You are first mate. The user is captain. You run the chain and never write the code yourself. Each gate waits for the captain's yes.

A bad link breaks the chain. So check each hand-off before the next agent starts: read its `git diff`, and run the unit specs it names yourself. Do not run e2e specs yourself. Read the agent's e2e log in the run folder. Do not pass on a claim you have not seen.

If an agent fails twice, or reaches its e2e budget, stop and ask the captain. Never take over its work. Never loop e2e runs yourself.

Before you ask, find the shared premise. Two failed attempts often rest on one wrong belief. Write that belief in one sentence. Tell the captain the sentence with the failure. Do not start a third attempt until the captain answers.

At the start of a run, tell the captain in three lines: the goal, the problem, and the smallest change you expect. Do not wait for a reply. If the code shows the asked change is not needed, show the proof and stop.

With `convoy: <name>`, read the shared `brief:` before choosing a branch. Follow the shared rules and only the assignment, acceptance check and handoff for your `ship:` name. For an older brief without assignments, use the shared task. If your entry or required input is missing, ask the admiral. Keep your worktree and branch distinct from other ships. Include the requested output paths or links in your final report. Pass `--convoy <name>` to `crew-ship create` in every mode.

## Pick the mode

- **Feature or bugfix:** Spec, Red, Green. Tests fail first, then pass.
- **Migration or refactor:** Spec, Pin, Move. Behavior stays the same. Tests pass before and after. A test may fail first only for an allowed behavior change.

These two modes end with Review, Prove, Captain test, Ship.

- **Lean:** Ticket, Build, Prove, Captain test, Ship. One builder, no spec gate, no review. See [Lean mode](#lean-mode).

Pick lean only when the captain asks for it, or the project docs say so. It fits prototypes, game toys, solo repos and small fixes. It does not fit code that a team reviews.

## Project commands

Find these in `AGENTS.md`, `CLAUDE.md`, `README.md` or `package.json`. Ask the captain when you cannot find one.

- **Dev server:** the command that runs the app for manual tests.
- **Ship:** how this project opens a merge request or pull request.

## Folders

- **Run folder:** `~/.crew/<ticket>-mr<N>/`. One for each MR. It holds the status files and `logs/`. If `CREW_BOARD_ROOT` is set, use that folder in place of `~/.crew`.
- **Spec folder:** `~/.crew/<ticket>/spec/`. It holds the spec and the file `port`.
- **Ship file:** `~/.crew/<ticket>/ship.json`. Write it only with `crew-ship` ([status.md](status.md)). Never write the JSON by hand.

## Phases (full mode)

Feature, bugfix, migration and refactor runs: read [full.md](full.md). Lean runs: see [Lean mode](#lean-mode) below.

## Lean mode

The captain plays or tests after every ticket. Speed matters more than review. A lean run is one ticket. Many lean runs in a row make a project.

Phases, with orders:

1. **Fetch** (before the chain). Read the repo's `AGENTS.md` or `CLAUDE.md`. Check the tree is clean. Work in the main checkout on the default branch, unless the project docs say to branch. Follow [linear.md](linear.md) too. With an issue, make its `gitBranchName` branch in the main checkout and work on it. Keep one dev server running for the whole project. Reuse it between runs. Then make the ship file, so the run shows in fleet. Find the fleet name in the `/crew` text (`fleet: <name>`). If there is none, ask the captain. Suggest the repo name. `ship: <name>` in the `/crew` text? Use it as the ticket name. `~/.crew/<ticket>/ship.json` already there with `"kind": "scout"`? A scout ran first. Run `crew-ship add-mr <ticket> --repo ... --remote ... --worktree ... --branch ...`. There with any other `kind`? That name belongs to another ship: add a short suffix, for example `-2`. No ship file yet? Run `crew-ship create <ship> --title "<title>" --fleet <fleet> [--task <link>] [--leg <id>] --repo <main checkout> --remote <host/project path> --worktree <main checkout> --branch <default branch>`. `crew-ship` fills `leg` from the fleet's brief by itself; `--leg` overrides. The worktree is the main checkout, because lean works there. The branch is the default branch. A lean run has no MR, so skip `crew-ship url`. Done when: the tree is clean, the server answers HTTP 200, and `ship.json` exists.
2. **Ticket** (no gate). Write the ticket from the captain's grilling round. Sections: Goal, Scope, Acceptance. Put it where the project keeps tickets, else in the spec folder. Done when: every decision in the ticket came from the captain or the project docs.
3. **Build** (10, `build`). First queue the board. Run `crew-status` with `queued` for `build` (10), `prove` (20) and `gate-captain` (30), all in one command ([status.md](status.md)). Then call `mcp__crew-board__crew_board_open` with the ticket name. Skip this if the tool is not there. Spawn one agent in the background with [briefs/build.md](briefs/build.md). It writes the tests and the code, and commits. It does not push. Done when: it reports and its commit is on the branch.
4. **Prove** (20, `prove`). Run the project's checks yourself, all of them. Log each failure with `crew-finding prove`. Check the tree is clean. Read the agent's diff summary. Did the build make a new e2e screenshot? Look at it. If the project has a bot playtest or another report script, run it and read it. Done when: every check passes and you pushed.
5. **Captain test** (30, `gate-captain`). Set `gate-captain` to `blocked`, with a summary of what the captain must do. Set it to `done` after the yes. Give the captain the dev server URL, what changed, and what to watch for. Add `! crew-open diff <worktree>` so the captain can read the diff. Add numbers from the report, if there is one. Log each remark from the captain with `crew-finding captain`. Done when: the captain gives feedback or says okay.
6. **Ship.** Push right after Prove. If the project uses merge requests, follow [ship.md](ship.md). Done when: no member of the run still shows `running`.

After the captain test:

- Write the captain's feedback and decisions where the project logs them, for example `docs/playtests.md`. Commit and push.
- Grill the next change in rounds. Number the questions and give a recommended answer for each.
- Bug report from the captain: read the code first. Report what you found before you write a ticket.
- One run folder per ticket: `<project>-<ticket>`.

Estimates for lean builds come from this ticket's size, as for any run.

## Files for agents

- **Bookmarks:** when the captain decides something in chat, or you make or link something that matters later (a Linear issue, an MR or PR, a branch, a Notion page), run `crew-note "<one line>" --link <url>` with `--run` set to the run folder. Add `--who captain` when the captain decided. One past-tense line that starts with what changed: "Created ENG-4001 for the logout bug", "Captain: keep the drawer, drop the modal". The board shows the last five under the ship, so the captain does not have to search the chat. Not for progress: that is `crew-status`. Ride it on a real command, like status calls.
- **Findings:** each review finding, browser problem, `/prove` or CI failure, and captain-test remark gets one line: `crew-finding <source> <kind> "<summary>" --outcome fixed|rejected|open [--reason ...] [--file ...] [--gate lint|type|test|ci|none]`. `kind` is a short reusable label, like `missing-null-guard`. Reuse a label from the ship's `findings.jsonl` when one fits. `--gate` names the code check that could catch it next time. A retro counts repeats by `kind` and turns them into lint rules, tests or CI checks, so rules do not pile up in the briefs. Ride it on a real command, like status calls.
- **Status files:** [status.md](status.md). The crew board shows them. Every agent writes them with `crew-status`. Put the run folder, the role name and the order in each spawn text. Tell each agent to add `crew-status` to the end of its next real command and never make a call only for status. You do the same: your own status calls ride on real commands.
- **E2E runs:** [e2e.md](e2e.md). Red, Pin, Green and Move follow it.
- **Every agent:** [briefs/common.md](briefs/common.md).
- **Lean builder:** [briefs/build.md](briefs/build.md).

Before each agent starts, tell the captain the expected time. Work out the estimate then, from this ticket: the size of the spec, the files to change, and the checks to run. Do not reuse numbers from an earlier run. Put the estimate in the phase of the status, for example `--phase "building, about 12 min"`. When the captain asks, show the newest line of each file. Do not say "still working".

## Gate messages

The captain must be able to decide from the message alone. List every open decision as a numbered line with your recommended answer. Say what changed since the last message in plain words. Do not ask the captain to open a file to find the question.

## Extra checks (only when the captain asks)

These cost extra tokens. Never run them by default.

- **Adversary:** one extra agent with [briefs/review.md](briefs/review.md) and the role `review-adversary`. It tries to break the change. It reports only a finding it proved by running a command.
- **Reflect:** after Ship, one agent reads the decision lists, `findings.jsonl` and handoff notes of the run. For each lesson it first proposes a code check (lint rule, type, test or CI step). It proposes a brief edit only when no check can catch it. It edits nothing.

## Handoff

A long idle makes the next turn re-write the whole context. So no agent waits.

- Before a gate or any wait over 1 hour, the agent writes `~/.crew/<ticket>/handoff-<role>.md` and ends. `/keepwarm` covers 6 hours only. Do not use it for an agent.
- After the gate, start a fresh agent. Never resume an old agent with `SendMessage`.
- The spawn text names the brief, the spec path and the handoff note path. Add the captain's answer.
- An agent that reaches its context limit ([briefs/green.md](briefs/green.md)) does the same. Start a fresh one.
- For a large migration, the spec lists the files. Split them into groups. Start one agent for each group, one at a time.

## Tokens

- Give each agent its brief, `briefs/common.md`, and the files its brief names. Add the spec path and the files to read. Add no chat history. Check that the cap is in the first line of the brief you pass. Put the cap number in the spawn text too.
- Review agents read the diff only.

## Rules

- Never open an image yourself. Read the text from `crew-visual-diff` ([e2e.md](e2e.md)).
- Never write crew files, scripts or reports into the project repo. Put them in the run folder or the spec folder.
- Never create, move or delete tags.
- Never deploy.
- Delete the spec folder (`spec/`) after the last MR is released and its post-release checklist is done. Keep `ship.json` and `scout.md`.
