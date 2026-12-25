# Rule for the live comparison of the old and the new algorithm (written 25 December 2026, before any run)

Old: 8b71258. New: the commit with the relative score, order by worth, honest charge and a room of 5,000.
Recordings go on after their first batch, whose answer is the same in both. Eight failed runs, twice an arm; four runs without wrong answers, once an arm.
Measured: needed places on screen at the answer over all questions of the folder (main figure), the known wrong questions judged blind,
new wrong answers by check-answers.mjs read by hand, tokens of the new part.
The new version stays only if all hold:
1. places never seen per run: not more than with the old one;
2. known wrong questions right: at least as many as with the old one, minus one;
3. new wrong answers: at most one more than with the old one;
4. tokens of the new part: at most 5% more on average.
This can stop a harmful change. It cannot show that answers improve: that takes new paired runs.

Amended 25 December 15:25 UTC, after 9 of 40 runs: the subscription's five-hour limit stopped the series and 82% of the weekly limit is used until 31 December.
go-failed and rust-failed therefore get one run an arm instead of two (32 runs in all). The reason is the limit; the figures of the first nine runs had been seen.
The measurement expert's objection: rule 1 has no margin, so it fails an equal version half the time. It stays as written.
