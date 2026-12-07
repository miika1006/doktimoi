**Lyhyesti: ei.** PDB, jossa `minAvailable: 5`, suojaa viittä replikaa vain vapaaehtoisilta häätöiltä (eviction), joita tehdään Eviction API:n kautta. Solmun drain kuuluu niihin. Rolling update ja solmuvika eivät kuulu. Nykyisellä `maxUnavailable: 2` -asetuksella päivitys voi pudottaa käytettävissä olevat replikat neljään.

## Tilanne kolmessa skenaariossa

### 1. Deploymentin rolling update: PDB ei rajoita
- **Dokumentoitu:** Päivityksen poistamat tai käyttökelvottomiksi tekemät Podit lasketaan budjettiin, mutta Deployment ja StatefulSet eivät noudata PDB:tä rolling updaten aikana. Päivityksen aikaiset viat hoidetaan työkuorman omassa specissä (`concepts/workloads/pods/disruptions.md:127-130`).
- **Dokumentoitu:** `maxUnavailable` on suurin määrä Podeja, jotka saavat olla käyttökelvottomia päivityksen aikana. Prosenttiarvo pyöristetään alaspäin, ja oletus on 25 % (`concepts/workloads/controllers/deployment.md:1189-1194`).
- **Päätelmä:** 6 − 2 = 4. Päivitys sallii siis tilan, jossa käytettävissä on vain 4 replikaa, vaikka PDB vaatii viittä.

