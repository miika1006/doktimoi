**Lyhyesti: ei takaa.** PDB, jossa `minAvailable: 5`, suojaa vain vapaaehtoisilta evictioneilta, jotka kulkevat Eviction API:n kautta. Deploymentin rolling update ei noudata PDB:tä. Odottamatonta solmuvikaa PDB ei voi estää. Nykyisellä `maxUnavailable: 2` -asetuksella saatavilla voi olla päivityksen aikana vain 4 replikaa.

## 1. Mitä dokumentaatio sanoo tilanne kerrallaan

| Tilanne | Pitääkö PDB vähintään 5 replikaa? | Peruste |
|---|---|---|
| **Rolling update** (`maxUnavailable: 2`) | **Ei.** Saatavilla voi olla 6 − 2 = **4** podia. | Rolling upgrade -päivityksessä poistetut tai käyttökelvottomat podit lasketaan budjettiin, mutta Deploymentia ja StatefulSetiä PDB ei rajoita. Päivityksen aikaiset viat säädetään workloadin omassa specissä (`concepts/workloads/pods/disruptions.md:133-136`). `maxUnavailable` on niiden podien enimmäismäärä, jotka saavat päivityksen aikana olla poissa käytöstä (`concepts/workloads/controllers/deployment.md:1191-1194`). |
| **Solmun drain** (`kubectl drain`) | **Kyllä, ehdoin.** Kun kaikki 6 podia ovat terveitä, sallittuja häiriöitä on 1. | Evictio sallitaan, jos sen jälkeen jää vähintään 5 tervettä podia (`tasks/run-application/configure-pdb.md:129-130`). Drain yrittää hylättyjä evictioita uudelleen, kunnes podit ovat poissa tai aikaraja täyttyy (`concepts/workloads/pods/disruptions.md:111-116`). |
| **Odottamaton solmuvika** | **Ei.** | PDB ei voi estää tahattomia häiriöitä, mutta ne lasketaan budjettiin (`concepts/workloads/pods/disruptions.md:130-131`). Erillinen huomautus sanoo suoraan, ettei budjetti oikeasti takaa podimäärää: solmu voi kaatua, kun joukko on jo minimikoossa, jolloin saatavilla olevien määrä putoaa alle rajan (`tasks/run-application/configure-pdb.md:148-155`). |

## 2. Dokumentoidut takuut

- PDB rajoittaa sitä, kuinka monta replikoidun sovelluksen podia voi olla yhtä aikaa alhaalla **vapaaehtoisten** häiriöiden vuoksi (`concepts/workloads/pods/disruptions.md:99-101`).
- `minAvailable: 5` sallii evictiot vain, jos selectorin valitsemista podeista jää vähintään 5 **tervettä** (`tasks/run-application/configure-pdb.md:129-130`; API-määritelmä `reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:71-73`).
- "Terve" tarkoittaa podia, jonka `Ready`-ehto on `True`. Määrää seurataan kentässä `.status.currentHealthy` (`tasks/run-application/configure-pdb.md:236-240`). Eli 5 *ajossa olevaa* podia ei vielä riitä, vaan niiden pitää olla Ready-tilassa.

## 3. Ehdot ja poikkeukset, jotka vaikuttavat päätökseen

- **Kaikki vapaaehtoiset häiriöt eivät noudata PDB:tä.** Deploymentin tai podien suora poistaminen ohittaa sen (`concepts/workloads/pods/disruptions.md:61-64`).
- **Drain noudattaa PDB:tä vain Eviction API:n kautta.** `kubectl drain` käyttää evictiota, jos API-palvelin tukee sitä, ja muuten tavallista DELETE-kutsua (`reference/kubectl/generated/kubectl_drain/_index.md:27`). Klusterin ylläpitäjien ja palveluntarjoajien työkalujen pitäisi kutsua Eviction API:a eikä poistaa podeja suoraan (`concepts/workloads/pods/disruptions.md:106-108`).
- **Drain voi jäädä jumiin.** Oletuspolitiikka `IfHealthyBudget` sallii vielä terveeksi tulemattoman podin evictoinnin vain, jos `currentHealthy` ≥ `desiredHealthy`. Siksi esimerkiksi `CrashLoopBackOff`-tilassa olevat podit voivat estää drainin (`tasks/run-application/configure-pdb.md:254-263`). Jos `minAvailable` asetettaisiin replikamäärään (6), evictiot olisivat kokonaan estetty eikä drain koskaan valmistuisi (`tasks/run-application/configure-pdb.md:157-160`).
- **Päättely, ei suora lainaus:** päivityksen aikana käyttökelvottomat podit kuluttavat budjettia (`disruptions.md:133-134`). Jos drain osuu samaan aikaan rolling updaten kanssa, sallittuja häiriöitä on todennäköisesti 0 ja drain odottaa.
- Myös PriorityClassien käyttö voi aiheuttaa sekä vapaaehtoisia että tahattomia häiriöitä (`concepts/workloads/pods/disruptions.md:86-88`).

