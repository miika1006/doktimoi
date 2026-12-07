I found the largest transfer in receiving slip `kuitit/L-51.png`: seal 152512-080, with 9 packages. I traced it to the Kide dispatch log entry for 2025-12-24. That date falls under circular K-12 and price list S-12, both in force from 2025-12-01. The slip shows a violet humidity card, which K-12 classes as "Palautus". The charge would be 9 × €15 = €135, but S-12 caps it at €120 per seal.

I couldn't open the slip photos myself because file permissions blocked them. The slip values come from the search index's text recognition, which reported 92% confidence.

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
  "fee": {"value": 120, "sources": ["liitteet/S-12.xlsx", "kuitit/L-51.png", "kiertokirjeet/K-12.docx"]}
}
```