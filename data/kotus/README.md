# Kotus word list

`nykysuomensanalista2024.txt` is the Nykysuomen sanalista (Contemporary Finnish word list) of the
Institute for the Languages of Finland, licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Doktimoi does not read it at run time;
`si-nouns.mjs` reads it to review the Finnish -si noun list in `plugin/skills/doktimoi/scripts/stem.mjs`.

Source: Nykysuomen sanalista. Kotimaisten kielten keskus. Päivitetty 30.4.2024.
Saatavissa https://kaino.kotus.fi/lataa/nykysuomensanalista2024.txt

```sh
node data/kotus/si-nouns.mjs --check
```
