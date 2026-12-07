I couldn't finish this: the last three keys (disposition, hours, fee) are still unknown. The rules for them are in the circulars (`kiertokirjeet/*.docx`) and attachments (`liitteet/*.xlsx`). Reading those means unzipping the XML with a shell command, and every shell command, including plain `python3`, `node` and `unzip`, is now coming back as needing approval. The file reader won't open binary Office files. The other six values come from the slip images and the plain-text logs, and I checked them directly:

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

- **Slips:** the three slips show 4, 7 and 9 packages, all with a VIOLETTI humidity card. L-51 is the largest.
- **Dispatch:** seal 152512-080 matches line 080 in Kide's log for December 2025 (sender Kide, morning shift, box 716). The seal appears only there.

If you approve the shell commands for reading the `.docx` and `.xlsx` files, I'll find the rule in force on 2025-12-24 for a VIOLETTI card. I'll then fill in the disposition, the minimum waiting time and the capped fee.