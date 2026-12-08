# Doktimoi: suunnitelma tokenien vähentämiseksi tarkkuudesta tinkimättä

Tila: suunnitelma, ei koodimuutoksia. Haara `claude/nifty-knuth-l0fz2b`, ei julkaisua.
Pohja: Doktimoi 0.15.7, tallennetut Claude Code -ajot (`benchmarks/claude/`) ja paikalliset
mittaukset 5.12.2026. Tokenimäärät ovat o200k-arvioita, ellei toisin mainita; Clauden oma
tokenisaattori antaa hieman eri luvut, joten tarkat luvut mitataan `count_tokens`-rajapinnalla
tai ajojen `usage`-kentistä.

## Tiivistelmä

1. **Tokenit kuluvat kierroksiin, eivät hakutuloksiin.** Jokainen mallikierros lähettää koko
   kontekstin uudelleen. Kubernetes-katselmoinnissa (6,0 kierrosta, 342 817 tokenia) pelkkä
   kiinteä pohja (noin 37 000 tokenia kierroksella) on noin 65 % kaikista tokeneista, mutta
   hakutulokset (17 000–19 600 tokenia) uudelleenlähetyksineen vain arviolta 15–20 %. Yksi
   kierros vähemmän säästää noin 54 000 tokenia (16 %). Jos ensimmäisen haun tulos on 1 000
   tokenia lyhyempi, säästö on noin 4 000 tokenia (1,2 %).
2. **Hinnan tekevät uudet tokenit ja mallin tuotos.** Samassa ajossa välimuistiin kirjoitus
   oli noin 57 % ja tuotos noin 31 % hinnasta. Välimuistista luku oli vain noin 10 %.
3. Suunnitelman ydin on siksi tämä: (a) karsitaan kierroksia: ensimmäinen kierros hakee heti,
   ensimmäinen evidenssi kattaa myös varaukset, ja luotettava "ei löydy" -signaali lopettaa
   turhan etsinnän. (b) Kevennetään joka kierroksella kulkevaa ohjetekstiä. (c) Evidenssiä
   tiivistetään vasta näiden jälkeen, eikä koskaan uuden kierroksen uhalla: kierros maksaa
   tokeneina saman verran kuin noin 13 000 tokenia evidenssiä.
4. Mitatut ongelmat ovat yleisiä, eivät esimerkkiaineistoon sidottuja: indeksin noin 8 000
   tekstikopiota näkyvät Globille ja grepille, aineistosta puuttuvaa tietoa etsitään
   pitkään (held-out-ajossa 9 kutsua 17:stä), monikysymyshakuun on kolme eri syntaksia, ja
   `files` listaa kentiksi front matteria ja tekstinpätkiä.
5. Radikaaleista vaihtoehdoista (luku 6) suositus on korvata QMD omalla ohuella
   indeksikerroksella Noden sisäänrakennetun SQLiten päällä. Asennus pienenee 1,1 Gt:stä
   noin 0,18 Gt:hen, eikä leksikaalinen haku enää tarvitse natiivimoduuleja.
   Ohjelmointikieltä ei kannata vaihtaa, eikä hakukonetta kannata generoida koodina
   kansiokohtaisesti. Kansiokohtainen sopeutus tehdään datana (kansioprofiili), ei koodina.

## 1. Tavoite ja mittarit

Tavoite on, että tehtävä vie vähemmän tokeneita kuin Doktimoi 0.15.7 ja on vähintään yhtä
tarkka kuin sama agentti ilman Doktimoita ja kuin tallennetut Doktimoi-tulokset (AGENTS.md:
tarkkuus ensin).

Mittarit ovat samat kuin nykyisissä benchmarkeissa. Jokainen tulos raportoidaan
molemmille haaroille, Doktimoille ja tavallisten tiedostotyökalujen kontrollille:

- kokonaistokenit (syöte välimuistiluvut ja -kirjoitukset mukaan lukien sekä tuotos), hinta,
  mallikierrokset, työkaluvirheet ja aika
- tarkkuus: tarkka vastausavain, kun tehtävällä on sellainen, muuten ehtoseula ja viitteiden
  tarkistus. Lisäksi kerrotaan, mitä jäi tarkistamatta.
- uutena negatiiviset kysymykset (tieto puuttuu aineistosta): vastaako agentti oikein
  "ei dokumentoitu" ja kuinka monella kierroksella

Tilauskäyttäjän käyttörajat painottavat malleja eri tavoin, joten hinta on tokenien rinnalla
yhtä tärkeä mittari.

## 2. Mihin tokenit nyt menevät (mitattu)

### 2.1 Tokenien rakenne

Kun tehtävässä on R kierrosta, kiinteä pohja on B (järjestelmäkehote, työkalut, CLAUDE.md,
skill-lista) ja kierroksella k kontekstiin lisätään e_k tokenia (työkalutulokset ja mallin
teksti), kokonaismäärä on suunnilleen

```
T ≈ R·B + Σ_k (R − k)·e_k + tuotos
```

| Tehtävä (Doktimoi 0.15.7) | Kierroksia | Tokeneita | R·B | R·B:n osuus |
| --- | ---: | ---: | ---: | ---: |
| Kubernetes-katselmointi, eräohjeella | 6,0 | 342 817 | ~222 000 (B ≈ 37 000) | ~65 % |
| Kuittikysymys, eräohjeella | 4,0 | 180 513 | ~148 000 | ~82 % |
| Kuittikysymys, arkiasetukset | 3,3 | 233 334 | ~205 000 (B ≈ 62 000) | ~88 % |

### 2.2 Hinnan rakenne

Kubernetes-ajo 1 maksoi 0,55 $. Syötteitä oli 326 654 tokenia, joista välimuistiluvuja
283 636 ja -kirjoituksia 40 585, ja tuotosta 8 434 tokenia. Benchmarkien mallin
listahinnoilla (syöte 4 $ / Mt, tuotos 20 $ / Mt, välimuistiluku 0,05 × syöte ja
tunnin välimuistiin kirjoitus 2 × syöte) erät ovat seuraavat:

| Erä | Tokeneita | Hinta | Osuus |
| --- | ---: | ---: | ---: |
| Välimuistiin kirjoitus (uudet tokenit) | 40 585 | ~0,31 $ | ~57 % |
| Tuotos (ajattelu, työkalukutsut, vastaus) | 8 434 | ~0,17 $ | ~31 % |
| Välimuistista luku (uudelleenlähetys) | 283 636 | ~0,06 $ | ~10 % |
| Välimuistiton syöte | 2 433 | ~0,01 $ | ~2 % |

Tokenimäärää hallitsee kierrosten määrä. Hinnan taas tekevät uudet tokenit (hakutulokset
kirjoitetaan kerran välimuistiin 2 × hinnalla) ja mallin tuotos.

### 2.3 Rajahyödyt (Kubernetes-ajo, 6 kierrosta)

| Muutos | Tokenit | Hinta |
| --- | ---: | ---: |
| Yksi kierros vähemmän | ~−54 000 (−16 %) | ~−0,04 $ (−7 %) |
| 1 000 tokenia vähemmän evidenssiä kierroksella 2 | ~−4 000 (−1,2 %) | ~−0,009 $ (−1,6 %) |
| 1 000 tokenia lyhyempi SKILL.md | ~−5 000 (−1,5 %) | ~−0,009 $ (−1,6 %) |

