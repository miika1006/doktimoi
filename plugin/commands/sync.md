---
description: Index changed sources now instead of waiting for the next search
argument-hint: "[folder]"
disable-model-invocation: true
---

Run this command and report what changed. When it says that the update goes on in the background, tell the user that and how far it is, and end there: do not wait or poll. The folder is `$ARGUMENTS`; when that is empty, use the indexed folder named in the session context, else the current directory. Quote its absolute path. Run it as one literal command, without variables, `cd` or chaining.

```sh
doktimoi sync "<folder>"
```

In PowerShell, or if `doktimoi` is not found, run `node "${CLAUDE_PLUGIN_ROOT}/skills/doktimoi/scripts/doktimoi.mjs" sync "<folder>"` instead.
