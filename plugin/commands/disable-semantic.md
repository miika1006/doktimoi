---
description: Remove embeddings; keyword search keeps working
argument-hint: "[folder]"
disable-model-invocation: true
---

Run this command and confirm that keyword search still works without a rebuild. The folder is `$ARGUMENTS`; when that is empty, use the indexed folder named in the session context, else the current directory. Quote its absolute path. Run it as one literal command, without variables, `cd` or chaining.

```sh
doktimoi disable-semantic "<folder>"
```

In PowerShell, or if `doktimoi` is not found, run `node "${CLAUDE_PLUGIN_ROOT}/skills/doktimoi/scripts/doktimoi.mjs" disable-semantic "<folder>"` instead.
