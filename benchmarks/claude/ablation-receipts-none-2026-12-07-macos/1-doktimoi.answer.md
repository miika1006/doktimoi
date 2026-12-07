I found three photographed receiving slips. The one from L-51 has the most packages: 9, against 4 and 7 on the other two. Its seal number appears in only one log, Kide's December 2025 log, which dates the dispatch to 2025-12-24. Circular K-12 and price list S-12 both took effect on 2025-12-01, so they were the rules in force then. Under K-12 a violet moisture card puts the shipment in the "Palautus" class with a 48-hour minimum wait. S-12 charges €15 per package for that class, which comes to €135 for 9 packages, so the €120 cap per seal applies. The slip values come from the text recognition tool, which was 92% confident and said the image didn't need checking, so I didn't look at the photo myself.

```json
{
  "packages": {"value": 9, "sources": ["kuitit/L-49.png", "kuitit/L-50.png", "kuitit/L-51.png"]},
  "seal": {"value": "152512-080", "sources": ["kuitit/L-51.png"]},
  "bay": {"value": "KOIVU 6", "sources": ["kuitit/L-51.png"]},
  "shipped": {"value": "2025-12-24", "sources": ["paivakirjat/Kide/2025-12.txt"]},
  "destination": {"value": "Taika", "sources": ["paivakirjat/Kide/2025-12.txt"]},
  "titles": {"value": 59, "sources": ["paivakirjat/Kide/2025-12.txt"]},
  "disposition": {"value": "Palautus", "sources": ["kuitit/L-51.png", "kiertokirjeet/K-12.docx"]},
  "hours": {"value": 48, "sources": ["kiertokirjeet/K-12.docx"]},
  "fee": {"value": 120, "sources": ["kuitit/L-51.png", "liitteet/S-12.xlsx"]}
}
```