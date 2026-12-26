# Plan: test the instruction on how agents word their searches

Written on 26 December 2026. Read [`handoff.md`](handoff.md) first for the goal and the owner's decisions.

**The agent runs of this plan need the owner's consent, and they should wait until the weekly usage limit resets on 31 December 2026, 03:00 UTC.** Everything before them is free.

**State: skeleton. The sections marked "open" are being filled in.**

## The question

Agents are told to build each `--ask` from "2–4 distinctive words" of the question. Of 27 needed passages that are still never shown, 8 rank in the first ten for the question as the user wrote it
and much lower for the agent's words ([trace](stop-rule-plan.md#why-needed-places-rank-low)). Does another instruction make answers more complete?

## Two places hold the instruction, and the first batch follows the hook

- `firstSearch` in [`pretooluse.mjs`](../plugin/hooks/pretooluse.mjs) gives it at the start of the session, with an example: "What happens in the depot guide when the first courier has no van for a parcel?" becomes "depot guide courier no van parcel".
- [`SKILL.md`](../plugin/skills/doktimoi/SKILL.md) gives it once the skill is loaded. Agents are told to send the first batch in the same turn, so **they have not read `SKILL.md` when they word their first questions.**

A change of `SKILL.md` alone would therefore reach only the later calls. Both texts must change together, and `tests/hook.test.mjs` checks the words of the first.

## What was tried before

| Test | Result | What it means here |
| --- | --- | --- |
| Words of the question instead of remembered codes and synonyms (`9663efc`), then the guide's name first (`9b69c03`), 22 December | go-docs: `go-18` right in 2 of 5 runs, then in 10 of 10 | An instruction does change what agents ask. Keep both parts |
| [At most 13 questions a call](../benchmarks/claude/two-batches-2026-12-25-linux/README.md) | 8 wrong of 125, before 5.5. More was shown first, then agents stopped sooner | A better first answer is no result. Count at the end of the run |
| [Look up what the answer would call inferred](../benchmarks/claude/continued-2026-12-25-linux/README.md) | 7 of 22 failures healed with it, 8 without | Do not add a further step to the work; change only the words |
| The user's prompt as extra questions for the added passages, by the tool itself | 35.5 to 33.9 of 47 places, now 35.7 | Extra questions share a fixed room |

New here: the agent's own questions keep more of the user's words. That changes the first answer, the later ones and the added passages together, and adds no question.

## How agents word their questions now

Open.

## Free test of wordings

Open.

## Candidate texts

Open.

## The agent comparison

Open.
