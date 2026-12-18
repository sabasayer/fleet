# Linear

Used in Fetch, in full and lean mode.

- Linear rule: run `crew-config linear <remote>`. It prints the rule for this repo from `~/.crew/config.json`, or `{}`.
  - `"required": true`: every branch in this repo needs a Linear issue that is in a project. With no issue yet (no `linear: <issue URL or ID>` and no Linear task in `ship.json`; `linear: new` counts as no issue), run the `paper-trail` skill when it is installed. Give it the task text, with any Notion link in it. It makes the Notion and Linear trail with the captain, and gives the issue to use as `linear: <ID>`. Without that skill, act as `linear: new`.
  - An issue given, under a required rule: check its trail once. Fetch its project with Linear MCP `get_project`. Neither the project nor the issue links to a Notion page? Tell the captain in one line, and go on. The captain can run `/paper-trail` later.
  - Team and project: use the rule's `team` and `project` when it has them. Ask the captain for the missing ones, in one question. Suggest the project from the task.
  - An issue you fetch has no project? Ask the captain for one, and set it with Linear MCP `save_issue`.
- Without a required rule, Linear is opt-in. Do this only when the `/crew` text has `linear: <issue URL or ID>`, `linear: new`, or a Linear issue URL (`linear.app/.../issue/<ID>`) with no `linear:` label. A bare issue URL counts as `linear: <that URL>`. A Linear issue URL in the `task` of an existing `ship.json` (a scout ran first) also counts, as `linear: <that URL>`. A Linear project or document URL does not count. With none of these, skip this bullet.
  - `linear: <issue URL or ID>` or a bare issue URL: fetch the issue with Linear MCP `get_issue`.
  - `linear: new`: run Steps 1 and 2 of `/linear-setup`, with the team and project from the rule or the captain. Skip its Step 3, because crew makes the branch in a worktree.
  - Use the issue's `gitBranchName` as the worktree branch, in place of a branch name you make up.
  - Use the issue URL as `--task <link>` for `crew-ship create` or `crew-ship add-mr`. A task already in `ship.json` wins. In that case, use that task in place of the `linear:` text.
