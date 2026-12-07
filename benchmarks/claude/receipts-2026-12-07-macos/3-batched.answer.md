I couldn't finish this. The last three values (disposition, hours and fee) depend on the circulars in `kiertokirjeet/*.docx` and the attachments in `liitteet/*.xlsx`. Those files are compressed, and every command that could unpack them was held for approval: `python3`, `node`, `unzip` and `tar`. The plain-text logs contain no handling rules, so I've left those three values as `null` rather than guess. If you approve one of those commands, for example `python3 -I` on an extraction script in the scratchpad, I can fill them in.

The six values I could check come from the three receipt photos and the Kide December log:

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

The receipts show 4, 7 and 9 packages, so the largest is L-51 with 9. All three receipts carry the same moisture card colour, VIOLETTI. Line 82 of the Kide December log matches L-51's seal and is the only entry with that number.