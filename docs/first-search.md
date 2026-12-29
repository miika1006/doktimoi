# Should each host start a search differently?

**Keep the shared skill.** The experiment changed the opening instruction for
Codex while leaving Claude Code on the existing path. The new wording helped
the agent read the skill and start searching in the same round. It did not
consistently reduce total provider tokens or preserve every answer detail.

## What changed

The trial selected one message in the startup hook before the model saw it.
It used the Codex message when `PLUGIN_ROOT` was set and `CLAUDECODE` was
not `1`. Claude Code and unknown hosts kept the existing message. Both hosts
still read the same `SKILL.md`. These variables guide wording only. They are
unsuitable for authorization.

The message gave the skill path, requested a simultaneous first batch and
asked for plain tool output. The search engine and its limits stayed fixed.
Separate host checks verified delivery. The paired benchmark supplied the
generated message in the task prompt, so it measured the wording under that
delivery method.

## What decided it

On the bilingual text task, direct searches often returned a few relevant
lines cheaply. On mixed Office files, conversion and search could save rounds.
Preparing ordinary document readers reduced the apparent saving. Across both
tasks the trial used more tokens in total than the existing startup message.
Shortening later searches also lost previously visible evidence on replay.

One failure survived the numeric check. A price row was present and the
currency in its column heading was missing. Check units, conditions and
citations against the text actually displayed. Time the whole task, count
cached input once, and keep setup and interviews separate. Compare each
model to its own file control under the same settings. A change of model
needs a fresh control.

## Shared instructions

Both hosts follow the [same skill](../plugin/skills/doktimoi/SKILL.md).
For named subjects, read the first batch of questions and cited excerpts
together. Repeated numbers alone do not require a file listing. Use `files`
first for table operations that need field names. Follow up on missing
conditions and on other pages that could change a date, limit or price.
A spelling check covers only the forms it names in the indexed scope.