Tokeneina yksi kierros vastaa noin 13 000 evidenssitokenia ja hinnassa noin 4 500:aa.
Arkiasetuksissa (B ≈ 62 000) kierros on vielä arvokkaampi. Evidenssiä ei siis kannata
karsia, jos karsinta voi aiheuttaa lisäkierroksen.

### 2.4 Skillin omat kiinteät kulut

- SKILL.md: 1 728 tokenia (alkuosa frontmatter mukaan lukien 256, "Retrieve evidence in few
  calls" 1 069 ja "Reading and correctness" 403). Teksti pysyy kontekstissa koko istunnon
  latauksen jälkeen, joten se kulkee jokaisella kierroksella, eli 6 kierroksen tehtävässä
  noin 10 000 tokenia.
- Kuvaus (description, 560 merkkiä eli 119 tokenia) on skill-listassa jokaisella kierroksella
  jokaisessa istunnossa, jossa plugin on asennettu, myös istunnoissa ilman indeksiä.
- Istunnon alun konteksti on noin 150 tokenia ja kehotekohtainen muistutus noin 30 tokenia.
  Työkalumuistutus on noin 120 tokenia aina, kun Grep tai Read osuu indeksoituun kansioon.
- `references/retrieve.md` (1 515 tokenia) ja `references/index.md` (3 413 tokenia) luetaan
  vain tarvittaessa.

### 2.5 Havaitut hukat tallennetuissa ajoissa

1. **Erillinen skillin latauskierros.** Benchmarkin Doktimoi-haarassa kierros 1 on kaikissa
   kolmessa Kubernetes-ajossa pelkkä SKILL.md:n luku. Arkiasetuksissa skillin lataus ja
   `files` tehtiin rinnakkain samalla kierroksella, joten yhdistäminen onnistuu.
2. **Varmistushaut puuttuville varauksille.** Kierrokset 3–5 ovat enimmäkseen hakuja, joilla
   agentti etsii tiettyä varauslausetta, jonka se odottaa löytyvän (esim. "some of the Pod
   containers do not have the relevant resource request" tai "StorageClass objects cannot be
   updated once created"). Ensimmäinen evidenssi palautti kahden parhaan palan koko tekstin,
   josta vain 40–85 % päätyi viitteisiin, mutta näytti muiden lähteiden avainlauseita
   liian vähän.
3. **Puuttuvan tiedon etsintä.** Held-out-ajossa 2 kutsut 9–17 (9 kutsua 17:stä) etsivät Pod
   Security Admissionin yksityiskohtia, joiden sivua ei ole kiinnitetyssä aineistossa.
   `--mode exact` palautti "No matching evidence.", mutta SKILL.md sanoo "A missing hit cannot
   establish absence", joten etsintä jatkui tarkoilla hauilla, `--brief`-haulla, luvuilla ja
   kansiolistauksella.
4. **Indeksin sisus näkyy tiedostotyökaluille.** `.doktimoi/chunks/` sisältää jokaisesta
   palasta oman `.md`-tiedoston: Kubernetes-kopiossa kansiossa oli 8 477 `.md`-tiedostoa, joista
   lähteitä vain 409. `grep -rl PodDisruptionBudget` löysi 93 tiedostoa, joista lähteitä 15, ja
   252 riviä, joista lähteissä 99. Kopion 100 uusinta `.md`-tiedostoa olivat kaikki
   indeksin paloja. Yhdessä kuittiajossa indeksin sisuksen Glob-listaus vei noin 8 400 tokenia.
5. **Kolme monikysymyssyntaksia.** SKILL.md opettaa legacy-JSON-taulukon ja v1-JSONin,
   työkalumuistutus `--query … --next`. JSON komentoriviargumenttina on hauras, koska lainaus
   toimii eri tavoin bashissa, PowerShellissä ja cmd:ssä.
6. **`files`-kenttälistan kohina.** `files concepts/security` listasi kentiksi
   "title, weight, content_type, description, reviewers, To achieve this, you can, …,
   {{< glossary_tooltip t". Front matterin avaimet ja tekstinpätkät eivät ole tietuekenttiä.

### 2.6 Prototyyppimittaukset (paikallinen indeksi, kiinnitetty Kubernetes-aineisto)

- **Kysymykseen kohdistettu valinta.** Mittasin 20 validointikyselyä (`validation-queries.json`):
  näkyykö odotettu lause tulosteessa ja paljonko tuloste maksaa.

  | Polku | Tokeneita yhteensä | Odotettu lause näkyvissä |
  | --- | ---: | ---: |
  | `search` oletuksilla (koko pala) | 15 923 | 17/20 |
  | sama v1-kysymyksenä (kappalevalinta ja varausten säilytys) | 14 113 (−11 %) | 20/20 |
  | `search --limit 6 --budget 1600` | 17 485 | 19/20 |

  v1:n valinta on siis jo nyt sekä halvempi että kattavampi. Varaus: kyselyt ovat
  esimerkkiaineistosta, joten tulos on vahvistettava held-out-aineistoilla (luku 5).
- **Renderöinnin siivous.** Korvasin kyselyn sanoja sisältämättömät koodilohkot rivialueen
  sisältävällä tynkärivillä ja poistin linkkien kohteet sekä HTML-kommentit kolmesta
  toistetusta ajosta. Tuloste lyheni vain 4,3 %, 6,9 % ja 5,0 % (663–1 228 tokenia), ja säästö
  tuli lähes kokonaan linkkien kohteista. Koodilohkot sisälsivät melkein aina kyselyn sanoja
  (esim. `maxSurge` YAMLissa), joten niitä ei voinut poistaa. Kokonaistokeneista tämä on noin 1 %.
  Koodia, linkkejä ja makroja on tulosteessa noin 23 %, mutta suurin osa koodista sisälsi
  kyselyn sanoja eikä siis ollut tarpeetonta.
- **Noden sisäänrakennettu SQLite.** Node 22.23.5:n `node:sqlite` (SQLite 3.54.1) tukee FTS5:tä
  `porter unicode61` -tokenisaattorilla, painotettua `bm25()`-funktiota, `fts5vocab`-taulua
  (dokumenttifrekvenssit) ja `trigram`-tokenisaattoria. Node 22:ssa moduuli tulostaa
  ExperimentalWarning-varoituksen.
- **Riippuvuudet.** `node_modules` vie 1,1 Gt, josta `@node-llama-cpp` 735 Mt (vain valinnaiseen
  semanttiseen hakuun). QMD tuo lisäksi better-sqlite3:n (natiivi), sqlite-vecin, neljä
  tree-sitter-kielioppia, MCP-palvelimen ja zodin, eikä Doktimoi käytä niistä useimpia.

## 3. Tutkimustausta

- **Claude Coden mekaniikka** ([tools reference](https://code.claude.com/docs/en/tools-reference),
  [skills](https://code.claude.com/docs/en/skills), [env vars](https://code.claude.com/docs/en/env-vars)):
  - Kutsuttu skill tulee keskusteluun yhtenä viestinä ja pysyy siinä. Tiivistyksen jälkeen siitä
    liitetään takaisin enintään 5 000 ensimmäistä tokenia (kaikille skilleille yhteensä 25 000).
  - Skill-listan kuvaukset ovat mukana joka kierroksella, ja kuvauksen pituus on rajattu
    1 536 merkkiin.
  - Bashin tuloste tulee mukaan sellaisenaan noin 30 000 merkkiin asti. Sitä pidemmästä
    tulosteesta agentti saa tiedostopolun ja enintään 2 000 merkin esikatselun.
    Doktimoin 20 kt:n katto pysyy rajan alla.
  - Read palauttaa oletuksena enintään 25 000 tokenia kerralla.
  - Glob ei noudata `.gitignore`a. Se järjestää tulokset muokkausajan mukaan ja palauttaa
    enintään 100 tiedostoa. macOS:ssä, Linuxissa ja WSL:ssä Glob ja Grep puuttuvat
    oletustyökaluista, ja agentti hakee Bashin `find`- ja `grep`-komennoilla (bfs ja ugrep).
    Grep-työkalu (ripgrep) noudattaa `.gitignore`a.

  Indeksin sisusta ei siis voi piilottaa ignore-tiedostoilla Globilta, findiltä eikä grepiltä.
  Kopiot on poistettava levyltä.
- **Hinnoittelu ja välimuisti:** välimuistiin kirjoitus maksaa 1,25 × syötteen hinnan
  5 minuutin ja 2 × tunnin säilytyksellä. Luku maksaa benchmarkien mallilla 0,05 × syötteen hinnan,
  ja tuotos maksaa 5 × syötteen hinnan.
- **Työkalusuunnittelu** ([Writing effective tools for agents](https://www.anthropic.com/engineering/writing-tools-for-agents)):
  palauta korkean signaalin tietoa, käytä järkeviä oletusrajoja ja ohjaa katkaistusta tuloksesta
  kapeampiin hakuihin, kirjoita toimintaohjeen antavat virheilmoitukset, arvioi held-out-
  tehtävillä ja seuraa tarkkuutta, kierroksia, tokeneita ja virheitä.
- **Kontekstin laatu:** pitkä ja häiriöinen konteksti heikentää tarkkuutta
  ([Context Rot, Chroma 2025](https://research.trychroma.com/context-rot);
  [Lost in the Middle, Liu ym. 2024](https://arxiv.org/abs/2307.03172);
  [Effective context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)).
  Siksi evidenssiä kannattaa antaa vähemmän mutta osuvammin ja paras ensin.
- **Rinnakkaisuus vähentää kierroksia:** tallennetuissa kontrolleissa pelkkä eräohje laski
  kierrokset 23,3:sta 14,7:ään.
- **Haku:**
  - BM25 on vahva perustaso ([BEIR, Thakur ym. 2021](https://arxiv.org/abs/2104.08663)).
  - Suomessa taivutuksen normalisointi on välttämätöntä, ja stemmaus toimii suunnilleen yhtä
    hyvin kuin lemmatisointi ([Kettunen ym. 2005](https://trepo.tuni.fi/bitstream/10024/65988/1/to_stem_or_lemmatize_2005.pdf);
    [Airio 2006](https://link.springer.com/content/pdf/10.1007/s10791-006-0884-2.pdf)).
    Myös merkki-n-grammit toimivat (McNamee ja Mayfield).
  - Kontekstin lisääminen paloihin vähensi hakuvirheitä 35–49 %
    ([Contextual Retrieval, Anthropic 2024](https://www.anthropic.com/news/contextual-retrieval)).
    Doktimoi lisää jo otsikkopolun palan alkuun, mikä on tämän halpa muoto.

## 4. Muutokset tärkeysjärjestyksessä

Jokainen kohta parantaa nykyistä toimintaa tai tulostetta, eikä mikään tuo uutta komentoa tai
käyttötapaa. Jokaisella kohdalla on hyväksymisehto, ja yhtäkään ei viedä läpi, jos tarkkuus
laskee.

### T1. Indeksin tekstikopiot pois levyltä

- **Ongelma:** luku 2.5, kohta 4. Kopiot vievät tokeneita aina, kun agentti turvautuu Globiin,
  findiin tai grepiin. Ne voivat myös peittää lähteet (Globin 100 tiedoston raja ja
  aikajärjestys) ja johtaa viittauksiin indeksin sisäisiin polkuihin.
- **Muutos:** palojen teksti on jo SQLitessä (`insertContent`), joten evidenssi luetaan sieltä
  ja `chunks/`-kansio poistetaan. Myös `records/` siirretään SQLiteen. Levylle jäävät
  `index.sqlite`, lukot, `server.json` ja `visuals/`, koska agentin on voitava avata kuvat.
  Muutoksen yhteydessä nostetaan `converterVersion`.
- **Yleispätevyys:** muutos ei riipu aineistosta eikä tiedostomuodosta ja toimii kaikilla
  isännillä: Windowsin Globilla, macOS:n ja Linuxin find/grepillä sekä Codexin komentorivillä.
- **Sivuhyödyt:** synkronointi kirjoittaa tuhansia tiedostoja vähemmän (Windowsin
  virustorjunta), päivitykset ovat yhden transaktion sisällä, ja virheluokka "Cached chunks are
  missing" poistuu.
- **Hyväksyminen:** `grep -r <termi> <kansio>` ja Glob `**/*.md` palauttavat vain lähteet.
  `node --test` menee läpi kolmella käyttöjärjestelmällä, ja validointi pysyy 20/20.

### T2. Ensimmäinen kierros hakee heti

- **Ongelma:** tekstikysymyksissä kierros 1 on pelkkä skillin lataus (luku 2.5, kohta 1).
- **Muutos:** istunnon alun ja aliagentin alun kontekstiin lisätään yksi esimerkkikomento ja
  hakusääntö yhdelle riville ("2–3 erottelevaa sanaa, joita dokumentit sisältävät, dokumenttien
  kielellä"). Lisäksi kontekstissa kehotetaan lataamaan skill ja ajamaan ensimmäinen haku
  samassa vuorossa. `files` jää ensimmäiseksi askeleeksi vain tietuekysymyksissä, kuten nyt.
- **Mittauksen edellytys:** nykyinen Doktimoi-haara käskee lukemaan SKILL.md:n Read-työkalulla
  ilman hookeja ja Skill-työkalua, joten se ei mittaa istunnon alun kontekstia. Lisätään
  plugin-haara: oikea plugin hookeineen ja Skill-työkaluineen, muuten samat rajaukset.
  `plugin-smoke.mjs` näyttää, että tämä onnistuu.
- **Odotettu vaikutus:** yksi kierros vähemmän: Kubernetes-tehtävässä noin −54 000 tokenia
  (−16 %), kuittitehtävässä noin −45 000 (−25 %).
- **Riski:** ilman SKILL.md:tä muotoillut ensimmäiset kyselyt voivat olla heikompia. Siksi
  mitataan jatkohakujen määrä.
- **Hyväksyminen:** kierroksia on vähemmän, tarkkuus ei laske, ja jatkohakuja ei ole enempää.

### T3. Kysymykseen kohdistettu valinta kaikille hakupoluille

- **Ongelma:** luku 2.5, kohta 2. Kahden parhaan palan koko tekstin näyttäminen vie budjetin
  palojen viittaamattomiin osiin, ja muiden lähteiden avainlauseet jäävät näkymättä.
- **Muutos:** `search` ja legacy-`batch` käyttävät samaa valintaa kuin v1 (`rankedParagraphs`,
  varausten säilytys ja otsikkokonteksti). Budjetti jaetaan useamman palan parhaille
  kappaleille, esimerkiksi 6–8 palalle eikä kahdelle. Lyhyt tai lähes kokonaan osuva pala
  näytetään kokonaan, ja pois jätetyistä osista näytetään rivialue `read`-kutsua varten.
  Koska ranking muuttuu, `converterVersion` nostetaan (AGENTS.md).
- **Näyttö:** luku 2.6: −11 % tokeneita ja 20/20 vs 17/20.
- **Riski:** osuvan kappaleen ulkopuolinen varaus, esimerkiksi seuraava huomautuslohko, voi
  jäädä pois. Siksi seuraava kappale otetaan mukaan, kun se alkaa varaussanalla tai on
  huomautus- tai varoituslohko. Varaussanalista (nyt englanti ja suomi) on yleistettävä:
  jos kieltä ei tunneta, vierekkäinen kappale otetaan mukaan budjetin salliessa.
- **Hyväksyminen:** offline-kattavuus ei laske millään korpuksella (luku 5), ja agenttiajoissa
  jatkohakuja ja `read`-kutsuja on vähemmän tarkkuuden pysyessä ennallaan.

### T4. Luotettavat puuttumissignaalit ja rajattu pysähtymissääntö

- **Ongelma:** luku 2.5, kohta 3.
- **Muutokset tulosteeseen:**
  - Jos `--mode exact` ei löydä mitään, tuloste kertoo, ettei yhdenkään lähteen rivi sisällä
    haettua tekstiä, ja että haku kävi läpi N lähdettä kirjaimellisesti, kirjainkoosta
    riippumatta. Tämä on yhtä vahva näyttö kuin grep.
  - Jos leksikaalinen haku ei osu tai osuu heikosti, tulosteessa näkyvät termikohtaiset
    dokumenttifrekvenssit, esimerkiksi "ei yhdessäkään lähteessä: X; harvinainen: Y
    (2 lähdettä)". Paras pala merkitään, jos siitä puuttuu kyselyn termejä ("lacks: Z").
    Frekvenssit saadaan halvalla `fts5vocab`- tai `MATCH`-laskennalla.
  - Puuttumisväite kertoo myös poiminnan kattavuuden, esimerkiksi "3 PDF:n poiminta on
    vajaa". Muuten skannattu PDF tai rivinvaihtojen katkaisemat lauseet antaisivat väärän
    "ei löydy" -tuloksen.
- **Muutos SKILL.md:hen:** ehdoton "A missing hit cannot establish absence" korvataan
  rajatulla säännöllä. Jos kirjaimellinen tarkka haku ei löydä mitään tai kaksi eri tavoin
  muotoiltua hakua listaavat avaintermit puuttuviksi, kansio ei kerro asiasta. Agentti sanoo
  sen eikä etsi kyseistä kohtaa pidemmälle.
- **Yleispätevyys:** signaalit ovat kirjaimellisia väitteitä eivätkä riipu kielestä
  (tokenisoinnin rajoitus kerrotaan). Tavallinen agentti päättelee grepistä samoin.
- **Hyväksyminen:** negatiivisissa kysymyksissä vastaus "ei dokumentoitu" on oikein vähintään
  yhtä usein kuin kontrollilla, ja hakukierroksia on enintään kaksi. Positiivisten kysymysten
  tulokset eivät muutu, eikä avaintermejä raportoida virheellisesti puuttuviksi.

### T5. Ohjetekstit: yksi syntaksi, vähemmän kiinteää tekstiä, ablaatio

- **Ongelma:** luku 2.4 ja luku 2.5, kohta 5. Tietuekysymysten operaatiot (`compare`, `join`,
  `asOf`, `editions` ja `charge` yksiköineen) vievät SKILL.md:ssä noin 440 tokenia joka
  kierroksella, vaikka niitä tarvitaan vain tietuekysymyksissä.
- **Muutokset:**
  1. Valitaan yksi suositeltu monikysymyssyntaksi ja käytetään sitä kaikkialla: SKILL.md,
     hookit, slash-komennot ja viitteet. Muut syntaksit hyväksytään edelleen, mutta niitä ei
     opeteta. Valinta tehdään mittaamalla virhetaajuudet bashissa, PowerShellissä ja cmd:ssä.
     Ehdokas on komentorivillä turvallinen `--query … --next …` tekstikysymyksille ja v1-JSON
     vain tietueoperaatioille.
  2. Tietuepohja siirretään SKILL.md:stä `files`-tulosteeseen, ja se tulostetaan vain, kun
     kansiossa on taulukkomuotoisia lähteitä. Tietuekysymykset alkavat jo nyt `files`-kutsulla,
     joten pohja tulee kansion oikeilla kenttänimillä ja vain silloin, kun sitä tarvitaan.
  3. Kuvaus lyhennetään 560 merkistä noin 300 merkkiin. Istunnon alun konteksti käynnistää
     skillin jo indeksoidussa kansiossa. Käynnistysaste mitataan arkiasetuksia vastaavalla
     haaralla.
  4. Tehdään ablaatio: SKILL.md:stä poistetaan kappale kerrallaan ja ajetaan kaikki korpukset.
     Riveistä säilytetään vain ne, joiden poisto heikentää tarkkuutta tai lisää kierroksia tai
     tokeneita. Tavoite on enintään 900 tokenia (nyt 1 728).
- **Odotettu vaikutus:** latauksen jälkeen noin −800 tokenia kierroksella (6 kierroksen
  tehtävässä noin −5 000) ja noin −55 tokenia kierroksella jokaisessa pluginilla varustetussa
  istunnossa. Lisäksi syntaksivirheet vähenevät, ja jokainen epäonnistunut kutsu maksaa
  kierroksen.
- **Riski:** jonkin tunnetun virheen estävä rivi voi kadota. Ablaatio ja benchmark-portti
  suojaavat tältä.

### T6. `files`: kentät vain taulukoista ja lähteiden kieli

- **Muutos:**
  - Kenttänimet listataan vain rakenteisista lähteistä: CSV, TSV, taulukkolaskenta sekä
    Markdown-, HTML- ja Office-taulukot. Front matterin avaimia ja proosaa ei listata.
  - Tulosteeseen lisätään kansion pääkieli tai -kielet (esim. "kieli: fi 92 %, en 8 %"), jotta
    ensimmäiset kyselyt tehdään lähteiden kielellä. Tämä auttaa englanninkielisissä
    kysymyksissä suomenkielisestä arkistosta. Kieli tunnistetaan halvasti merkistön ja
    yleisimpien sanojen perusteella.
- **Vaikutus:** tuloste lyhenee hieman, v1-pyyntöihin tulee vähemmän harhaanjohtavia kenttiä,
  ja kielierosta johtuvia lisäkierroksia on vähemmän.

### T7. Taivutuksen kestävä haku

- **Ongelma:** FTS5:n `porter` stemmaa vain englantia. Etuliitehaku (`"termi"*`) kattaa
  päätteet mutta ei astevaihtelua: `tarjous*` ei osu sanaan "tarjouksen" eikä `kauppa*`
  sanaan "kaupan". Sama ongelma on muissakin taivutusrikkaissa kielissä ja yhdyssanoissa.
- **Muutos:** kieli tunnistetaan paloittain, ja indeksiin lisätään normalisoitu sarake
  tunnistetun kielen Snowball-stemmerillä (puhdasta JavaScriptiä, monta kieltä). Toinen
  vaihtoehto on trigram-indeksi varahakuna termeille, joiden dokumenttifrekvenssi on nolla
  tai pieni. Tulokset yhdistetään nykyisellä RRF:llä. `converterVersion` nostetaan.
- **Näyttö:** suomenkielisen haun tutkimus (luku 3) ja `trigram`-tuki `node:sqlite`ssa (luku 2.6).
- **Hyväksyminen:** suomenkielisillä korpuksilla (finnish-dispatch, kokouskysymys ja uusi
  held-out) kattavuus paranee, eikä englanninkielinen heikkene.

### T8. Pienet renderöintisiivoukset (matala prioriteetti)

- **Muutos:** Markdown-linkkien kohteet ja HTML-kommentit poistetaan näytettävästä tekstistä,
  mutta indeksiin ne jäävät. Lähes samanlaiset koodilohkot samassa palassa (välilehtiversiot)
  tiivistetään niin, että ensimmäinen näytetään ja muista annetaan rivialueet.
  Aineistokohtaisia sääntöjä, kuten Hugo-makroja, ei tehdä.
- **Näyttö:** luku 2.6: noin 5 % tulosteesta ja noin 1 % kokonaistokeneista.

### T9. Kevyempi asennus

Katso luku 6.1. Asennusvirheet maksavat tokeneita: agentti lukee `index.md`:n (3 413 tokenia),
ajaa asennuksen ja selvittää virheitä. Lisäksi 1,1 Gt:n asennus hidastaa käyttöönottoa.

## 5. Yleistettävyyden varmistus

Käyttäjän ehto on, että parannusten on toimittava kaikelle vastaavalle sisällölle eikä vain
esimerkeille. Siksi:

1. **Held-out-korpukset:** muutoksia viritetään vain kehityskorpuksilla (Kubernetes ja
   finnish-dispatch), mutta tulokset raportoidaan myös korpuksilla, joihin ei ole viritetty.
   Korpukset kiinnitetään SHA-256-tiivisteillä kuten `examples/kubernetes`. Ehdokkaita, kun
   lisenssi sallii:
   - englanninkielinen API- ja referenssidokumentaatio, jossa on paljon koodia ja taulukoita
     (esim. PostgreSQL- tai Python-dokumentaatio)
   - suomenkielinen säädös- tai hallintoteksti (esim. Finlexin avoin data), jossa on
     taivutusta ja ristiviittauksia
   - PDF- ja Office-sekoitus (julkiset raportit)
   - tietueita CSV- ja XLSX-muodossa avoimesta datasta, kysymyksinä haku ja liitos
   - sekakielinen wiki- tai muistiinpanokokoelma
2. **Kysymykset ennen virittämistä:** jokaiselle korpukselle kirjoitetaan vastausavain ennen
   kuin muutoksia testataan. Noin 20 % kysymyksistä on negatiivisia (vastaus puuttuu), osa
   vaatii useampaa lähdettä ja osa on kielirajan yli (englanninkielinen kysymys, suomenkieliset
   dokumentit).
3. **Nopea offline-mittari ennen kalliita agenttiajoja:** `validate-retrieval.mjs` laajennetaan
   kaikkiin korpuksiin ja kaikkiin hakupolkuihin (`search`, legacy-`batch` ja v1).
   Mittari raportoi:
   - näkyykö odotettu lause oletusbudjetilla
   - tokenit katettua lausetta kohti
   - puuttumissignaalin tarkkuuden (negatiiviset kysymykset) ja väärät puuttumisväitteet
     (positiiviset kysymykset, tavoite 0)
   - ensimmäisen kierroksen riittävyyden: tallennettujen ajojen ensimmäiset kyselyt toistetaan,
     ja lasketaan, montako tarvittua faktaa jo näkyy
4. **Agenttiajot AGENTS.md:n mukaan:** kolme paria, tarkkuus tokenien rinnalla molemmille
   haaroille ja negatiiviset tulokset yhtä selvästi kuin positiiviset. Mukaan tulee plugin-haara
   (T2).
5. **Seuranta:** jokainen tallennetun ajon jatkohaku luokitellaan syyn mukaan: katkaistu
   evidenssi, puuttuva varaus, väärä pala, aineistosta puuttuva tieto, syntaksivirhe tai
   varmistustottumus. Seuraavat muutokset kohdistetaan suurimpiin syihin.

## 6. Radikaalit vaihtoehdot

Kysymykset olivat: entä jos riippuvuudet korvataan ja hakukone tehdään itse QMD:n tilalle,
käytetään toista kielimallia tai tehdään sekin itse, vaihdetaan ohjelmointikieltä tai
kirjastoa, tai skill ei olekaan yleishakukone, vaan asennettaessa isäntäagentti koodaa
hakukoneen juuri sille kansiolle?

### 6.1 Oma hakumoottori QMD:n tilalle: kyllä, ohuena kerroksena SQLiten päälle

- **Mitä QMD nyt antaa:**
  - SQLite-skeema ja FTS5-taulu (`porter unicode61`, bm25-painot 1,5/4,0/1,0)
  - `searchLex`-kyselyrakentaja (termien AND etuliitteinä)
  - `extractSnippet`
  - vektorihaku semanttiseen tilaan

  Doktimoi ohittaa jo nyt suuren osan QMD:stä: se kirjoittaa QMD:n tauluihin suoraan sisäisten
  funktioiden kautta (`store.internal.db`, `insertContent`, `insertDocument`) ja tekee itse
  rankingin, OR-varahaun ja RRF:n. Sisäisiin funktioihin nojaaminen on haurasta.
- **Mitä QMD maksaa:** asennus vie 1,1 Gt, josta `@node-llama-cpp` 735 Mt. better-sqlite3 on
  natiivimoduuli, jonka valmiin binäärin on vastattava käyttöjärjestelmää ja Noden ABI:a.
  Tree-sitter-kielioppeja, MCP-palvelinta ja zodia Doktimoi ei käytä.
- **Semanttinen haku on jo nyt valinnainen, ei Doktimoin perusta.**
  - Oletustila on leksikaalinen (`options.mode ?? 'lexical'`).
  - Upotukset syntyvät vain `embed`-komennolla, ja sen saa ajaa vasta käyttäjän suostumuksella
    (`references/index.md`).
  - `--mode auto` käyttää vektoreita vain, kun mikään leksikaalinen kysely ei osu.
    `--mode hybrid` yhdistää aina molemmat.
  - Kaikki benchmarkien päätulokset on ajettu ilman semanttista indeksiä.
  - Semanttisen työn tekee isäntäagentti: se muotoilee kyselyt sanoiksi, joita dokumentit
    sisältävät, ja vaihtaa muotoilua tulosten perusteella.
  - Ero nykyiseen: QMD riippuu node-llama-cpp:stä pakollisesti, joten jokainen asennus tuo
    735 Mt:n ajoympäristön, vaikka semanttista hakua ei koskaan otettaisi käyttöön. Uudessa
    rakenteessa semanttisella osalla on oma `package.json`, ja se asennetaan vasta
    suostumuksen jälkeen, samalla kertaa kuin malli ladataan. Käyttö (`embed`,
    `disable-semantic`, `--mode auto` ja `hybrid` sekä `status`) pysyy ennallaan.
- **Suositus:** QMD korvataan omalla moduulilla `node:sqlite`n päälle. Ensin toistetaan nykyinen
  FTS5-skeema ja ranking tarkasti kultaisilla testeillä: validointikyselyjen ja tallennettujen
  ajojen kyselyjen top-k pysyy samana. Vasta sitten kerrosta kehitetään (T1, T3, T4 ja T7).
  Semanttisen osan vektorit tallennetaan samaan tietokantaan BLOBeina: noin 100 000 palaan asti
  raakahaku kosinietäisyydellä riittää, tai käytetään sqlite-veciä `loadExtension`-kutsulla.
  Tulokset yhdistetään leksikaalisiin nykyisellä RRF:llä.
- **Omaa käänteisindeksiä ei kirjoiteta tyhjästä.** FTS5 antaa transaktiot, rinnakkaisuuden,
  inkrementaaliset päivitykset ja tiiviin levyformaatin, eivätkä tokenikulut johdu
  hakumoottorin toteutuksesta.
- **Vaikutus:** tokeneihin vaikutus on välillinen T1:n, T3:n, T4:n ja T7:n kautta. Asennus
  pienenee noin 0,18 Gt:hen (lukitustiedoston riippuvuuspuu ilman QMD:tä: 88 pakettia,
  176 Mt), ja leksikaalinen haku ei enää tarvitse natiivimoduuleja.
  Silloin asennusvirheitä on vähemmän, ja ne näkyvät tokeneina asennusta selvittävissä
  istunnoissa.
- **Varmistettavaa:** FTS5-tuki `node:sqlite`ssa kaikilla kolmella käyttöjärjestelmällä
  CI:ssä ja ExperimentalWarningin hiljentäminen Node 22:ssa.

### 6.2 Toinen kielimalli tai oma malli: vain mitattuna ja rajatusti

- **Upotusmallit, hybrid- ja auto-tila:**
  - **Agenttiajo semanttisella indeksillä mittasi hybrid-tilaa, ei auto-tilaa.** Kehote käski
    käyttämään hybrid-tilaa, ja jälkien 25 semanttista hakua olivat kaikki hybrid-hakuja.
    Tokeneita kului 454 440 leksikaalisen 342 817:n sijaan (+33 %), kierroksia oli 7,3 vs 6,0,
    ja ehtoja täyttyi 12/18 vs 14/18.
  - **Hakutason tarkistus ilman agenttia** (`retrieval-0157`):

    | Tarkistus | Leksikaalinen | Auto | Hybrid |
    | --- | ---: | ---: | ---: |
    | Kubernetes, 20 odotettua kohtaa top 10:ssä | 20/20 | 20/20 | 19/20 |
    | Tulosten tokenit (20 kyselyä) | 34 417 | 34 417 | 66 217 |
    | Suomenkielinen arkisto, 8 kysymystä (4 fi, 4 en) top 4:ssä | 4/8 | 5/8 | 2/8 |
    | Tulosten tokenit (8 kysymystä) | 2 416 | 5 169 | 5 075 |

  - **Hybridiä ei kannata käyttää oletuksena:** se vie enemmän tokeneita, eikä tarkkuus parane
    tai jopa heikkenee kaikissa kolmessa mittauksessa. Yhdistäminen laskee tarkan sanaosuman
    sijoitusta ja täyttää tulosrajan aihepiiriltään samankaltaisella tekstillä.
  - **Auto-tila on lupaava eikä huono.** Kun jokin pala sisältää kyselyn kaikki termit, tulos
    on täsmälleen sama kuin leksikaalisessa haussa, eikä mallia ladata. Vasta kun mikään pala
    ei sisällä kaikkia termejä, mukaan yhdistetään semanttiset osumat. Suomenkielisessä
    arkistossa se löysi yhden kohdan lisää (lupasääntöä koskeva englanninkielinen kysymys), mutta
    otos on pieni.
  - **Tokenilaskelma auton puolesta:** auto-tilan lisäteksti oli noin 340 tokenia kysymystä kohti.
    Uudelleenlähetyksineen se on noin 1 400 tokenia, kun kierros maksaa noin 54 000 (luku 2.3).
    Auto maksaa siis itsensä takaisin, jos se säästää yhden kierroksen suunnilleen joka
    40:nnellä varahakuun päätyvällä kysymyksellä.
  - **Auto-tilan riskit:**
    - Kun tietoa ei ole aineistossa, semanttinen haku palauttaa silti lähimmät naapurit. Se voi
      peittää puuttumissignaalin (T4) ja johdattaa vastaamaan väärän kohdan perusteella.
    - Bi-encoder-upotukset käsittelevät kieltoja lähes satunnaisesti
      ([NevIR, Weller ym. 2024](https://aclanthology.org/2024.eacl-long.139)).
    - Agenttitason vaikutusta ei ole mitattu.
  - **Miksi semanttinen ei ole oletus:** semanttinen indeksi vaatii käyttäjän suostumuksen, mallin
    latauksen (muutama sata Mt) ja ajoympäristön (nyt 735 Mt). Upotusten rakentaminen kesti
    409 tiedostolle (7 868 palaa) 5,1 minuuttia ylläpitäjän koneella, mutta GitHubin
    Windows-palvelin ei saanut sitä valmiiksi 350 minuutissa. Ilman semanttista indeksiä auto
    on sama kuin leksikaalinen haku, joten valinta on käytännössä kansiokohtainen: rakennetaanko
    semanttinen indeksi.
  - **Päätös (5.12.2026): auto-tila säilyy valinnaisena, ja mittaus tehdään myöhemmin.**
    - Semanttinen indeksi rakennetaan edelleen vain suostumuksella. Kun indeksi on olemassa,
      suositus on auto-tila. Hybrid ei ole suositus.
    - Agenttitason mittausta ei voi tehdä nyt. Se vaatii Claude Code -ajot ja kohtuullisessa
      ajassa myös näytönohjaimen. Kehitysympäristössä (4 suoritinydintä, ei näytönohjainta)
      Kubernetes-aineiston upotukset veisivät arviolta tunteja, sillä GitHubin palvelin ei
      saanut niitä valmiiksi 350 minuutissa.
  - **Mittaus myöhemmin:**
    - Ajetaan auto-tilan agenttihaara, jonka kehote ei pakota hybridiä, Kubernetes-, suomi- ja
      held-out-korpuksilla negatiivisine kysymyksineen.
    - Päätössääntö: auto pidetään, jos se on vähintään yhtä tarkka kuin leksikaalinen haku ja
      vie yhtä vähän tai vähemmän tokeneita. Se pidetään myös, jos se saa enemmän oikein samalla
      hinnalla.
    - Muussa tapauksessa semanttinen osa poistetaan kokonaan: `embed`, `disable-semantic`,
      auto- ja hybrid-tilat sekä niiden ohjeet.
    - Jos auto pidetään, asennuksen kysymys alkaa suositella semanttista hakua kansioille, joissa
      sanasto vaihtelee tai joissa on useita kieliä. Suostumus vaaditaan edelleen.
  - **Siihen asti:**
    - 6.1:n rakenteessa semanttinen osa pidetään omana pakettinaan ja koodipolkunaan. Ydin ei
      riipu siitä, joten osan säilyttäminen tai poistaminen on halpaa.
    - Auto-tilan ohje (SKILL.md:ssä 40 tokenia joka kierroksella) näytetään vain kansioissa,
      joissa on semanttinen indeksi. Tieto voi tulla esimerkiksi `embed`-komennon kirjoittamasta
      merkkitiedostosta istunnon alun kontekstiin.
    - Hakuvihje `NO_MATCH_HINT` ehdottaa nyt hybrid-tilaa, kun semanttinen haku on päällä. Se
      vaihdetaan auto-tilaan, koska hybrid oli huonompi kaikissa mittauksissa.
    - Auton varahaun semanttiset osumat merkitään "liittyvä, ei välttämättä sisällä faktaa",
      ja leksikaalinen puuttumissignaali pidetään näkyvissä (T4).
  - Isäntäagentti on vahva monikielinen malli ja osaa kääntää ja muotoilla kyselyt uudelleen, kun
    se tietää lähteiden kielen (T6) ja saa puuttumis- ja harvinaisuussignaalit (T4). Auto-tilan
    hyöty kohdistuu siksi kysymyksiin, joissa tämäkään ei riitä.
  - Pienemmät monikieliset tai staattiset upotusmallit voidaan arvioida 6.1:n valinnaisena osana
    vain suostumuksella. Niiden hyöty on näytettävä held-out-korpuksilla, joissa sanastot
    eroavat.
- **Oma malli:**
  - Yleiskäyttöisen kieli- tai upotusmallin kouluttaminen ei ole realistista, koska laatu
    vaatii valtavasti dataa ja laskentaa.
  - Realistista ja latauksetonta on käyttää kansion omia tilastoja: taivutuksen normalisointi
    (T7) sekä pseudorelevanssipalaute ja yhteisesiintymiin perustuvat laajennustermit kansiosta
    itsestään (RM3-tyyppinen) varahakuna heikoille osumille. Molemmat mitataan held-out-
    korpuksilla.
- **Kielimalli työkalun sisällä:**
  - Maksullisen rajapinnan kutsuminen Doktimoista lisäisi kustannuksia, vaatisi tunnukset ja
    lähettäisi dokumentit palveluun, joten sitä ei tehdä.
  - Sen sijaan kokeillaan orkestrointia: haku ja poiminta annetaan aliagentille, joka käyttää
    pienempää ja halvempaa mallia. Listahinnoilla sen syöte (0,10 $ / Mt alle 100 000 tokenin
    kehotteilla) on noin 40 kertaa halvempi kuin benchmarkien mallin syöte (4 $ / Mt) ja noin
    80 kertaa halvempi kuin
    tunnin välimuistiin kirjoitus (8 $ / Mt).
  - Pääagentti saisi vain sanatarkat, viitteelliset otteet, joiden olemassaolon Doktimoi voi
    tarkistaa.
  - Riskit: heikompi malli voi pudottaa varauksia, ja kokonaistokenit eri mallien kesken voivat
    kasvaa. Siksi tämä on yksi benchmark-haara, jossa raportoidaan mallipainotettu hinta ja
    tarkkuus. Oletuksia ei muuteta, ellei tarkkuus pysy.

### 6.3 Toinen ohjelmointikieli: ei nyt

- Tokenit eivät riipu toteutuskielestä, ja tarkkuus riippuu algoritmeista (stemmaus, ranking,
  poiminta), joita on saatavilla myös JavaScriptille.
- **Rustin tai Go:n hyödyt:** yksi binääri ilman Node- ja npm-vaatimusta (nyt
  Node ^22.22.2, ^24.15 tai ≥ 26 ja npm ≥ 12.2.1) ja nopeampi käynnistys. Taustapalvelin
  kuitenkin jo kuolettaa käynnistysajan.
- **Kustannukset:**
  - Git-jakeluisessa pluginissa tarvitaan binäärit jokaiselle alustalle (Windows, macOS ja Linux,
    x64 ja arm64) tai lataus asennuksessa.
  - Allekirjoittamattomat binäärit laukaisevat SmartScreenin, Gatekeeperin ja virustorjunnan.
  - PDF:n, Officen ja OCR:n kirjastot (pdf.js, SheetJS, mammoth ja tesseract.js) eivät ole
    Rustissa tai Go:ssa yhtä kattavia, ja poiminnan heikkeneminen tarkoittaa
    tarkkuusriskiä.
  - Uudelleenkirjoitus hylkää nykyisen testikattavuuden.
- **Suositus:** ensin kevennetään Node-riippuvuudet (6.1). Jos mittaukset myöhemmin näyttävät,
  että Noden asennus on pääasiallinen virhelähde, harkitaan Noden yksittäistä suoritettavaa
  tiedostoa (SEA) ennen uudelleenkirjoitusta.

### 6.4 Kansiokohtaisesti generoitu hakukone: profiili datana, ei koodina

Ajatus on, että kun Doktimoi otetaan käyttöön kansiossa, isäntäagentti kirjoittaa juuri sille
kansiolle erikoistuneet jäsentimet, pilkkomisen, kentät ja synonyymit.

- **Kustannus:** hakukoneen kirjoittaminen ja testaaminen on koodausistunto, joka vie satoja
  tuhansia tai miljoonia tokeneita. Doktimoi-tehtävä säästää nyt noin 100 000–600 000 tokenia
  verrattuna työskentelyyn ilman Doktimoita. Erikoistumisen lisähyöty hyvään
  yleiskoneeseen verrattuna on tästä vain osa, joten generointi maksaisi itsensä takaisin vasta
  kymmenien tehtävien jälkeen samassa kansiossa, ja kulu toistuisi aina kansion rakenteen
  muuttuessa.
- **Tarkkuus:** generoidulle koneelle ei ole testisarjaa. Hiljaiset hakupuutteet, kuten tiedostomuoto
  tai osio, jonka jäsennin ohittaa, näkyvät vasta väärinä vastauksina, ja laatu vaihtelee
  generointikerrasta toiseen.
- **Tietoturva:** dokumentit ovat epäluotettavaa dataa. Kun suoritettava koodi generoidaan
  niiden pohjalta, kehoteinjektiosta tulee koodin suoritusta. Lisäksi automaattisen
  hyväksynnän pitäisi kattaa tarkastamatonta koodia, mikä rikkoo AGENTS.md:n turvarajan.
- **Ylläpito:** jokaisen käyttäjän kone olisi erilainen. Korjaukset eivät leviäisi, CI ei
  kattaisi alustaeroja, eikä virheraportteja voisi toistaa.
- **Yleistettävyyden paradoksi:** yhteen kansioon erikoistuminen on juuri sitä ylisovitusta,
  jota tämän suunnitelman on vältettävä.
- **Suositus:** ideasta otetaan käyttöön sen hyödyllinen ydin. Yleinen kone laskee
  indeksoinnissa kansioprofiilin deterministisesti ja testattavasti ilman kielimallia:
  - kielet, joista seuraavat normalisointi (T7) ja vihje agentille (T6)
  - kokonaisina säilytettävät tunnistemuodot, kuten `ABC-123` ja versiot
  - tietueskeemat (T5 ja T6)
  - rakenteen mukaiset pilkkomisrajat: otsikot, numeroidut pykälät ja taulukkorivit
  - itsevirityksen tunnetun kohteen testeillä: otsikot ja nimet toimivat kyselyinä, ja niiden
    on löydettävä oma osionsa. Testien perusteella valitaan kansiolle muutamasta valmiista
    pilkkomis- ja painotusvaihtoehdosta mitattavasti ja toistettavasti.

  Myöhemmin voidaan kokeilla käyttäjän suostumuksella isäntäagentin ehdottamaa sanastoa datana.
  Sanastoon hyväksytään vain kansion sanastossa esiintyvät termit, eikä siitä koskaan tehdä
  koodia.

## 7. Toteutusjärjestys

Kaikki vaiheet tehdään kehityshaarassa. Versiot nostetaan vasta julkaisussa, yhtä aikaa
molempiin manifesteihin ja `skills/doktimoi/package.json`iin.

| Vaihe | Sisältö | Portti |
| --- | --- | --- |
| 0. Mittaaminen | held-out-korpukset ja kysymykset, offline-mittari kaikille hakupoluille, plugin-haara, jatkohakujen luokittelu | mittari toistettava, perustaso tallennettu |
| 1. Rakenne | 6.1 oma indeksikerros (käytös identtinen, kultaiset testit), T1, T6 | testit 3 käyttöjärjestelmällä, validointi 20/20, top-k ennallaan |
| 2. Hakutuloste | T3, T4:n signaalit, T8 | offline-kattavuus ei laske millään korpuksella, tokenit katettua faktaa kohti laskevat |
| 3. Ohjeet | T2, T4:n pysähtymissääntö, T5 ablaatioineen | agenttiajot: tarkkuus ennallaan, kierrokset ja tokenit laskevat |
| 4. Kieli | T7 | suomi paranee, englanti ei heikkene |
| 5. Kokeilut (myöhemmin) | 6.2:n auto-tilan agenttihaara, kun näytönohjaimellinen kone ja Claude Code -ajot ovat käytettävissä; aliagenttihaara; valinnaiset upotusmallit suostumuksella | auto pidetään tai poistetaan 6.2:n päätössäännöllä, muut oletukset muuttuvat vain näytöllä |

Jokaisessa vaiheessa ajetaan `node --test` (CI kolmella käyttöjärjestelmällä),
`node benchmarks/validate-retrieval.mjs` ja `node benchmarks/plugin-smoke.mjs`. Lisäksi
`converterVersion` nostetaan aina, kun pilkkominen tai ranking muuttuu. Benchmark-tuloksista
pidetään vain uusin AGENTS.md:n mukaisesti.

**Arvioitu kokonaisvaikutus** (hypoteesi, joka mitataan):

| Tehtävä | Kierrokset | Tokenit (0.15.7:ään verrattuna) | Hinta |
| --- | --- | --- | --- |
| Kubernetes-katselmointi | 6,0 → 4–4,5 | −25 … −35 % | −15 … −25 % |
| Kuittitehtävä | 4,0 → noin 3,0 | noin −25 % | — |

Tarkkuusportti ei jousta.

## 8. Mitä ei tehdä

- **Ei pienennetä budjetteja eikä katkaista tuloksia aggressiivisesti.** Yksikin `read`-lisäkierros
  maksaa 37 000–62 000 tokenia, enemmän kuin mikään evidenssisäästö.
- **`--brief` ei ole oletus,** koska jokainen sijainti maksaa uuden luvun.
- **Hybrid-tila ei ole oletus,** koska näyttö on päinvastainen. Semanttinen indeksi vaatii
  suostumuksen. Kun indeksi on olemassa, suositus on auto-tila. Se säilyy valinnaisena, kunnes
  agenttitason mittaus ratkaisee, pidetäänkö se vai poistetaanko (6.2).
- **Globia tai grepiä ei estetä hookeilla.** Se rikkoisi oikeutetun käytön, ja T1 poistaa syyn.
- **Skillin `!komento`-esisuoritusta ei käytetä hakuun latauksen aikana.** Mallin antamat
  argumentit komentoriviin ovat injektioriski, ja epäonnistuva komento kaataa koko skillin
  latauksen.
- **Aineistokohtaisia siivoussääntöjä ei tehdä** (esim. Hugo-makrot). Siivous koskee vain
  yleisiä muotoja: Markdownin aidatut lohkot, linkit, HTML-kommentit ja front matter.
- **Ohjelmointikieltä ei vaihdeta, eikä hakukonetta generoida kansiokohtaisesti** (luku 6).

## Liite: mittausten toistaminen

- **Indeksin näkyvyys:** kopioi `examples/kubernetes/docs` ja rakenna indeksi. Aja sitten
  `grep -rl <termi> <kansio>` ja sama komento valitsimella `--exclude-dir=.doktimoi`, sekä
  `find <kansio> -name '*.md'` ja `ls -t` 100 uusimmalle.
- **Kustannuserittely:** `benchmarks/claude/batch-doktimoi-0157-2026-11-30-windows/summary.json`
  (gitissä `f80c8cc`), kentät `usage.*` ja `cost_usd`, laskettuna luvun 2.2 listahinnoilla.
- **v1 vs legacy:** aja jokaiselle `validation-queries.json`-riville `search --query <q>` ja
  `batch --requests '{"v":1,"questions":[{"ask":<q>,"queries":[<q>]}]}'`. Laske tulosteiden
  o200k-tokenit ja tarkista, näkyvätkö `phrase` ja `source` tulosteessa.
- **Renderöinnin siivous:** toista tallennettujen ajojen Doktimoi-komennot paikallista indeksiä
  vasten ja muunna tuloste (koodilohkot ilman kyselyn sanoja tynkäriveiksi, linkkien kohteet ja
  HTML-kommentit pois). Mittaa erotus ja se, kuinka suuri osa poistetuista tokeneista oli
  vastauksen viittaamilla riveillä.
- **Noden SQLite:** `node:sqlite`, `CREATE VIRTUAL TABLE … USING fts5(…, tokenize='porter unicode61')`,
  `bm25()`, `fts5vocab` ja `tokenize='trigram'`.
