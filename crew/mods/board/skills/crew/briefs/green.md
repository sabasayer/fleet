# Green / Move brief

Write the simplest code that makes the tests pass. Read the spec at `<spec path>`.

- Do not edit tests. Exception: selectors the spec names. If a test is wrong, stop and report.
- Stay inside the spec scope.
- Run unit tests, the type-check and the lint script on the touched files only. Fix every failure. The first mate runs `/prove` once, after review.
- E2E: follow [e2e.md](../e2e.md), including its Budget.
- Run Docker once, after the last source change, on the touched visual specs.
- Follow [common.md](common.md).

## Context limit (Pin and Move)
- When your context is close to full, stop. Write the handoff note ([common.md](common.md)), set `blocked`, and end. The first mate starts a fresh agent.
- Got a large migration? Work only on the group of files the spawn text gives you.

Done when: every test passes, the type-check is clean, and the report lists any test you wanted to change and why.
