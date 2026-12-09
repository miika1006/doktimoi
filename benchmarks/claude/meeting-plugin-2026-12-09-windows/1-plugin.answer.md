**Vastaus: ei.** PDB, jossa `minAvailable: 5`, rajoittaa vain vapaaehtoisia häätöjä eli Eviction API -kutsuja. Se ei rajoita Deploymentin rolling updatea, eikä se estä solmuvikaa. Viiden replikan minimi on voimassa vain drainissa, ja silloinkin tietyin ehdoin.

## Tilanne kohta kohdalta

| Tilanne | Pitääkö PDB vähintään 5 replikaa saatavilla? | Peruste |
|---|---|---|
| Deploymentin rolling update (`maxUnavailable: 2`) | **Ei.** Deploymentia rajoittaa sen oma `maxUnavailable`. Kuudesta replikasta voi siis olla poissa kaksi, jolloin saatavilla on vähintään 4 (oma laskelma: 6 − 2). | `concepts/workloads/pods/disruptions.md:130-133`, `concepts/workloads/controllers/deployment.md:1189-1199` |
| `kubectl drain` | **Kyllä, ehdoin.** Häätö sallitaan vain, jos jäljelle jää vähintään 5 tervettä podia. Kun kaikki 6 ovat terveitä, yksi pod voidaan häätää kerrallaan. | `tasks/run-application/configure-pdb.md:131-132`, `concepts/workloads/pods/disruptions.md:113-117` |
| Odottamaton solmuvika | **Ei.** PDB ei estä tahattomia häiriöitä, mutta ne lasketaan budjettiin. | `concepts/workloads/pods/disruptions.md:127-128`, `tasks/run-application/configure-pdb.md:148-155` |

## Dokumentoidut takuut

