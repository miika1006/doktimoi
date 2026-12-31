# Doktimoi against keyword-search alternatives: stopped after six runs, 10 December 2026

**The pre-registered claim was not tested.** The [pre-registration](../../preregistration.md)
planned 210 runs (eight arms, six corpora, five rounds). The run was stopped by the maintainer's
decision during round 1, after six runs on one corpus, because every alternative used clearly
more tokens than Doktimoi in every run made so far and the remaining 204 runs would have spent
about $190 of model use to confirm it. What exists is one run per arm on one to three corpora:
enough to see the direction, not enough for intervals or a claim of being best.

Doktimoi 0.17.1 (`19a83a9`), Claude Code 2.1.340, `claude-opus-5-5`, medium effort, Windows 11,
Node 26.13.0. Real-time antivirus scanning was on. Each run is a fresh session with only project
settings.

## What was run

- **Pilot** ([prereg-pilot-2026-12-10-windows](https://github.com/miika1006/doktimoi/tree/1f22736b/benchmarks/claude/prereg-pilot-2026-12-10-windows)):
  one run per arm on mixed-notes (all eight arms) and pdf-office (five arms). 13 runs kept, six
  more discarded as adapter failures and rerun.
- **Main run, round 1** (this folder): fi-law with control, Doktimoi, rga, rgx, Recoll and QMD.
  The bm25-search run was interrupted by the stop and its partial folder was removed; bm25s and
  the other five corpora never ran.

All 19 kept runs together cost $17.95 at API prices.

## Results

One run per cell. "Answers" is the automatic check
(`node benchmarks/corpora/check-answers.mjs`): positives supported + positives needing a person's
review, of the positives, then negatives stated absent. **No answer was judged by hand**, so the
review answers are neither correct nor wrong here. "× Doktimoi" is the arm's tokens divided by
Doktimoi's on the same corpus.

### fi-law (72 Finnish statutes, 21 positives, 5 negatives) — main run, round 1

| Arm | Tokens | × Doktimoi | Cost | Rounds | Answers |
| --- | ---: | ---: | ---: | ---: | --- |
| **Doktimoi** | **254,780** | 1.00 | **$0.70** | 4 | 13 + 7 / 21, 5/5; **one wrong value (fl-20)** |
| rgx | 530,845 | 2.08 | $0.82 | 8 | 14 + 7 / 21, 5/5 |
| rga | 639,873 | 2.51 | $0.95 | 9 | 14 + 7 / 21, 5/5 |
| Control (Read, Grep, Glob) | 970,713 | 3.81 | $0.94 | 14 | 14 + 7 / 21, 5/5 |
| Recoll | 1,233,457 | 4.84 | $1.24 | 17 | 14 + 7 / 21, 5/5 |
| QMD | 1,462,815 | 5.74 | $1.40 | 15 | 14 + 7 / 21, 5/5 |

### mixed-notes (358 Markdown notes, 20 positives, 4 negatives) — pilot

| Arm | Tokens | × Doktimoi | Cost | Answers | Audit |
| --- | ---: | ---: | ---: | --- | --- |
| **Doktimoi** | **382,182** | 1.00 | $0.80 | 18 + 2 / 20, 4/4 | passed |
| rga | 508,015 | 1.33 | $1.07 | 15 + 2 / 20, 4/4 | passed |
| bm25s | 542,042 | 1.42 | $0.79 | 18 + 2 / 20, 4/4 | **failed** (ran `grep` on the corpus) |
| bm25-search | 594,932 | 1.56 | $0.81 | 16 + 2 / 20, 4/4 | passed |
| Control | 717,630 | 1.88 | $0.96 | 18 + 2 / 20, 3/4 | passed |
| QMD | 721,110 | 1.89 | $0.94 | 17 + 2 / 20, 4/4 | passed |
| rgx | 723,428 | 1.89 | $0.99 | 18 + 2 / 20, 4/4 | passed |
| Recoll | 878,276 | 2.30 | $0.92 | 16 + 2 / 20, 4/4 | passed |

### pdf-office (12 PDF, 2 DOCX, 2 XLSX; 19 positives, 5 negatives) — pilot

| Arm | Tokens | × Doktimoi | Cost | Answers | Audit |
| --- | ---: | ---: | ---: | --- | --- |
| **Doktimoi** | **520,993** | 1.00 | **$0.57** | 13 + 6 / 19, 4/5 | passed |
| rga | 869,795 | 1.67 | $0.98 | 12 + 4 / 19 with 3 false absences, 5/5 | passed |
| Recoll | 962,289 | 1.85 | $0.95 | 13 + 6 / 19, 5/5 | **failed** (a `grep` the command parser rejects) |
| rgx | 1,223,075 | 2.35 | $1.05 | 13 + 6 / 19, 5/5 | passed |
| Control | 1,534,235 | 2.94 | $1.08 | 13 + 6 / 19, 4/5 | passed |

## What this shows, and what it does not

- **Tokens:** Doktimoi used the fewest in all three corpora; every alternative used 1.3 to 5.7
  times as many.
- **Cost:** Doktimoi was cheapest on fi-law and pdf-office. On mixed-notes bm25s ($0.79, in a run
  that failed its audit) and bm25-search ($0.81) cost the same as Doktimoi ($0.80) within one
  run's noise, although they used about 1.5 times the tokens.
- **Accuracy, where Doktimoi was behind:**
  - fl-20 (fi-law): Doktimoi answered 38,05, the value of an older version of a tax table that
    the same statute file also holds; the table in force says 36,71, and all five other arms
    found it.
  - po-24 (pdf-office, a negative): Doktimoi and the control answered it; rgx and Recoll stated
    it absent.
- **Accuracy, where Doktimoi was ahead:** on mixed-notes rga, bm25-search, Recoll and QMD each
  lost one to three positives that Doktimoi supported; on pdf-office rga had three false absences
  (it cannot read `.xlsx`).
- **Not shown:** anything about variation between runs, the go-docs, node-api and open-records
  corpora, the three text-only tools on fi-law (bm25-search, bm25s) or anything a hand judgement
  of the review answers would change. Recoll ran version 1.43.14 inside WSL, so its wall time is
  not comparable.

## Why it stopped

The purpose was to learn whether any alternative does the job with fewer tokens. After every arm
had run at least once, none did, and the gap was large enough (a third more tokens at best,
nearly six times at worst) that further rounds were judged a waste of tokens. The two accuracy
findings above are followed up in Doktimoi itself, not by more comparison runs.

Follow-up: the fl-20 miss came from ranking (the table in force is raw HTML, whose tags made its
passage look longer than the older pipe table) and is fixed in 0.17.2; three reruns of the
Doktimoi arm all give 36,71
([fi-law rerun](../corpus-fi-law-doktimoi-2026-12-10-windows/README.md)). On po-24 Doktimoi's
answer says the policy offers no payment, the same content as the answers marked absent, so
nothing was changed for it.
