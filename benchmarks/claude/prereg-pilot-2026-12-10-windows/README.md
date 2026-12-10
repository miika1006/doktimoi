# Pre-registered comparison: Windows pilot, 10 December 2026

Pilot (R8) of [the pre-registration](../../preregistration.md): it checks the adapters and the
procedure. **Its results do not count toward the claim** and are not results. One run per arm on
mixed-notes (all eight arms) and pdf-office (the five mixed-format arms), with Doktimoi 0.17.1,
Claude Code 2.1.340, `claude-opus-5-5`, medium effort, Windows 11, Node 26.13.0.

What the pilot changed, all before the main run (pre-registration, section 9):

- **rga**: Git Bash puts its own `pdftotext` (xpdf) first on PATH and rga's PDF adapter failed with
  it. poppler's `pdftotext`, `rg` and pandoc now sit beside `rga.exe`. The first pdf-office run
  failed its audit for this reason and was rerun; the folder holds the rerun.
- **QMD**: `qmd ls`, which QMD's own skill documents, is an allowed read command. The first
  mixed-notes run failed its audit on it and was rerun.
- **Recoll**: added as an eighth arm, through WSL. Its wrapper's subcommand was renamed and the
  audit now accepts reads of a tool output that Claude Code saved for the run, so both folders
  hold reruns.

Two runs here still fail the audit and were left as they are: bm25s on mixed-notes (the agent ran
`grep` on corpus files) and Recoll on pdf-office (a `grep` pattern with `$`, which the command
parser rejects in every arm).

Not done in this pilot: the blind hand judgement and the analysis script, which the main run uses.
