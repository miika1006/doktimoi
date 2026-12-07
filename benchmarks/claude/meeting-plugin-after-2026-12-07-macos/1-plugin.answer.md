**Lyhyesti: ei takaa.** PDB, jossa `minAvailable: 5`, koskee vain vapaaehtoisia häiriöitä, jotka kulkevat Eviction API:n kautta. Kolmesta tilanteesta se suojaa käytännössä vain solmun drain-operaatiota. Rolling update ja solmuvika voivat kumpikin pudottaa käytettävissä olevien replikoiden määrän alle viiden.

## Tilanne kerrallaan

| Tilanne | Rajoittaako PDB? | Mitä tapahtuu kuudella replikalla |
|---|---|---|
| **Deploymentin rolling update** (`maxUnavailable: 2`) | **Ei** | Käytettävissä voi olla vain 6 − 2 = **4** replikaa. PDB:n ehto rikkoutuu, eikä PDB estä sitä. |
| **Solmun drain** (`kubectl drain`) | **Kyllä**, ehdoin | Evictioneja sallitaan vain niin kauan kuin vähintään 5 tervettä Podia jää jäljelle. Käytännössä Podeja voi poistaa yksi kerrallaan. |
| **Odottamaton solmuvika** | **Ei** | PDB ei voi estää vikaa. Jos solmulla on useita Podeja tai replikoita on jo valmiiksi 5, käytettävissä voi olla alle 5. |

## Dokumentoidut takuut ja niiden rajat

- **Mitä PDB rajoittaa:** PDB rajoittaa sitä, kuinka monta Podia on yhtä aikaa poissa *vapaaehtoisten* häiriöiden vuoksi (`concepts/workloads/pods/disruptions.md:99-101`). Esimerkin mukaan arvolla `minAvailable` 5 evictionit sallitaan, kun jäljelle jää vähintään 5 tervettä Podia (`tasks/run-application/configure-pdb.md:130-131`).
- **Ei absoluuttista takuuta:** "A disruption budget does not truly guarantee that the specified number/percentage of pods will always be up." Jos solmu kaatuu juuri, kun Podeja on minimimäärä, käytettävissä olevien määrä putoaa alle rajan (`tasks/run-application/configure-pdb.md:148-155`).
- **Tahattomat häiriöt:** PDB ei voi estää niitä, mutta ne lasketaan budjettiin (`concepts/workloads/pods/disruptions.md:130-131`). Tahattomia häiriöitä ovat esimerkiksi laitteistovika, VM:n katoaminen, kernel panic, verkon osittuminen ja eviction resurssipulan vuoksi (`concepts/workloads/pods/disruptions.md:27-34`).
- **Rolling update:** Päivityksessä poistetut tai käyttökelvottomat Podit lasketaan budjettiin, mutta "workload resources (such as Deployment and StatefulSet) are not limited by PDBs when doing rolling upgrades". Päivityksen aikaisia vikoja ohjataan työkuorman omalla specillä (`concepts/workloads/pods/disruptions.md:133-136`).
  - Deploymentin `maxUnavailable` on suurin sallittu määrä käyttökelvottomia Podeja päivityksen aikana. Oletus on 25 %, ja prosenttiarvo pyöristetään alaspäin (`concepts/workloads/controllers/deployment.md:1189-1199`).
  - `maxSurge`-oletus on 25 %, ja se pyöristetään ylöspäin (`concepts/workloads/controllers/deployment.md:1201-1206`).
- **Ohitukset:** Kaikkia vapaaehtoisia häiriöitä PDB ei rajoita. Deploymentin tai Podin suora poistaminen ohittaa PDB:n (`concepts/workloads/pods/disruptions.md:62-65`). Ylläpitotyökalujen pitäisi kutsua Eviction API:a eikä poistaa Podeja suoraan (`concepts/workloads/pods/disruptions.md:107-109`). `kubectl drain` käyttää tavallista DELETE-kutsua, jos API-palvelin ei tue evictionia (`reference/kubectl/generated/kubectl_drain/_index.md:27`).

## Ehdot, jotka vaikuttavat drain-operaatioon

