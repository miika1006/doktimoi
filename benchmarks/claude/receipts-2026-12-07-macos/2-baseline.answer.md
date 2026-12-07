I couldn't finish this. The disposition, waiting time and fee depend on rules that only exist in the Word circulars (`kiertokirjeet/K-03.docx`, `K-09.docx`, `K-12.docx`) and the Excel attachments (`liitteet/S-04.xlsx`, `S-10.xlsx`, `S-12.xlsx`). Every way I tried to open them was stopped for approval: `unzip`, `python3 -I`, `node -e`, `node -p` and writing a helper script. Only `node --version` ran, and the Read tool won't open binary Office files. None of the text logs mention moisture cards or fees, so I can't fill those three keys from other records.

The other keys are confirmed from the receipts and the dispatch log:

```json
{
  "packages": {"value": 9, "sources": ["kuitit/L-49.png", "kuitit/L-50.png", "kuitit/L-51.png"]},
  "seal": {"value": "152512-080", "sources": ["kuitit/L-51.png"]},
  "bay": {"value": "KOIVU 6", "sources": ["kuitit/L-51.png"]},
  "shipped": {"value": "2025-12-24", "sources": ["paivakirjat/Kide/2025-12.txt"]},
  "destination": {"value": "Taika", "sources": ["paivakirjat/Kide/2025-12.txt"]},
  "titles": {"value": 59, "sources": ["paivakirjat/Kide/2025-12.txt"]},
  "disposition": {"value": null, "sources": []},
  "hours": {"value": null, "sources": []},
  "fee": {"value": null, "sources": []}
}
```

- **Largest count:** the three receipts show 4, 7 and 9 packages, so L-51 is the largest. All three show a VIOLETTI moisture card.
- **Dispatch:** seal 152512-080 matches exactly one line in the logs, entry 080 in the Kide December 2025 log.

To finish, approve one command that extracts the text from those six files. The single Node command I tried is the easiest to approve. I'll then apply whichever rules were in force on 2025-12-24 to the VIOLETTI indicator and the 9 packages, including any fee cap.