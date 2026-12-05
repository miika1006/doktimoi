---
description: Print indexed source text by reference (file.md:20-65, report.pdf:p3)
argument-hint: "<reference> [reference ...]"
disable-model-invocation: true
---

Run this command with the references below, copied unchanged, and show the output. Use the indexed folder named in the session context, else the current directory. Run it as one literal command, without variables, `cd` or chaining.

```sh
node "${CLAUDE_PLUGIN_ROOT}/skills/doktimoi/scripts/doktimoi.mjs" read "<folder>" <references>
```

References: $ARGUMENTS
