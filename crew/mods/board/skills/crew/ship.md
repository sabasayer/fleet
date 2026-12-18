# Ship

Used by full and lean mode.

- The `ship-merge-request` skill exists? Use it for the commit, push, MR and pipeline. Tell it the crew rules below.
- No such skill? Use the project's ship flow. Then watch the pipeline (see "Watch the pipeline").
- Crew rules: stage files by name. Never run `git add docs/` or `git add -A`. Commit only when each commit is green alone, or else squash. Ask who reviews, unless the brief names the reviewers. When `~/.crew/directory.json` lists reviewers for this repo's area, suggest them. Do not assign anyone else yourself.
- When the MR is open, run `crew-ship url <ticket> <N> <MR link>`.

Done when: the pipeline is green, the MR link is in the ship file, and no member of the run still shows `running`. Set the state of any member that does.

**Watch the pipeline.** Run the command as a background Bash call. Do not poll by hand.
- Run `crew-wait-pipeline <worktree> --mr <number>`. It works for GitLab and GitHub. It prints `success`, `failed`, `canceled` or `timeout`, then the pipeline link. On failure it lists the failed jobs with their log tails. A failure only in allow-failure jobs counts as success. A GitHub repo with no checks prints `success` and a note.
- The command is missing? Tell the captain. Do not guess that the pipeline passed.
- `failed` or `canceled`: send the failed job log to one fixer ([briefs/fixer.md](briefs/fixer.md)). Its findings use the source `ci`. Never push a blind retry. After two failed fixes, stop and ask the captain.
- Do not say the pipeline is green without this output.
