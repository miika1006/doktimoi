---
description: Index changed sources now instead of waiting for the next search
argument-hint: "[folder]"
disable-model-invocation: true
---

Run this command and report what changed. The folder is `$ARGUMENTS`; when that is empty, use the indexed folder named in the session context, else the current directory. Quote its absolute path. Run it as one literal command, without variables, `cd` or chaining.

```sh
doktimoi sync "<folder>"
```

In PowerShell, or if `doktimoi` is not found, run `node "${CLAUDE_PLUGIN_ROOT}/skills/doktimoi/scripts/doktimoi.mjs" sync "<folder>"` instead.
