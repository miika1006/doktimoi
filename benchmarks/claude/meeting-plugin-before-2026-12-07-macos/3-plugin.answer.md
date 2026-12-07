**Lyhyesti:** Ei takaa. PDB rajoittaa vain vapaaehtoisia evictioneita, eli käytännössä Eviction API:n kautta tehtävää drainia. Rolling update -päivitys ei noudata PDB:tä, eikä PDB voi estää solmuvikaa. Kun `maxUnavailable: 2` ja replikoita on 6, päivityksen aikana käytettävissä voi olla vain neljä replikaa.

## Tilanne kolmessa tapauksessa

| Tilanne | Pitääkö PDB (minAvailable 5) vähintään viisi replikaa käytettävissä? | Peruste |
|---|---|---|
| Deploymentin rolling update | **Ei.** Deployment ei noudata PDB:tä, ja `maxUnavailable: 2` sallii tilan, jossa käytettävissä on 6 − 2 = 4 replikaa. | `concepts/workloads/pods/disruptions.md:133-136`, `concepts/workloads/controllers/deployment.md:1191-1199` |
| Solmun drain (`kubectl drain`, Eviction API) | **Kyllä, ehdoin.** Eviction sallitaan vain, jos sen jälkeen jää vähintään viisi. Käytännössä podeja evictoidaan siis yksi kerrallaan. | `reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:71-73`, `concepts/workloads/pods/disruptions.md:111-121` |
| Odottamaton solmuvika | **Ei.** | `tasks/run-application/configure-pdb.md:149-156`, `concepts/workloads/pods/disruptions.md:130-131` |

## Mitä dokumentaatio takaa

- **Eviction-ehto:** eviction sallitaan, jos vähintään `minAvailable` valituista podeista on käytettävissä evictionin jälkeen (`pod-disruption-budget-v1.md:71-73`).
- **Eviction API:n käytös:** API sallii vapaaehtoiset häiriöt vain budjetin rajoissa. Dokumentaation esimerkissä on 5 replikaa ja PDB, joka sallii 4: kerrallaan voi poistua yksi pod mutta ei kahta (`disruptions.md:118-121`).
- **Drainin uudelleenyritykset:** `kubectl drain` yrittää hylättyjä evictioneita uudelleen, kunnes podit on lopetettu tai aikakatkaisu täyttyy (`disruptions.md:111-116`).

## Mitä dokumentaatio ei takaa (poikkeukset)

1. **PDB ei ole ehdoton takuu.** Dokumentaatio sanoo suoraan, ettei budjetti takaa podien määrää. Jos solmu kaatuu, kun podeja on jo minimimäärä, käytettävissä olevien määrä putoaa sen alle. PDB suojaa vain vapaaehtoisilta evictioneilta (`configure-pdb.md:149-156`).
2. **Tahattomia häiriöitä PDB ei estä, mutta ne lasketaan budjettiin** (`disruptions.md:130-131`). Tahattomia häiriöitä ovat esimerkiksi laitevika, VM:n katoaminen, kernel panic, verkon osittuminen ja node-pressure eviction (`disruptions.md:26-34`).
3. **Rolling update:** päivityksen takia poistetut tai käyttämättömät podit lasketaan budjettiin, mutta Deployment ja StatefulSet eivät noudata PDB:tä päivityksessä. Päivityksen aikaisten vikojen käsittely määritellään työkuorman omassa specissä (`disruptions.md:133-136`).
4. **Kaikkia vapaaehtoisia häiriöitä PDB ei rajoita.** Deploymentin tai podin poistaminen ohittaa sen (`disruptions.md:61-63`). Myös `kubectl drain --disable-eviction` poistaa podit deletellä ja ohittaa PDB-tarkistuksen (`reference/kubectl/generated/kubectl_drain/_index.md:72-76`).
5. **Oletuspolitiikka voi jumittaa drainin.** Oletus on `IfHealthyBudget`. Silloin Running-tilassa oleva mutta vielä terve-ei-oleva pod voidaan evictoida vain, jos sovellus ei ole jo häiriintynyt. Tämä voi jumittaa drainin esimerkiksi `CrashLoopBackOff`-tilassa (`configure-pdb.md:248-263`). Pending-, Succeeded- ja Failed-tilaiset podit voidaan evictoida aina (`configure-pdb.md:276-278`).

**Päättely, ei suoraan dokumentoitu:** koska häiriöt lasketaan budjettiin, yksikin käyttämätön replika (päivityksen tai solmuvian takia) tekee sallittujen evictionien määräksi nollan. Silloin drain pysähtyy ja yrittää uudelleen, kunnes podeja on taas vähintään kuusi tervettä tai aikakatkaisu täyttyy.

## Mitä kannattaa muuttaa tai varmistaa

**Dokumentoituja suosituksia ja vaihtoehtoja:**
- **Päivitys:** jos vähintään viisi pitää säilyä päivityksen aikana, laske Deploymentin `maxUnavailable` arvoon 1. Toinen vaihtoehto on `maxUnavailable: 0` ja `maxSurge` ≥ 1, koska molemmat eivät voi olla nollia (`deployment.md:1191-1210`). Oletus on 25 %, ja prosenttiarvo pyöristetään alaspäin (`deployment.md:1193-1194`).
- **PDB:n muoto:** dokumentaatio suosittaa `maxUnavailable`-muotoa (tässä 1), koska se mukautuu automaattisesti replikamäärän muutoksiin (`configure-pdb.md:174-176`). Nykyinen `minAvailable: 5` ei mukaudu, jos replikoita skaalataan.
- **Unhealthy Pod Eviction Policy:** dokumentaatio suosittaa arvoa `AlwaysAllow`, jotta drain ei jää jumiin huonosti käyttäytyvien podien takia (`disruptions.md:138-141`). Hinta on se, että häiriintyneen sovelluksen podit eivät välttämättä ehdi tulla terveiksi (`configure-pdb.md:265-274`).
- **Solmuvikoihin varautuminen:** pyydä podeille tarvittavat resurssit ja hajauta replikat räkkeihin anti-affinityllä tai vyöhykkeille (`disruptions.md:69-79`).
- **Drain-työkalut:** varmista, että klusterin ylläpito ja automaatio käyttävät Eviction API:a eivätkä poista podeja suoraan (`disruptions.md:107-109`). Selvitä myös, mitä automaattisia vapaaehtoisia häiriöitä palveluntarjoaja tai autoscaler aiheuttaa (`disruptions.md:58-60`, `disruptions.md:81-89`).

**Päättely:** jos tavoite on vähintään viisi replikaa myös yhden solmun kaatuessa, kuusi replikaa riittää vain, jos kullakin solmulla on enintään yksi pod. Silloinkin samanaikainen drain ja solmuvika veisi määrän alle viiden. Lisämarginaali vaatii enemmän replikoita.

## Puuttuvat tiedot

- Miten kuusi podia jakautuvat solmuille ja vyöhykkeille (anti-affinity tai topology spread).
- Deploymentin `maxSurge`-arvo.
- Mitä palaverissa tarkoitettiin sanalla "käytettävissä": Ready-tilaa vai `minReadySeconds`-ehtoa. Readiness probejen asetuksia en tarkistanut.
- Ajetaanko drain Eviction API:lla, ja mikä on sen aikakatkaisu.
- Mitä automaattisia vapaaehtoisia häiriöitä klusterissa on käytössä.
- Onko PDB:hen asetettu `unhealthyPodEvictionPolicy`.