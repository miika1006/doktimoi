**Lyhyt vastaus:** Ei. PDB, jossa `minAvailable: 5`, rajoittaa vain Eviction API:n kautta tehtyjä vapaaehtoisia häiriöitä. Se pitää viisi replikaa saatavilla solmun drainissa tietyin ehdoin. Rolling update -päivityksessä se ei pidä, koska Deployment ei noudata PDB:tä, ja `maxUnavailable: 2` sallii pudotuksen neljään. Odottamattomassa solmuviassa PDB ei takaa mitään.

## 1. Dokumentoidut takuut ja rajaukset

**Mitä PDB tekee**
- PDB rajoittaa vapaaehtoisten häiriöiden takia yhtä aikaa poissa olevien Podien määrää (`concepts/workloads/pods/disruptions.md:99-101`).
- `minAvailable`: eviction sallitaan vain, jos vähintään `minAvailable` valittua Podia on saatavilla evictionin jälkeen (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:71-73`).
- Dokumentaation esimerkki: Deploymentilla on 5 replikaa ja PDB sallii 4. Tällöin Eviction API sallii yhden häiriön kerrallaan, ei kahta (`concepts/workloads/pods/disruptions.md:118-121`). Teidän tapauksessanne 6 − 5 = 1 eviction kerrallaan, kun kaikki 6 ovat terveitä. Tämä on johdettu esimerkistä.
- Tavoiteltu Podien määrä lasketaan omistavan resurssin `.spec.replicas`-kentästä (`concepts/workloads/pods/disruptions.md:126-128`).

**Mitä PDB ei takaa**
- Dokumentaatio sanoo suoraan, ettei budjetti todella takaa määrää aina. Jos solmu kaatuu, kun kokoelma on jo budjetin minimissä, saatavilla olevien määrä putoaa sen alle. Budjetti suojaa vain vapaaehtoisilta evictioneilta (`tasks/run-application/configure-pdb.md:149-156`).
- PDB ei voi estää tahattomia häiriöitä, mutta ne lasketaan budjettiin (`concepts/workloads/pods/disruptions.md:130-131`).
- Kaikkia vapaaehtoisia häiriöitä PDB ei rajoita. Deploymentin tai Podien poistaminen ohittaa sen (`concepts/workloads/pods/disruptions.md:61-64`).

## 2. Tilannekohtaisesti

### a) Deploymentin rolling update: **ei takuuta**
- Rolling upgraden takia poistetut tai saatavilta poissa olevat Podit lasketaan budjettiin. Deployment ja StatefulSet eivät kuitenkaan ole PDB:n rajoittamia rolling upgradessa. Päivityksen aikaiset viat hallitaan työkuormaresurssin omassa specissä (`concepts/workloads/pods/disruptions.md:134-137`).
- `maxUnavailable` on päivityksen aikana saatavilta poissa olevien Podien enimmäismäärä. Prosenttiarvo pyöristetään alaspäin, ja oletus on 25 %. Arvo ei voi olla 0, jos `maxSurge` on 0 (`concepts/workloads/controllers/deployment.md:1191-1194`).
- `availableReplicas` pysyy välillä `replicas - maxUnavailable` … `replicas + maxSurge` (`concepts/workloads/controllers/deployment.md:328-329`). Teillä 6 − 2 = **4 saatavilla**, eli yksi alle tavoitteen. Tämä on johdettu kaavasta.
- Seuraus (päätelmä): rollout voi käyttää koko budjetin. Samaan aikaan ajettu drain jää silloin odottamaan, koska päivityksen Podit lasketaan budjettiin.

### b) Solmun drain: **kyllä, ehdoin**
- `kubectl drain` evictoi Podit Eviction API:n kautta. Hylätyt pyynnöt yritetään uudelleen, kunnes Podit ovat poissa tai aikakatkaisu täyttyy (`concepts/workloads/pods/disruptions.md:111-116`).
- Hallinnoijien ja palveluntarjoajien pitäisi käyttää Eviction API:a eikä poistaa Podeja suoraan (`concepts/workloads/pods/disruptions.md:107-109`).
- **Poikkeus:** jos API-palvelin ei tue evictionia, `drain` käyttää tavallista DELETEä (`reference/kubectl/generated/kubectl_drain/_index.md:27`). Silloin PDB ei suojaa.
- **Poikkeus:** oletuspolitiikka `IfHealthyBudget` sallii valmiustilaan ehtimättömän (ei vielä Ready) Running-Podin evictionin vain, jos sovellus ei ole häiriintynyt. Tämä voi jumittaa drainin, jos Podit ovat esimerkiksi `CrashLoopBackOff`-tilassa tai eivät raportoi `Ready`-tilaa (`tasks/run-application/configure-pdb.md:248-264`). `Pending`-, `Succeeded`- ja `Failed`-vaiheen Podit huomioidaan evictionissa aina (`tasks/run-application/configure-pdb.md:276-278`).
- Jos `minAvailable` olisi 6 eli sama kuin replikamäärä, drain ei koskaan valmistuisi (`tasks/run-application/configure-pdb.md:158-162`). Teidän arvollanne 5 tämä ei toteudu, mutta yksikin valmiustilaan ehtimätön replika vie budjetin nollaan (päätelmä).

### c) Odottamaton solmuvika: **ei takuuta**
- Laitteistovika, VM:n katoaminen, kernel panic, verkko-osio ja resurssipulasta johtuva eviction ovat tahattomia häiriöitä (`concepts/workloads/pods/disruptions.md:27-33`). PDB ei estä niitä (`:130-131`, `tasks/run-application/configure-pdb.md:149-156`).
- Päätelmä: jos samalla solmulla on useita replikoita, yksi vika voi pudottaa saatavilla olevien määrän alle viiden. Jos vika osuu käynnissä olevan drainin tai rolloutin aikaan, lasku voi olla vielä suurempi.

## 3. Mitä muuttaa tai varmistaa

**Dokumentoidut suositukset**
1. Hajauttakaa replikat telineille anti-affinityn avulla tai vyöhykkeille monivyöhykeklusterissa. Pyytäkää Podeille tarvittavat resurssit (`concepts/workloads/pods/disruptions.md:69-78`).
2. Harkitkaa `unhealthyPodEvictionPolicy: AlwaysAllow`, jotta drain ei jumitu virheellisesti toimiviin Podeihin (`concepts/workloads/pods/disruptions.md:139-141`). Sivuvaikutus: tulevat Podit eivät välttämättä ehdi muuttua terveiksi (`tasks/run-application/configure-pdb.md:266-271`). Kenttä on beta-tasoinen ja vaatii feature gaten `PDBUnhealthyPodEvictionPolicy`, joka on oletuksena päällä (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:93`).
3. Dokumentaatio suosittelee `maxUnavailable`-kenttää `minAvailable`-kentän sijaan, koska se mukautuu replikamäärän muutoksiin (`tasks/run-application/configure-pdb.md:174-176`).
4. Varaa kriittisille palveluille lisäkapasiteettia, jotta Podit voidaan ajoittaa uudelleen heti (`tutorials/stateful-application/zookeeper.md:1153`).
5. Varmistakaa, että kaikki drain- ja autoskaalaustyökalut käyttävät Eviction API:a (`concepts/workloads/pods/disruptions.md:107-109`). Selvittäkää ylläpitäjältä tai palveluntarjoajalta, mitkä vapaaehtoisten häiriöiden lähteet klusterissa ovat käytössä (`concepts/workloads/pods/disruptions.md:56-58`, `:81-86`).

**Johdetut muutokset (päätelmiä, ei suoria dokumenttilauseita)**
- Asettakaa Deploymentin `maxUnavailable: 1` tai `0` yhdessä `maxSurge` ≥ 1 kanssa. Silloin rollout pitää vähintään 6 − 1 = 5 replikaa saatavilla.
- Jos viiden replikan pitää kestää myös yhden solmun vika, kasvattakaa replikamäärää (esim. 7) ja hajauttakaa ne niin, ettei yksittäinen solmu kanna useampaa kuin ylimääräisiä replikoita.
- Välttäkää drainia käynnissä olevan rolloutin aikana.

## 4. Puuttuvat tiedot
- Miten replikat jakautuvat solmuille ja vyöhykkeille (affinity- tai spread-asetukset)
- Readiness-probejen määritys: "saatavilla" tarkoittaa `Ready=True`-tilaa (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:83`)
- `maxSurge`-arvo ja klusterin vapaa kapasiteetti uusille Podeille
- Tukeeko API-palvelin evictionia, ja millä työkaluilla ja aikakatkaisuilla drain ajetaan
- Klusterin automaattiset vapaaehtoisten häiriöiden lähteet (solmupäivitykset, autoskaalaus)