---
description: Turn on local semantic search (installs its package, downloads an embedding model)
argument-hint: "[folder]"
disable-model-invocation: true
---

The user asked to turn on semantic search, which is consent to install its optional package (several hundred MB) and to download the local embedding model (a few hundred MB). The folder is `$ARGUMENTS`; when that is empty, use the indexed folder named in the session context, else the current directory. Quote its absolute path. Run

```sh
doktimoi embed "<folder>"
```

In PowerShell, or if `doktimoi` is not found, run `node "${CLAUDE_PLUGIN_ROOT}/skills/doktimoi/scripts/doktimoi.mjs" embed "<folder>"` instead.

If it reports that the optional package is not installed, run the install command it names (`node "${CLAUDE_PLUGIN_ROOT}/skills/doktimoi/scripts/doktimoi.mjs" install semantic`), then the same embed command again.

A large folder can take over 30 minutes; if it is interrupted, run the same command again. Afterwards explain that `--mode auto` adds semantic matches when keyword hits lack a full match, and that from the next session on the assistant checks a plan with `unread`, which uses them on its own.
