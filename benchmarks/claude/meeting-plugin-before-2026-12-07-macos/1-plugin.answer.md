**Lyhyt vastaus:** Ei takaa. PDB (`minAvailable: 5`) rajoittaa vain Eviction API:n kautta tehtäviä vapaaehtoisia häiriöitä, käytännössä siis drainia. Rolling updatea se ei rajoita, ja solmuvikoja se ei voi estää. Nykyisillä asetuksilla päivityksen aikana käytettävissä voi olla vain 4 replikaa.

## Tilanne skenaarioittain

### 1. Deploymentin rolling update (maxUnavailable 2): PDB ei suojaa

- **Dokumentoitu:** Rolling upgraden takia poistetut tai käyttökelvottomat Podit lasketaan budjettiin, mutta Deployment ja StatefulSet eivät ole PDB:n rajoittamia rolling upgradessa. Päivityksen aikaisten vikojen käsittely määritetään työkuorman omassa specissä (`concepts/workloads/pods/disruptions.md:133-136`).
- **Dokumentoitu:** `maxUnavailable` kertoo, montako Podia saa päivityksen aikana olla poissa käytöstä. Prosenttiarvo pyöristetään alaspäin, ja oletus on 25 %. Esimerkiksi arvolla 30 % vähintään 70 % halutuista Podeista on käytettävissä koko päivityksen ajan (`concepts/workloads/controllers/deployment.md:1189-1199`, `reference/kubernetes-api/workload-resources/deployment-v1.md:79-111`).
- **Päätelmä:** Kun replikoita on 6 ja `maxUnavailable` on 2, päivityksen aikana voi olla käytettävissä vain 4 Podia. Tämä alittaa PDB:n tavoitteen 5, eikä PDB estä sitä.

### 2. Solmun drain: PDB suojaa, kunhan ehdot täyttyvät

- **Dokumentoitu:** `kubectl drain` evictoi Podit Eviction API:n kautta. Jos eviction-pyyntö hylätään, työkalu yrittää uudelleen, kunnes Podit ovat poissa tai määritetty aikakatkaisu täyttyy. Esimerkki: kun `replicas: 5` ja PDB sallii 4 Podia, Eviction API sallii yhden vapaaehtoisen häiriön kerrallaan, ei kahta (`concepts/workloads/pods/disruptions.md:92-131`).
- **Päätelmä:** Teillä 6 − 5 = 1, joten drain evictoi korkeintaan yhden Podin kerrallaan. Jos yksi Pod on jo valmiiksi poissa käytöstä, esimerkiksi solmuvian takia, drain jää odottamaan.
- **Ehto:** Suoja koskee vain työkaluja, jotka käyttävät Eviction API:a. Podien tai Deploymentin suora poistaminen ohittaa PDB:n (`concepts/workloads/pods/disruptions.md:21-65`, varoitus osion lopussa; `:92-131`).
- **Ehto:** Oletuspolitiikka `IfHealthyBudget` sallii Running-tilassa olevan mutta ei-terveen Podin evictoinnin vain silloin, kun `currentHealthy ≥ desiredHealthy`. Siksi esimerkiksi `CrashLoopBackOff`-tilassa oleva tai Ready-ehtoa raportoimaton Pod voi estää drainin. Terveeksi lasketaan Pod, jonka `Ready=True`. Pending-, Succeeded- ja Failed-tilaiset Podit voidaan aina evictoida (`tasks/run-application/configure-pdb.md:242-278`, `reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:81-93`).
- **Poikkeus:** Scheduler kunnioittaa PDB:tä preemptiossa vain parhaansa mukaan. Matalamman prioriteetin Podeja voidaan poistaa PDB:stä huolimatta (`concepts/scheduling-eviction/pod-priority-preemption.md:230-238`).

### 3. Odottamaton solmuvika: ei takuuta

- **Dokumentoitu:** PDB ei voi estää tahattomia häiriöitä, mutta ne lasketaan budjettiin (`concepts/workloads/pods/disruptions.md:92-131`, osion loppu). Tahattomia häiriöitä ovat esimerkiksi laitevika, VM:n katoaminen, kernel panic, verkkopartitio ja resurssipulasta johtuva eviction (`:21-65`).
- **Dokumentoitu:** Budjetti ei oikeasti takaa, että määritetty määrä Podeja on aina ylhäällä. Jos solmu kaatuu, kun kokoelma on jo minimikoossa, käytettävien Podien määrä putoaa minimin alle (`tasks/run-application/configure-pdb.md:148-156`).

## Mitä muuttaa tai varmistaa

**Dokumentoidut suositukset:**
- Asettakaa PDB:hen `unhealthyPodEvictionPolicy: AlwaysAllow`, jotta drain ei jumiudu huonosti toimiviin Podeihin (`concepts/workloads/pods/disruptions.md:138-141`).
- Harkitkaa PDB:ssä `maxUnavailable`-kenttää `minAvailable`n sijaan. Se mukautuu automaattisesti, kun replikamäärä muuttuu (`tasks/run-application/configure-pdb.md:174-176`).
- Hajauttakaa replikat telineiden tai solmujen yli anti-affinityllä tai vyöhykkeiden yli. Varmistakaa myös resurssipyynnöt (`concepts/workloads/pods/disruptions.md:67-78`). Topology spread constraints on toinen keino hajauttaa Podeja (`concepts/scheduling-eviction/assign-pod-node.md:624-632`).
- Varatkaa kriittisille palveluille lisäkapasiteettia, jotta evictoidut Podit voidaan ajoittaa uudelleen heti (`tutorials/stateful-application/zookeeper.md:1150-1153`).
- Varoitus: jos `minAvailable` nostetaan replikamäärään (6/6), sallittuja vapaaehtoisia evictioneita on nolla ja drain ei valmistu koskaan (`tasks/run-application/configure-pdb.md:158-162`).

**Omat päätelmäni (ei suoraan dokumentoitu):**
- Jos haluatte vähintään 5 käytettävää replikaa päivitysten aikana, laskekaa Deploymentin `maxUnavailable` arvoon 1, tai arvoon 0 ja asettakaa `maxSurge` ≥ 1. Molemmat eivät voi olla 0.
- Jos 5 replikaa on ehdoton vaatimus myös yhden solmun vikaantuessa, nostakaa replikamäärää. Esimerkiksi 7 replikaa niin, että yhdellä solmulla on vain yksi Pod, kestää yhden solmuvian ja yhden samanaikaisen drain-evictionin.

## Puuttuvat tiedot

- Miten 6 Podia jakautuvat solmuille ja vyöhykkeille, eli montako replikaa yksi solmuvika vie.
- Deploymentin nykyinen `maxSurge`-arvo.
- Onko readiness probe kunnossa. PDB:n terveys perustuu Ready-ehtoon.
- Mitkä klusterin automaatiot (node autoscaler, palveluntarjoajan päivitykset) aiheuttavat vapaaehtoisia häiriöitä ja käyttävätkö ne Eviction API:a. Tämä pitää kysyä klusterin ylläpitäjältä tai palveluntarjoajalta (`concepts/workloads/pods/disruptions.md:21-65`, `:79-89`).
- Drainin aikakatkaisu ja onko Podeilla PriorityClass-asetuksia, jotka voivat altistaa preemptiolle.