# Unhobble 2: crew audit (keep / cut / rewrite)

Date: 2026-12-18. Source: fleet `main` at `93b9b91` (crew plugin 0.26.2).
Scope: `crew/mods/board/skills/crew/` (SKILL.md, briefs, e2e.md, status.md).
Admiral and ship-work come next, in that order.

Verdict rules come from the project page:

- **Keep:** a boundary, a captain gate, a schema guard, a final check by code, or a cost rule that does not depend on the model.
- **Cut:** it only helps a weaker model.
- **Rewrite:** the rule is right, but it has no reason or no scope.

## Biggest wins first

1. **Split lean mode out of SKILL.md.** Each lean run loads all 20.5 KB (about 5,100 tokens). The full-mode phases are 10.3 KB of that, and lean never uses them. Lean borrows only two parts: the Linear bullets of Fetch and the Ship rules. Move those two into their own files, then move full mode into `full.md`. SKILL.md keeps the shared parts and picks the mode. This saves about 2,500 tokens on each of the 45+ lean runs. This change is not a model question, so it needs no trial.
2. **Scope Review by risk (changed after the evidence).** Review is mostly nits: about 5 findings per report. But in large auth, guard, proxy and CI-config runs, it found real bugs that nothing else caught. Keep it on by default for those diffs. Make it opt-in for small ones. This is the main question for the A/B trial: count the findings that only Review caught.
3. **Stop re-reading each hand-off.** The first mate reads every `git diff`. That is a model checking a model. Keep the part done by code: run the specs the agent names. `/prove` and the captain gates stay.
4. **Turn the small caps into backstops with a reason.** The evidence: the e2e cap was never hit (max 7 calls). The browser cap stopped almost-finished work 3 to 4 times. The 8 e2e call cap shows up four times, each time as a bold first line. The browser agent has a 60 tool call cap. The spike report has a 400-word cap. State the real cost once in `e2e.md` (time and Docker per run). Keep one hard limit as a backstop, set well above a normal run. This matches the 2026-12-03 finding: no caps that stop builders halfway.
5. **Move the Linear branches into code.** The Fetch phase has about 12 Linear bullets. `crew-config linear <remote>` could print the action to take (`paper-trail`, `get_issue`, `linear-setup`, or skip). The skill then says "do what `crew-config linear` prints".

## SKILL.md

| Rule | Pattern | Verdict | Note |
| --- | --- | --- | --- |
| First mate never writes code | Fixed roles | Rewrite | Give the reason: fresh context for long runs, and Red/Green stay split so tests stay honest. A one-line fix in lean mode does not need a sub-agent. |
| Read each hand-off's `git diff` | Review at every stage | Cut | A model re-reads a model. The captain reads the diff at `gate-tests` and `gate-captain` anyway. |
| Run the unit specs the agent names | Check by code | Keep | Cheap, and done by code. |
| Do not run e2e yourself, read the log | Cost rule | Keep | |
| Fail twice → ask, with the shared premise | Backstop | Keep | The premise line makes the gate message useful. |
| Three-line start message, do not wait | | Keep | Cheap. It catches a wrong goal early. |
| Convoy paragraph | Boundary | Keep | Ships must not share worktrees or names. |
| Mode list; lean only when asked | | Keep | |
| Fetch: worktree, fresh default branch, never main checkout | Boundary | Keep | Parallel runs depend on it. |
| Fetch: multi-repo sub-steps | Fixed steps | Keep | Order matters (ship file first, then `add-mr`). |
| Fetch: Linear bullets (about 12) | Fixed steps | Rewrite | Move the branching into `crew-config linear`. See win 5. |
| Fetch: scout / kind / suffix rules | Schema guard | Keep | Could move into `crew-ship create` (refuse a name of another kind). |
| Fetch: `auto: plan` self-gating | Captain chose it | Keep | |
| Fetch: copy `Images:` into the spec | | Keep | Sub-agents see only the spec. The reason is already there. |
| "Done when" lines | Final check | Keep | Mechanical and short. |
| Spec gate, test gate, captain gate | Captain gates | Keep | On the keep-list. |
| "Would it pass if the code did nothing?" | | Keep | This is the test quality rule. |
| Green may not edit tests | Boundary | Keep | On the keep-list. |
| Spike phase | | Keep | Already only "when an unknown can change the spec". |
| Review phase (two reviewers + fixer) | Review at every stage | Rewrite | On for risky diffs (auth, guards, proxies, CI config), opt-in for small ones. Trial question. See win 2. |
| Browser agent after `/prove` | Fixed roles | Rewrite | Run it only when the change has UI the captain cannot reach without mocks. Otherwise the captain test covers it. |
| `/prove` once | Final check | Keep | On the keep-list. |
| Ship: stage by name, no `git add -A`, no self-assigned reviewers | Boundary | Keep | |
| Watch pipeline with `crew-wait-pipeline`, never claim green without output | Check by code | Keep | |
| Tell the captain the time estimate before each agent, "do not reuse numbers" | Fixed steps | Rewrite | Keep the estimate in `--phase` (the board shows it). Drop the chat line and the "do not reuse" rule. |
| Gate messages: numbered decisions with a recommended answer | | Keep | For the captain, not for the model. |
| Extra checks only when asked | | Keep | Review on small diffs moves here. |
| Handoff, no idle agents, no `SendMessage` resume | Cost rule | Keep | On the keep-list. |
| Tokens: "check the cap is in the first line, put the cap in the spawn text" | Small budgets, check ritual | Cut | Goes with win 4. |
| Review agents read the diff only | Cost rule | Keep | Only matters if Review runs. |
| Never open an image | Narrow tool | Rewrite | Give the reason (image tokens). Allow one look when `crew-visual-diff` flags a change it cannot explain. |
| No crew files in the repo, no tags, no deploy | Boundary | Keep | |
| Delete `spec/` after release check | | Keep | |

