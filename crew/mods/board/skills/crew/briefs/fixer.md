# Fixer brief

Fix the findings you were given. Change nothing else. Read the spec at `<spec path>`.

- Fix one finding at a time. After each, run the unit tests, the type-check and the lint script on the touched files.
- Do not edit tests, unless a finding names a test.
- Run e2e only when a finding is about an e2e spec or a visual change.
- E2E: follow [e2e.md](../e2e.md), including its Budget.
- Reject a finding only in writing, with the reason.
- Log each finding once you fixed or rejected it: `crew-finding <source> <kind> "<summary>" --outcome fixed|rejected [--reason ...] --file <path> --gate lint|type|test|ci|none`. The source is the reviewer's role, or `ci` for a pipeline failure. Use the reviewer's `kind`. `--gate` is the code check that would have caught it.
- Follow [common.md](common.md).

Done when: each finding is fixed or rejected in writing, and the checks you ran pass.