- **Hylkäys ja uudelleenyritys:** Drain voi saada evictionille tilapäisen hylkäyksen. Se yrittää uudelleen, kunnes kaikki Podit on lopetettu tai aikakatkaisu täyttyy (`concepts/workloads/pods/disruptions.md:111-116`). Jos kaksi Podia on samalla solmulla, toinen evictioneista hylätään. Drain jää jumiin, jos korvaavalle Podille ei löydy kapasiteettia (`concepts/workloads/pods/disruptions.md:206-224`).
- **Terve Podi:** PDB laskee terveiksi Podit, joilla on ehto `Ready=True` (`tasks/run-application/configure-pdb.md:237-240`).
- **Oletuspolitiikka:** Oletus on `IfHealthyBudget`. Silloin `CrashLoopBackOff`-tilassa olevat tai Readyksi raportoimattomat Podit voivat estää drainin (`tasks/run-application/configure-pdb.md:244-264`).
- **Yhteisvaikutus (päättely):** Koska rolling updaten käyttökelvottomat Podit lasketaan budjettiin, drain todennäköisesti pysähtyy samanaikaisen päivityksen ajaksi.
- **Nollabudjetti:** `minAvailable` ei saa olla yhtä suuri kuin replikamäärä. Silloin drain ei koskaan valmistu (`tasks/run-application/configure-pdb.md:157-161`). Tämä on tärkeää, jos skaalaatte 6 → 5.

## Suositukset

**Dokumentoidut suositukset:**
- Asettakaa PDB:hen `unhealthyPodEvictionPolicy: AlwaysAllow`, jotta virheellisesti toimiva sovellus ei estä drainia (`concepts/workloads/pods/disruptions.md:138-141`).
- Käyttäkää PDB:ssä mieluummin `maxUnavailable`-kenttää kuin `minAvailable`-kenttää. Se mukautuu automaattisesti replikamäärän muutoksiin (`tasks/run-application/configure-pdb.md:173-175`).
- Tahattomia häiriöitä vastaan:
  - asettakaa Podeille resurssipyynnöt
  - ajakaa riittävästi replikoita
  - hajauttakaa Podit anti-affinityllä räkkeihin tai vyöhykkeisiin (`concepts/workloads/pods/disruptions.md:69-78`).
- Varatkaa kriittisille palveluille lisäkapasiteettia, jotta Podit voidaan ajoittaa heti uudelleen (`tutorials/stateful-application/zookeeper.md:1150-1153`).

**Muutokset (päättelyä, ei suoraan dokumentoitu):**
1. Laskekaa Deploymentin `maxUnavailable` arvoon 1, tai arvoon 0 ja `maxSurge` ≥ 1. Arvo 0 on sallittu vain, jos `maxSurge` ≠ 0 (`concepts/workloads/controllers/deployment.md:1194`). Vasta silloin päivitys pitää vähintään 5 replikaa käytettävissä.
2. Hajauttakaa replikat niin, että yhdellä solmulla on enintään yksi replika. Silloin yksi solmuvika vie enintään yhden replikan. Alle viiden voidaan silti pudota, jos vika osuu hetkeen, jolloin jokin Podi on jo poissa.
3. Varmistakaa, että kaikki ylläpitotyökalut ja automaatiot käyttävät Eviction API:a.
4. Jos viiden replikan minimi on oikeasti kriittinen, harkitkaa replikamäärän nostamista. PDB ei tuo puskuria tahattomia vikoja vastaan.

## Puuttuvat tiedot

- Miten Podit jakautuvat solmuille ja vyöhykkeille, eli onko anti-affinity tai topology spread käytössä.
- Deploymentin `maxSurge`-arvo ja klusterin vapaa kapasiteetti korvaaville Podeille.
- Kubernetes-versio ja onko `PDBUnhealthyPodEvictionPolicy`-ominaisuus käytettävissä. Dokumentin feature-state-merkintä ei näy indeksoidussa tekstissä.
- Vastaako PDB:n selector täsmälleen Deploymentin selectoria.
- Mitkä työkalut aiheuttavat vapaaehtoisia häiriöitä, esimerkiksi autoscaler tai palveluntarjoajan päivitykset, ja käyttävätkö ne evictionia.
- Kattaako "käytettävissä" teille pelkän `Ready`-tilan. PDB laskee tervemäärän Ready-ehdon perusteella.