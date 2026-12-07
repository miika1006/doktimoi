I can't finish this yet. The handling rules are only in the Word and Excel files, and every command that could open them was refused with "requires approval". That included `python3 -I` with zipfile, `node`, `node -e`, `unzip`, `tar`, `textutil`, and copying a script into the working folder. Even `node -p "1+1"` needed approval; only `node --version` ran. The Read tool won't open .docx files, and the files are compressed, so searching them finds nothing.

**Found so far:**
- **Receiving slips:** `kuitit/L-49.png` shows 4 packages, `kuitit/L-50.png` shows 7, and `kuitit/L-51.png` shows 9. The largest is 9, with seal `152512-080`, unloading location `KOIVU 6`, and moisture card (the indicator) `VIOLETTI`.
- **Dispatch:** `paivakirjat/Kide/2025-12.txt` line 82 has seal 152512-080, sent 2025-12-24 from Kide to destination `Taika`, with 59 library items (Niteitä 59), box 716.

**Still missing:** the disposition, minimum waiting time and fee. These depend on which circular was in force on 2025-12-24 (`kiertokirjeet/K-03.docx`, `K-09.docx`, `K-12.docx`) and the attachment tables (`liitteet/S-04.xlsx`, `S-10.xlsx`, `S-12.xlsx`).

If you approve this command, I'll read those files and return the full JSON:

```
python3 -I -c "import zipfile,re,glob; [print(f,n,re.sub('<[^>]+>',' ',zipfile.ZipFile(f).read(n).decode())) for f in sorted(glob.glob('kiertokirjeet/*.docx')+glob.glob('liitteet/*.xlsx')) for n in zipfile.ZipFile(f).namelist() if n=='word/document.xml' or n=='xl/sharedStrings.xml' or n.startswith('xl/worksheets/sheet')]"
```

Run it from `docs/`. You could also paste the contents of those six files here instead.