Ei takaa. Vähintään viisi käytettävissä olevaa replikaa toteutuu dokumentaation mukaan vain drain-operaatiossa, ja sielläkin ehdoin. Rolling update voi nykyisillä asetuksilla pudottaa käytettävissä olevat replikat neljään, ja solmuvikaa PDB ei estä lainkaan.

## 1. Rolling update (maxUnavailable 2)

**Dokumentoitu toiminta:**
- Rolling updaten aikana poistetut tai epäkäytettävät Podit lasketaan budjettiin. Deployment ei kuitenkaan noudata PDB:tä päivityksen aikana. Päivityksen rajat asetetaan Deploymentin omassa specissä (`docs/concepts/workloads/pods/disruptions.md:133-136`).
- `availableReplicas` pysyy välillä `replicas - maxUnavailable` ja `replicas + maxSurge` (`docs/concepts/workloads/controllers/deployment.md:328-329`). Teillä alaraja on siis 6 − 2 = **4**, ei 5.
- `maxUnavailable` voi olla luku tai prosentti, ja prosentista laskettu arvo pyöristetään alaspäin. Oletus on 25 %. Arvo ei voi olla 0, jos `maxSurge` on 0 (`deployment.md:1191-1194`).

**Muutos:** Asettakaa `maxUnavailable: 1` ja `maxSurge` ≥ 1. Silloin alaraja on 6 − 1 = 5. Vaihtoehto `maxUnavailable: 0` edellyttää, että `maxSurge` on suurempi kuin 0.

## 2. Solmun drain

**Dokumentoitu toiminta (ehdollinen):**
- `kubectl drain` käyttää Eviction API:a. Jos evictionia ei hyväksytä, työkalu yrittää uudelleen, kunnes Podit ovat päättyneet tai aikakatkaisu täyttyy (`disruptions.md:111-116`).
- Kun `minAvailable` on 5, evictionit sallitaan vain, jos niiden jälkeen jää vähintään 5 **healthy**-Podia (`docs/tasks/run-application/configure-pdb.md:131-132`). Teillä tämä tarkoittaa yhtä evictionia kerrallaan.
- Healthy tarkoittaa, että Podilla on ehto `Ready=True` (`configure-pdb.md:238-239`).
- Jos korvaavaa Podia ei voida ajastaa resurssien puutteen vuoksi, drain jää jumiin. Silloin klusteriin on lisättävä solmu (`disruptions.md:212-223`).

**Poikkeukset, joissa PDB ohitetaan:**
- `kubectl drain --disable-eviction` poistaa Podit deletellä ja ohittaa PDB:n (`docs/reference/kubectl/generated/kubectl_drain/_index.md:73-76`).
- Deploymentin tai Podien suora poisto ohittaa PDB:n (`disruptions.md:62-65`). Ylläpitäjien ja palveluntarjoajan työkalujen pitäisi kutsua Eviction API:a eikä poistaa Podeja suoraan (`disruptions.md:107-109`).
- Jos Podia kattaa useampi PDB, sen eviction estetään kokonaan, joten päällekkäisiä selektoreita kannattaa välttää (`configure-pdb.md:297-300`).
- Tiloissa `Pending`, `Succeeded` ja `Failed` olevat Podit voidaan aina evictata (`configure-pdb.md:277`).

**Suositus:** Asettakaa `unhealthyPodEvictionPolicy: AlwaysAllow`. Oletuksena on `IfHealthyBudget`, jolloin esimerkiksi `CrashLoopBackOff`-tilassa olevat Podit voivat estää drainin (`disruptions.md:138-141`, `configure-pdb.md:249-274`).

## 3. Odottamaton solmuvika

**Dokumentoitu toiminta:** PDB ei estä tahattomia häiriöitä, mutta ne lasketaan budjettiin (`disruptions.md:130-131`). Budjetti ei oikeasti takaa minimimäärää. Jos solmu kaatuu, kun Podeja on jo minimimäärä, käytettävissä olevien määrä laskee sen alle (`configure-pdb.md:148-155`).

Seurauksena drainin tai päivityksen aikainen solmuvika voi pudottaa määrän alle viiden. Jos vikaantuneella solmulla on useita replikoita, pudotus on vielä suurempi.

**Suositukset tahattomia häiriöitä vastaan:**
- Määrittäkää resurssipyynnöt (requests).
- Hajauttakaa replikat telineiden tai vyöhykkeiden välille anti-affinityllä (`disruptions.md:69-79`).

## Mitä muuttaa tai varmistaa

1. **Muuttakaa:** Deploymentiin `maxUnavailable: 1` ja `maxSurge` ≥ 1.
2. **Harkitkaa:** PDB:hen `maxUnavailable: 1` absoluuttisen `minAvailable: 5` sijaan. Kuudella replikalla merkitys on sama, mutta se mukautuu automaattisesti replikamäärän muutoksiin (`configure-pdb.md:174-176`).
3. **Lisätkää:** `unhealthyPodEvictionPolicy: AlwaysAllow`.
4. **Varmistakaa:**
   - Drainia ei ajeta `--disable-eviction`-valinnalla.
   - Ylläpitäjän ja palveluntarjoajan automaatio käyttää Eviction API:a (`disruptions.md:58-59`).
   - PDB:n selektori vastaa Deploymentin selektoria eikä mene päällekkäin muiden PDB:iden kanssa.
   - Readiness kuvaa oikeasti palvelukykyä, koska PDB laskee vain Ready-Podit.
   - Klusterissa on kapasiteettia korvaaville Podeille.
5. **Hyväksykää:** Solmuvikaa ei voi taata PDB:llä. Jos viisi replikaa on pidettävä yllä myös vian aikana, tarvitaan lisää replikoita ja anti-affinity-hajautus.

## Puuttuvat tiedot

- Deploymentin `maxSurge`-arvo.
- Solmujen määrä ja replikoiden jakautuminen solmuille, eli kuinka monta replikaa yksi solmuvika vie.
- Vapaa kapasiteetti korvaaville Podeille.
- Mitkä automaattiset vapaaehtoiset häiriöt (autoscaler, solmupäivitykset) klusterissa ovat käytössä ja käyttävätkö ne Eviction API:a.
- Ajetaanko rolling update ja drain samaan aikaan.
- Readiness-probejen määrittely.

Paikallisesta dokumentaatiosta puuttuu myös `safely-drain-node`-sivu, johon viitataan (`disruptions.md:108`). Siksi Eviction API:n tarkempi toiminta jäi tarkistamatta.