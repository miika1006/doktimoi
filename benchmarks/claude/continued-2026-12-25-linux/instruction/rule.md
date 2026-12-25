# Rule for the instruction, written before any run (25 December 2026)

Nine failed recordings (11 wrong answers) go on from just before their answer, twice with the instruction and twice without; four recordings
without wrong answers go on once each way. Same plugin (8b71258) in both arms.
I judge the 11 known wrong questions in every continued run without seeing the arm, and check all other answers with check-answers.mjs.
The instruction goes on to the full comparison only if all hold:
1. at least 5 more of the 22 known wrong answers are right with it than without it;
2. it makes no more new wrong answers than the unchanged arm, plus one;
3. the new part costs at most 60,000 tokens more a run on average (about one more call).
