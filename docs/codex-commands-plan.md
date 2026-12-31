# Plan: Doktimoi's commands in Codex's `$` list

Written 31 December 2026. Not started: the owner decided to leave it out of 0.22.0.

## The wish

Typing `$doktimoi` in Codex offers one entry, the search skill. Plugins with several skills offer one entry for each. The
commands a user starts by hand (`build`, `sync`, `status`) should be offered there too, as Claude Code offers
`/doktimoi:build`.

## How the two hosts differ

| | Claude Code | Codex |
| --- | --- | --- |
| What the list shows | `/`: files of `plugin/commands/` and skills | `$`: skills only. `plugin/commands/` is not read |
| Name | `/doktimoi:build` (plugin, then file or skill folder) | `$build` or `$doktimoi-build`, with the plugin's name after it |
| Where skills come from | `plugin/skills/` | `plugin/skills/` too: a root `plugin.json` has this folder fixed, so the hosts cannot be given different ones there |
| Keep a skill out of the model's context | `disable-model-invocation: true` in the frontmatter; the user can still start it | `policy.allow_implicit_invocation: false` in the skill's `agents/openai.yaml`; `$name` still works |
| Hide a skill from the user's list | `user-invocable: false` in the frontmatter | not needed |
| Folder and arguments | `$ARGUMENTS`, `argument-hint`, `${CLAUDE_PLUGIN_ROOT}` are filled in | none of these: the user's words follow the skill's name, and the script's path must be worked out from the skill's folder |
| Short command `doktimoi` | on the Bash tool's `PATH` | not available: `node "<skill>/scripts/doktimoi.mjs"` |
| Approval | the hook approves `status`, never `build` or `sync` | Codex asks by its own rules |

Sources: the skill pages of Claude Code's documentation, and `codex-rs` in the Codex repository (`skill-creator/references/openai_yaml.md`,
`agent_plugin_manifest.rs`, `core-plugins/src/loader.rs`), read on 31 December 2026. Read them again before starting: both change often.

**The main danger:** both hosts read the same `plugin/skills/`. A skill added for Codex alone also appears in Claude Code, next to the
command that does the same, and without the two settings above its description is paid for in every session of both hosts.

## Options

**A. One skill per command for both hosts, and no command file for them (preferred).** Move `commands/build.md` to
`skills/build/SKILL.md`, and `sync` and `status` likewise. In Claude Code the name stays `/doktimoi:build`, so nothing changes for its users.
In Codex the entry is `build (doktimoi)`. One text serves both, nothing is shown twice. It fails if Codex does not find `build` when the user
types `$doktimoi`: that is step 1.

**B. Extra skills named `doktimoi-build`, `doktimoi-sync` and `doktimoi-status`.** They come up for `$dok` for certain. In Claude Code they must be
hidden with both `user-invocable: false` and `disable-model-invocation: true`, or the `/` list shows `/doktimoi:build` and
`/doktimoi:doktimoi-build`. The documentation describes the two settings one by one, not together. Two texts say the same thing.

**C. A `.codex-plugin/plugin.json` with a `skills` folder of its own.** The only way to give Codex skills that Claude Code never sees. It replaces the
root manifest that Codex uses now, so hooks, trust and updates have to be tested again on every system. Only if A and B fail.

Not an option: a change of `skills/doktimoi/SKILL.md`. Its text is in every measured run.

## What each skill says

At most fifteen lines, the same content as the command files today:

1. The folder is the one the user named, otherwise the indexed folder of the session, otherwise the current folder.
2. The command to run: `node "<this skill's folder>/../doktimoi/scripts/doktimoi.mjs" build "<folder>"`. In Claude Code `${CLAUDE_PLUGIN_ROOT}` gives the
   path; a relative path works in both, if step 2 below confirms it.
3. `build` and `sync`: a long update goes on in the background. Pass on what the command prints, and do not wait or poll.
4. `build`: missing packages are installed only with the user's consent, and semantic search is not enabled.

Left out: `search` and `read`, which `$doktimoi` itself covers, and `embed`, `disable-semantic`, `stop` and `files`, which are rarely started by hand. Add one only when a user misses it.

## Steps

1. **Look at the list first, without writing the texts.** Install a trial plugin with an empty `skills/build/SKILL.md` in a temporary `CODEX_HOME`, type `$dok` and
   `$doktimoi`, and see whether `build (doktimoi)` comes up. Yes: option A. No: option B.
2. **Claude Code with the same trial plugin.** `/dok` must show each command once. With option B, check that the two settings together hide the skill from
   the list and from the model. Check that the old name `/doktimoi:build` still works, with a folder and without one.
3. **Write the skills**, with `agents/openai.yaml` in each. Update `tests/commands.test.mjs`: every command and skill is hidden from the model in
   both hosts, exists once, and names an existing CLI command.
4. **Tokens.** Compare the first request of a session before and after, in both hosts: the text sent to the model must be the same to the character.
   If it is, the recorded runs stay valid and none are repeated. If it is not, stop and find out why.
5. **Hooks.** The `PreToolUse` approval must not widen: `status` run from the new skill is approved in Claude Code, `build` and `sync` are not.
6. **Real sessions** on Windows and Linux in both hosts: each entry once from the list, with a folder name that has a space in it.
   `plugin-smoke.mjs` covers `/doktimoi:status` in Claude Code. The Codex sessions are the owner's.
7. **Documents:** the command table and the Codex section of the README, `AGENTS.md` (it says that slash commands are Claude Code's alone) and the changelog.

## Done when

- `$doktimoi` in Codex offers search, `build`, `sync` and `status`.
- `/doktimoi` in Claude Code shows the same list as before, nothing twice.
- An ordinary session's first request is unchanged in both hosts.
- All tests pass on the three systems, and the session of step 6 works in both hosts.

## Risks

- A short name such as `build` can clash with a skill of another plugin or of the user. Both hosts show the plugin's name beside it; if the
  user's own `$build` hides ours, use option B.
- Codex hashes every installed file before each hook. Three small folders are no problem, but nothing larger belongs there.
- After the update Codex may ask the user to review the hooks again.
