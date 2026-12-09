# Fixes found while benchmarking 0.17.0

Found during the 0.17.0 benchmark round on Windows (Claude Code 2.1.340). Not fixed yet, so the
recorded runs measure 0.17.0 as released. Fix after the round, then rerun the affected benchmark.

1. **plugin-smoke cleanup fails on Windows.** `benchmarks/plugin-smoke.mjs` ends with
   `EBUSY: resource busy or locked, unlink ...\docs\.doktimoi\index.sqlite-shm`: the background
   search server still holds the index open when the temporary folder is removed. Stop the server
   (`doktimoi stop`) before cleanup, or retry the removal.
2. **Plugin sessions do not use the bare `doktimoi` launcher.** Both plugin-smoke sessions loaded
   the skill and ran `node "<plugin>\skills\doktimoi\scripts\doktimoi.mjs" search ...` instead of
   `doktimoi search ...` from `bin/`, so the smoke check "used the bare doktimoi command" fails.
   Check what the session-start context and SKILL.md tell the agent to run on Windows.
