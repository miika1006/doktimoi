# Security policy

## Supported versions

Only the latest release on `main` receives fixes. Update the plugin
(`claude plugin update doktimoi@doktimoi`) before reporting.

## Reporting a vulnerability

Report privately through GitHub:
[Security → Report a vulnerability](https://github.com/miika1006/doktimoi/security/advisories/new).
Do not open a public issue for a security problem.

Include the Doktimoi version, OS, assistant (Claude Code or Codex) and the smallest
command or document that reproduces it. Expect a first answer within a week.

## What counts

Doktimoi's hooks auto-approve some shell commands, so these matter most:

- a command the `PreToolUse` hook approves that is not a single read-only doktimoi
  `help`/`search`/`batch`/`read`/`unread`/`files`/`status` call, that reads a draft outside
  the working folder, the indexed folder and the system's folder for temporary files, or that a shell could expand, chain or redirect;
- a document in an indexed folder that makes Doktimoi write, execute or send data
  outside its index and cache;
- an embedding model or semantic dependency downloaded without the user's consent.

Indexes and the background search server stay on the local machine. A finding that
needs an attacker to already control that machine or the user's shell is out of scope.
