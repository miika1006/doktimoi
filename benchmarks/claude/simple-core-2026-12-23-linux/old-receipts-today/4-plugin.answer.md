I compared the three receiving slips and picked the largest. The slip OCR matched the image when I viewed it. Seal 152512-080 has exactly one dispatch entry: the Kide December log, line 82. The December 2025 circular (K-12) and price annex (S-12) both took effect on 2025-12-01, so they apply to the 2025-12-24 shipment. The fee calculation is my own: 9 × €15 = €135, which the annex caps at €120 per seal.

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