## 4. Suositukset ja mitä kannattaa muuttaa

1. **Laske rolling updaten `maxUnavailable` arvoon 1, tai arvoon 0 ja aseta samalla `maxSurge` ≥ 1.** Arvo 0 ei ole sallittu, jos `maxSurge` on 0 (`deployment.md:1194`, `deployment.md:1204-1205`). Oletusarvot ovat `maxUnavailable` 25 % (pyöristys alaspäin) ja `maxSurge` 25 % (pyöristys ylöspäin) (`deployment.md:1193-1194`, `deployment.md:1205-1206`). *Päättely:* arvolla 1 saatavilla on vähintään 5 podia, arvolla 0 kaikki 6. Molemmissa oletetaan, ettei samaan aikaan tapahdu muita häiriöitä.
2. **Varaudu solmuvikoihin replikoinnilla ja hajauttamisella, koska PDB ei auta niissä.** Dokumentaatio suosittelee resurssipyyntöjä, replikointia ja hajauttamista anti-affinityllä tai vyöhykkeiden yli (`concepts/workloads/pods/disruptions.md:69-79`). *Päättely:* jos yhdellä solmulla on kaksi replikaa, sen kaatuminen pudottaa määrän neljään. Jos haluatte pysyä 5:ssä yhdenkin solmuvian aikana, replikoita tarvitaan enemmän (esim. 7) ja ne pitää hajauttaa eri solmuille.
3. **Harkitse `unhealthyPodEvictionPolicy: AlwaysAllow`.** Dokumentaatio suosittelee sitä, jotta väärin toimivat sovellukset saadaan evictoitua drainin aikana (`concepts/workloads/pods/disruptions.md:138-141`). Hinta on se, että häiriintyneen sovelluksen ajossa olevat podit eivät välttämättä ehdi tulla terveiksi (`tasks/run-application/configure-pdb.md:265-273`). Kenttä on beta-tasolla ja vaatii feature gaten `PDBUnhealthyPodEvictionPolicy`, joka on oletuksena päällä (`pod-disruption-budget-v1.md:93`).
4. **Varmistakaan:**
   - PDB:n selector vastaa Deploymentin podeja. policy/v1:ssä tyhjä selector valitsee nimiavaruuden kaikki podit (`configure-pdb.md:118-122`).
   - `kubectl get pdb` näyttää odotetut `ALLOWED DISRUPTIONS`- ja `currentHealthy`-arvot (`configure-pdb.md:185-234`).
   - Readiness kuvaa oikeasti palvelukykyä.
   - Ylläpitäjän ja palveluntarjoajan automaatio (solmupäivitykset, autoscaler) käyttää Eviction API:a (`disruptions.md:81-86`).

## 5. Puuttuvat tiedot

- Miten 6 replikaa jakautuvat solmuille ja vyöhykkeille.
- Nykyinen `maxSurge`-arvo.
- Mitä vapaaehtoisia häiriöitä klusterissa on automatisoitu ja käyttävätkö ne Eviction API:a. Tämän voi kertoa vain ylläpitäjä tai palveluntarjoaja (`disruptions.md:56-59`).
- Readiness-probejen määrittely.
- Käytetäänkö PriorityClasseja.
- Kubernetes-versio, josta riippuu `unhealthyPodEvictionPolicy`-kentän käytettävyys.