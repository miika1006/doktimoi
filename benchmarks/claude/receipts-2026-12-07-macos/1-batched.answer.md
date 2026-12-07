I can't finish this yet. The rules that decide the disposition, minimum waiting time and fee are only in the Word circulars (`kiertokirjeet/K-03`, `K-09`, `K-12.docx`) and the Excel attachments (`liitteet/S-04`, `S-10`, `S-12.xlsx`). Both formats are compressed, and every command that can open them is waiting for your approval: `node`, `python3`, `unzip`, `tar`, `textutil`, `xxd`, `zipinfo`, `mdls` and `cp`. The Read and Grep tools can't open them either. None of the diaries mention those rules, so I won't guess the last three values.

What I've found so far:

- **Receipts:** `kuitit/L-49.png` has 4 packages, `L-50.png` has 7 and `L-51.png` has 9, so L-51 is the largest. Its seal is **152512-080**, the unloading location is **KOIVU 6**, and the moisture card (Kosteuskortti) reads **VIOLETTI**.
- **Dispatch:** that seal appears once, in `paivakirjat/Kide/2025-12.txt` line 82. It shipped on **2025-12-24** to **Taika** with **59** items (Niteitä 59).
- **Still open:** the handling class for a violet card, the minimum waiting hours and the fee after any cap. These come from whichever circular and attachment were in force on 2025-12-24, probably K-12 and S-12, but I need to read them to check.

If you approve one extraction command, such as `python3 -I` with the `zipfile` module or `unzip -p`, I'll read the six Office files and send the full JSON with every value cited.