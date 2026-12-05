---
description: Show index coverage, semantic search and background server state
argument-hint: "[folder]"
disable-model-invocation: true
---

Run this command and summarize the state in a few lines, including any problem it reports and the fix. The folder is `$ARGUMENTS`; when that is empty, use the indexed folder named in the session context, else the current directory. Quote its absolute path. Run it as one literal command, without variables, `cd` or chaining.

```sh
doktimoi status "<folder>"
```

In PowerShell, or if `doktimoi` is not found, run `node "${CLAUDE_PLUGIN_ROOT}/skills/doktimoi/scripts/doktimoi.mjs" status "<folder>"` instead.
