---
description: Create or update the doktimoi index for a folder
argument-hint: "[folder]"
disable-model-invocation: true
---

Index this folder with doktimoi. The folder is `$ARGUMENTS`; when that is empty, use the current directory. Never build inside another indexed folder.

Follow [the setup guide](${CLAUDE_PLUGIN_ROOT}/skills/doktimoi/references/index.md): install missing npm dependencies and check OCR as it describes, then run

```sh
doktimoi build "<folder>"
```

In PowerShell, or if `doktimoi` is not found, run `node "${CLAUDE_PLUGIN_ROOT}/skills/doktimoi/scripts/doktimoi.mjs" build "<folder>"` instead.

Report the source counts and extraction warnings. When the command says that the index is being built in the background, tell the user that and how far it is, and end there: do not wait or poll. Do not enable semantic search; offer `/doktimoi:embed` only if the guide's advice suggests it.