- `minAvailable` sallii häädön vain, jos valitsimen podeista jää häädön jälkeen vähintään `minAvailable` saatavilla olevaa podia (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:71-73`).
- Esimerkki 1: kun `minAvailable` on 5, häädöt sallitaan niin kauan kuin jäljelle jää 5 tai enemmän tervettä podia (`tasks/run-application/configure-pdb.md:131-132`).
- Terve pod tarkoittaa podia, jolla on ehto `Ready=True` (`tasks/run-application/configure-pdb.md:237-241`).
- `kubectl drain` käyttää Eviction APIa ja yrittää hylättyjä häätöjä uudelleen, kunnes podit ovat poissa tai aikakatkaisu täyttyy (`concepts/workloads/pods/disruptions.md:105-111`).

## Ehdot ja poikkeukset

- **Rolling update:** päivityksen poistamat tai saatavuutensa menettäneet podit lasketaan budjettiin, mutta PDB ei rajoita Deploymentia tai StatefulSetiä päivityksen aikana (`concepts/workloads/pods/disruptions.md:130-133`).
  - `maxUnavailable` voi olla absoluuttinen luku tai prosenttiosuus. Prosentti pyöristetään alaspäin. Arvo ei voi olla 0, jos myös `maxSurge` on 0 (`concepts/workloads/controllers/deployment.md:1191-1194`).
- **Drain on pysyvä:**
  - Drain tekee tavallisen DELETEn, jos API-palvelin ei tue häätöä (`reference/kubectl/generated/kubectl_drain/_index.md:27`).
  - Kaikkia vapaaehtoisia häiriöitä PDB ei rajoita. Esimerkiksi Deploymentin tai podin poistaminen ohittaa sen (`concepts/workloads/pods/disruptions.md:61-64`).
- **Drain voi jumittua:**
  - Jos korvaavalle podille ei löydy resursseja, drain pysähtyy, ja ylläpitäjän on lisättävä klusteriin solmu (`concepts/workloads/pods/disruptions.md:210-221`).
  - Jos samaan aikaan on käynnissä rolling update ja terveitä podeja on 5 tai vähemmän, kaikki häädöt hylätään. Tämä on johdettu `minAvailable`-säännöstä, eikä dokumentaatio kuvaa juuri tätä tapausta.
  - Oletuskäytäntö `IfHealthyBudget` ei salli häätää ajossa olevia mutta vielä terveiksi tulemattomia podeja, jos sovellus on jo häiriintynyt. Siksi esimerkiksi `CrashLoopBackOff`-tilassa olevat podit voivat estää drainin (`tasks/run-application/configure-pdb.md:254-264`).
  - Podit vaiheissa `Pending`, `Succeeded` tai `Failed` voidaan aina häätää (`tasks/run-application/configure-pdb.md:275-277`).
- **Solmuvika:** dokumentaatio sanoo suoraan, ettei budjetti takaa minimiä. Jos solmu kaatuu, kun podeja on jo minimimäärä, saatavilla olevien määrä putoaa alle rajan (`tasks/run-application/configure-pdb.md:148-155`).
  - Jos samalla solmulla on useampi replika, ne kaikki menetetään kerralla. Tämä on oma päätelmäni.

## Dokumentoidut suositukset

- **Unhealthy Pod Eviction Policy:** PDB:lle suositellaan arvoa `AlwaysAllow`, jotta drain voi edetä, vaikka sovellus toimisi virheellisesti (`concepts/workloads/pods/disruptions.md:135-138`). Tämä vaatii ominaisuusportin `PDBUnhealthyPodEvictionPolicy` (`tasks/run-application/configure-pdb.md:243-245`).
- **`maxUnavailable` PDB:ssä:** suositellaan `minAvailable`n sijaan, koska se mukautuu automaattisesti replikamäärän muutoksiin (`tasks/run-application/configure-pdb.md:175-177`).
  - Huom: jos replikoita joskus skaalataan 5:een, `minAvailable: 5` tarkoittaa nollaa sallittua häätöä, eikä drain silloin valmistu koskaan (`tasks/run-application/configure-pdb.md:157-161`).
- **Tahattomat häiriöt:**
  - Määritä podeille resurssipyynnöt (requests).
  - Hajauta replikat eri telineisiin tai vyöhykkeille anti-affinityn avulla (`concepts/workloads/pods/disruptions.md:69-78`).
  - Varaa kriittisille palveluille ylimääräistä kapasiteettia (`tutorials/stateful-application/zookeeper.md:1150-1153`).

## Mitä muuttaa tai varmistaa

1. **Rolling update:** jos vähintään 5 replikaa vaaditaan myös päivityksen aikana, laske `maxUnavailable` arvoon 1. Toinen vaihtoehto on `maxUnavailable: 0` yhdessä `maxSurge` ≥ 1:n kanssa. Tämä on oma johtopäätökseni dokumentoiduista kentistä.
2. **Unhealthy Pod Eviction Policy:** harkitse PDB:hen asetusta `unhealthyPodEvictionPolicy: AlwaysAllow` ja tarkista, että ominaisuusportti on käytössä.
3. **Replikoiden sijoittelu:** varmista anti-affinityllä tai topology spreadilla, ettei solmuvika vie kahta tai useampaa replikaa kerralla. Jos yksi solmuvika saa pudottaa saatavilla olevien määrän korkeintaan 5:een, kullakin solmulla saa olla enintään yksi replika (oma päätelmä).
4. **Kapasiteetti drainiin:** klusterissa pitää olla vapaata kapasiteettia, jotta häädetyn podin korvaaja mahtuu ajoitettavaksi.
5. **Ylläpitäjän työkalut:** varmista, että ylläpitäjän ja palveluntarjoajan automaatio (solmupäivitykset, autoscaler) käyttää Eviction APIa eikä poista podeja suoraan (`concepts/workloads/pods/disruptions.md:80-87`, `102-104`).

## Puuttuvat tiedot

- Solmujen määrä ja se, miten replikat ovat jakautuneet solmuille ja vyöhykkeille.
- Klusterin vapaa kapasiteetti.
- Deploymentin `maxSurge`-arvo. Jos sitä ei ole asetettu, oletus on 25 % (`concepts/workloads/controllers/deployment.md:1203-1206`).
- Kubernetes-versio ja se, onko ominaisuusportti `PDBUnhealthyPodEvictionPolicy` käytössä.
- Mitä automaattisia vapaaehtoisia häiriöitä palveluntarjoaja tekee.
- Haetuista kohdista ei selvinnyt, tarkoittavatko Deploymentin "available" ja PDB:n "healthy" (`Ready`) samaa esimerkiksi silloin, kun `minReadySeconds` on asetettu.