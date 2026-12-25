# Why agents left out a rule they had on screen

A debrief in two rounds, 25 December 2026, on the zone rule of the Kubernetes task: when fewer zones than `minDomains` are
eligible, the global minimum counts as 0. The task asks what happens when a zone is unavailable.

| Runs | Rule on screen | Stated in the memo |
| --- | ---: | ---: |
| Doktimoi, 15 runs (ten of 22 December, five of 25 December) | 10 | 3 |
| Ordinary files, 5 runs | 5 | 2 |

Counted by phrase (`replay/plans.json`). Two of the seven memos without the rule give part of it (a5 its effect, b4 that
`minDomains` changes the skew).

**How.** The sessions were gone, so the ten Doktimoi runs that had the rule on screen were rebuilt from their recordings with
[`sessions.mjs`](../../../replay/sessions.mjs) and resumed. Round 1 asked those that left it out why, and those that stated it how they came to. Round 2 showed
each agent all the other replies and asked again. Same model as the runs, about $4.15 at list price. `a` is
`kube-2026-12-22-linux/plugin`, `b` its `plugin-repeat`, `c` the `kubernetes` runs of this folder; the number is the run.

**What they said, after seeing each other's replies.**

- Most answered "zone unavailable" from the section "Known limitations". Their question had asked for "zone unavailable known
  limitations", and the section looked like the whole answer. The rule stood in the definition of a field, in other words
  ("eligible domains"), and they did not connect the two.
- Several then wrote that the documents do not establish the outcome (b2, b4, c1), which is wrong.
- The field is optional and the design did not set it, so they passed over it.
- Only a1 connected the rule with zone loss, and its next call shows it ("minDomains topology spread zone nodes unavailable
  pending"). c3 and c5 had summed up every field they had read, and did not apply the rule either.
- Three first blamed the word limit (a2, a5, b4). The others did not believe it, all three took it back in part or whole, and the memos do not support it: those with
  the rule have 1,626 to 1,863 words, those without 1,556 to 1,835.
- All ten proposed nearly the same instruction: before calling an outcome "not established", go back over the definitions already
  read for a rule whose condition decides it, and state its effect.

**What this is worth.** These are explanations after the fact by one model, and round 2 makes agreement likely. Only the calls,
quotes and memo lengths were checked against the recordings. The proposed instruction is untested, and the agents name its risks
themselves: longer answers, and rules applied where their condition does not hold.
