---
name: crew-retro
description: Turn repeated crew findings into code checks (lint rules, types, tests, CI steps) and find brief rules that no finding needs. Use when the captain asks for a crew retro, or about once a month.
disable-model-invocation: true
---

# /crew-retro

Rules in briefs depend on a model reading and obeying them. A code check does not. This retro moves lessons out of the briefs and into code, and finds rules that no longer earn their place.

## Sources

- `~/.crew/*/findings.jsonl`: one line per finding, written with `crew-finding`. Fields: `source`, `kind`, `summary`, `file`, `outcome`, `reason`, `gate`, `run`, `at`. If `CREW_BOARD_ROOT` is set, use that folder in place of `~/.crew`.
- `~/.crew/*/decisions.jsonl`: captain decisions and gate verdicts.
- Human review comments on each MR in `~/.crew/*/ship.json` (`mrs[].url`). Read them with `glab` or `gh`. Skip a host you cannot reach, and say so.
- The crew skill and its briefs, to match findings with the rules that try to prevent them.

Default window: since the last retro note in `~/.crew/retro/`, or the last 30 days.

## What to find

- **Repeats.** Group findings by `kind`. A kind seen three or more times, or twice across different repos, is a candidate for a code check. Merge kinds that mean the same thing, and say which ones you merged.
- **Where the check goes.** For each candidate: the cheapest check that fails on the bad code. That can be a lint rule (an existing rule to turn on first, a custom rule only when none fits), a type, a shared test helper, or a CI step. Name the repo and the file. A finding that only a person can judge stays a brief rule.
- **Rules that earn nothing.** A brief rule whose problem never shows up in findings, and that no code check backs, is a cut candidate for the Unhobble audit.
- **Rejected findings.** A kind that is mostly rejected means the reviewers look for the wrong thing. Propose a change to `briefs/review.md`.
- **Captain remarks.** Repeats in `source: captain` show what the spec or the captain test misses.

## Output

Write `~/.crew/retro/<date>.md`. Give the captain a numbered list, most repeats first. Each line has the kind, the count, one example, the proposed check and where it goes. Recommend yes or no for each.

The captain decides. For each yes, offer a Linear issue (`paper-trail` when the repo's rule requires it) or a crew run. Edit no repo and no brief in the retro itself.

Done when: the retro file exists and the captain answered each line.
