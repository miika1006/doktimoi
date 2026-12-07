I couldn't finish this. Every way of reading the circulars (`kiertokirjeet/*.docx`) and the appendices (`liitteet/*.xlsx`) was held for your approval: python, node scripts, tar, unzip and textutil. The rules for disposition, waiting hours and fee are only in those Office files; the diaries never mention them. So those three values are null below. If you approve one extraction command, for example running the Node extractor I saved at `/private/tmp/claude-501/-private-var-folders-3t-t35161bs2slggt46tnrk0b4c0000gn-T-doktimoi-bench-1-batched-gYjWoK/bb44c6f4-965f-48d8-a21b-f604ec50273e/scratchpad/unz.js`, I can find the rules in force on 2025-12-24 and fill them in.

The three receiving slips all show a VIOLETTI humidity card, and L-51 has the most packages (9). Its seal matches exactly one diary entry, which gives the dispatch values.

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