### 2. Solmun drain: PDB pätee, mutta ehdoin
- **Takuu:** Häätö sallitaan vain, jos sen jälkeen vähintään `minAvailable` valituista Podeista on käytettävissä. Häädettävää Podia ei lasketa mukaan (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:71-73`). Arvolla 5 häätöjä sallitaan niin kauan kuin jäljelle jää vähintään 5 [terveeksi](#) laskettua Podia (`tasks/run-application/configure-pdb.md:130-131`).
- **Takuu:** `kubectl drain` käyttää Eviction API:a. Hylätyt häätöpyynnöt yritetään uudelleen, kunnes Podit ovat poissa tai aikakatkaisu täyttyy (`concepts/workloads/pods/disruptions.md:107-117`).
- **Ehto:** "Terve" tarkoittaa Podia, jolla on ehto `Ready=True` (`tasks/run-application/configure-pdb.md:236-238`).
- **Päätelmä:** 6 replikalla ja `minAvailable: 5` -asetuksella vain 1 häätö on sallittu kerrallaan, ja silloinkin vain jos kaikki 6 ovat Ready. Jos solmulla on kaksi saman sovelluksen Podia, drain jää odottamaan, kunnes korvaava Pod on Ready.
- **Poikkeus:** Drain voi jumittua kokonaan, jos korvaavalle Podille ei löydy kapasiteettia. Silloin klusteriin on lisättävä solmu (`concepts/workloads/pods/disruptions.md:212-221`).
- **Poikkeus:** Kaikki vapaaehtoiset häiriöt eivät noudata PDB:tä. Esimerkiksi Deploymentin tai Podin poistaminen ohittaa sen (`concepts/workloads/pods/disruptions.md:61-64`). Ylläpitotyökalujen pitäisi käyttää Eviction API:a eikä poistaa Podeja suoraan (`concepts/workloads/pods/disruptions.md:107-109`).
- **Poikkeus:** Jos Podi kuuluu useamman PDB:n piiriin, Eviction API ei salli sen häätämistä (`tasks/run-application/configure-pdb.md:296-298`).
- **Päätelmä:** Rolling updaten aikana käyttökelvottomat Podit lasketaan budjettiin. Jos päivitys ja drain ovat käynnissä yhtä aikaa, drain todennäköisesti pysähtyy.

### 3. Odottamaton solmuvika: ei takuuta
- **Dokumentoitu:** PDB ei voi estää tahattomia häiriöitä, mutta ne lasketaan budjettiin (`concepts/workloads/pods/disruptions.md:124-125`). Laitteistovika, VM:n katoaminen, kernel panic, verkkopartitio ja resurssipulasta johtuva häätö ovat tahattomia häiriöitä (`concepts/workloads/pods/disruptions.md:26-34`).
- **Dokumentoitu:** PDB ei oikeasti takaa, että määritetty määrä Podeja on aina käynnissä. Solmu voi kaatua juuri silloin, kun Podeja on minimimäärä (`tasks/run-application/configure-pdb.md:148-155`).

## Mitä muuttaa tai varmistaa

**Dokumentoidut suositukset:**
1. **Hajauta Podit.** Käytä anti-affinityä solmujen tai räkkien välillä tai hajauta vyöhykkeille. Pyydä lisäksi riittävät resurssit (requests) (`concepts/workloads/pods/disruptions.md:69-79`).
2. **Varaa lisäkapasiteettia,** jotta Podit voidaan ajoittaa uudelleen heti (`tutorials/stateful-application/zookeeper.md:1151-1153`).
3. **Harkitse `unhealthyPodEvictionPolicy: AlwaysAllow` -asetusta,** jotta drain voi häätää huonosti käyttäytyviä Podeja. Oletus on `IfHealthyBudget`, jolloin drain odottaa Podien tervehtymistä (`concepts/workloads/pods/disruptions.md:132-135`, `tasks/run-application/configure-pdb.md:240-250`).
4. **Harkitse PDB:ssä `maxUnavailable`-kenttää `minAvailable`-kentän sijaan.** Se mukautuu automaattisesti, jos replikamäärä muuttuu (`tasks/run-application/configure-pdb.md:174-176`). Älä nosta `minAvailable`-arvoa kuuteen: se estää kaikki vapaaehtoiset häädöt, eikä drain silloin koskaan valmistu (`tasks/run-application/configure-pdb.md:157-161`).

**Päätelmät (ei suoraan dokumentoitu):**
- Jos viisi replikaa on oikea vaatimus päivityksen aikana, aseta Deploymentiin `maxUnavailable: 1`. Vaihtoehto on `maxUnavailable: 0` ja `maxSurge` ≥ 1. Molemmat eivät saa olla 0 (`concepts/workloads/controllers/deployment.md:1194`, `:1205-1206`).
- Jos viisi replikaa on kova vaatimus myös yhden solmun kaatuessa, tarvitset lisää replikoita. Esimerkiksi 7 replikaa, joista enintään 1–2 on samalla solmulla, sekä PDB-arvo, joka jättää sen jälkeen pelivaraa.
- Varmista, että PDB:n selektori vastaa täsmälleen Deploymentin selektoria eikä mene päällekkäin muiden PDB:iden kanssa (`tasks/run-application/configure-pdb.md:280-298`). Tarkista `kubectl get pdb` -komennolla, että ALLOWED DISRUPTIONS on 1 (`tasks/run-application/configure-pdb.md:194-213`).

## Puuttuvat tiedot
- `maxSurge`-arvo (oletus 25 %, eli 6 replikalla 2, koska pyöristetään ylöspäin). Se vaikuttaa siihen, kuinka nopeasti päivitys palauttaa kapasiteetin.
- Miten Podit jakautuvat solmuille ja vyöhykkeille, ja onko anti-affinity käytössä.
- Klusterin vapaa kapasiteetti korvaaville Podeille.
- Mitkä automaatiot aiheuttavat häiriöitä (autoscaler, solmupäivitykset) ja käyttävätkö ne Eviction API:a. Dokumentaation mukaan tämä pitää kysyä klusterin ylläpitäjältä tai palveluntarjoajalta (`concepts/workloads/pods/disruptions.md:56-58`, `:81-87`).
- Onko PDB:ssä `unhealthyPodEvictionPolicy` asetettu, ja tukeeko Kubernetes-versionne sitä (feature gate `PDBUnhealthyPodEvictionPolicy`).
- Onko 5 replikaa kova minimi vai tavoite. Tästä riippuu, riittääkö `maxUnavailable: 1` vai tarvitaanko lisää replikoita.