## Briefs

| Brief / rule | Pattern | Verdict | Note |
| --- | --- | --- | --- |
| Bold "Cap: N … Do not continue." first line (red, green, fixer, browser) | Small budgets, boosters | Rewrite | One backstop with the real cost, in `e2e.md` only. |
| common: status rides on a real command | Cost rule | Keep | Each turn re-reads the context. The reason is already there. |
| common: handoff note, retry at most twice, decision list | Cost rule, backstop | Keep | The decision list feeds Reflect and the captain. |
| common: never open an image | Narrow tool | Rewrite | Same as SKILL.md. It is stated three times now. Keep one copy. |
| red: select by role or test id; fail if code does nothing; bugfix test first | Proof | Keep | |
| red/green: e2e budget paragraph (copied 3 times) | Small budgets | Rewrite | Point to `e2e.md`. |
| red/green: "Context limit" block (read files in full, one search per question, edit tool, no edit scripts) | Scripted habits | Cut | Written for older models. Watch for waste in the trial. |
| red/green: stop at about 150k context, hand off | Real limit | Rewrite | Tie it to the real window of the model in use. Keep the handoff. |
| green: check each new `data-testid` in the DOM | Check ritual | Cut | Red's tests select by test id, so a missing one already fails a test. |
| green: run Docker once, after the last source change | Cost rule | Keep | Docker runs are slow. |
| fixer | | Keep | Only runs when Review or the pipeline fails. |
| review: list of known risks | | Keep | Real past bugs. Only matters if Review runs. |
| browser: 60 tool call cap | Small budgets | Cut | Replace with the common backstop. |
| browser: `take_snapshot` over screenshots | Cost rule | Keep | |
| spike: "Under 400 words" | Small budgets | Cut | |
| build (lean): "Read in this order" | Fixed steps | Rewrite | List the sources. Drop the order. |
| build (lean): rest | | Keep | Already lean. |

## e2e.md and status.md

| Rule | Verdict | Note |
| --- | --- | --- |
| Free port, print it, never a fixed port | Keep | A taken port tests another agent's code. |
| One container, at most 4 workers, real worktree, `.env` safe | Keep | Boundaries on shared machines. |
| Rebuild decided by the script, not the agent | Keep | |
| No `tail -f`, `sleep` or poll loops | Keep | Cost rule. Each poll is a turn. |
| Only changed specs while working, flake check once at the end | Keep | Real cost. Give the time per run. |
| 8 call hard stop | Rewrite | Becomes the single backstop (win 4). |
| Find-the-scripts steps 1-5 | Keep | Order matters: docs before guessing. |
| status.md | Keep | Tool docs for `crew-status` and `crew-ship`. They protect the board's schema. |

## Count

About 55 rules checked. Keep 36, rewrite 13, cut 6. Most of the saving comes from two changes: splitting lean mode out (tokens on every run) and scoping Review by risk (agents and wall time on small full runs).

## Evidence (this Mac, 2026-12-18)

Counted from 129 run folders in `~/.crew`, 43 first-mate sessions and about 450 sub-agent logs. Sessions older than about 30 days are deleted, so questions that need session logs cover only part of the runs. Counts come from keyword search and are approximate.

- **Runs:** 74 full, 32 lean, 10 migration, 13 other. The Linux box adds 45 lean and 8 full.
- **Re-spawns:** about 1.05 per role. Most came from new rounds the captain asked for, not from failures.
- **Review:** ran in 73 runs. About 570 findings, about 5 per report, mostly nits. In the runs with exact numbers, 76% were fixed. About 25 to 30 were real behavior bugs, mostly in 6 to 8 large auth, guard, proxy or CI runs. Some of those would have reached the MR: a CI failure hidden by `allow_failure`, a 404 hidden by mocks, guard bypasses.
- **Hand-off diff re-read:** about 119 "I checked it myself" messages. 2 catches, both minor (a forbidden comment, a skipped e2e run). The spec re-run never caught a false pass.
- **e2e cap (8):** never hit. The highest use was 7 calls. Blocks came from a dev-server lock and machine load.
- **150k context stop:** never hit.
- **Browser cap (60):** hit 3 to 4 times, each time with the work almost done. One agent ignored it and used 137 calls.
- **Browser agent:** about 41 real runs, about 9 found problems. Some of those a captain would likely miss: a raw value after paste, a full token in the server log. Skipped in about 40% of runs as "no UI change".
- **Spike:** ran in 4 runs only. 12 more were skipped.
- **Images:** no missed visual bug found. Too little data to change the rule.
- **ship-work Phase 4b:** 15 sessions used ship-work. Only 3 ran 4b, and 1 found real crashes. Too little data. Give it the same rule as crew Review.

## Proposed trial (input for Unhobble 3)

- **A:** crew as on `main` today.
- **B:** wins 1 to 4 applied (Review scoped by risk). Win 5 is a code change and does not change model behavior, so it can land without a trial.
- Lean trial: compare tokens and wall time. Expect the same diff.
- Full trial: compare findings caught before the MR, CI result, review comments on the MR, and the blind verdict.
