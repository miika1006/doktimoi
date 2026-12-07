**Lyhyt vastaus:** Ei takaa. PDB (`minAvailable: 5`) rajoittaa vain Eviction API:n kautta tehtäviä vapaaehtoisia häiriöitä, käytännössä siis solmun drainia. Rolling update ei noudata PDB:tä, ja nykyisellä `maxUnavailable: 2` -asetuksella käytettävissä voi olla vain 4 replikaa. Solmuvikaa PDB ei estä lainkaan.

## 1. Rolling update (`maxUnavailable: 2`)

**Dokumentoitu:**
- Rolling upgraden aikana poistetut tai käytettävissä olemattomat Podit lasketaan budjettiin. Deployment ja StatefulSet eivät kuitenkaan ole PDB:n rajoittamia rolling upgradessa. Vikojen käsittely päivityksen aikana määritetään työkuorman omassa specissä (`concepts/workloads/pods/disruptions.md:133-136`).
- `maxUnavailable` on päivityksen aikana käytettävissä olemattomien Podien enimmäismäärä. Oletusarvo on 25 %, ja prosenttiarvo pyöristetään alaspäin. Arvo ei voi olla 0, jos `maxSurge` on 0 (`concepts/workloads/controllers/deployment.md:1189-1197`).
- `availableReplicas` pysyy välillä `replicas - maxUnavailable` … `replicas + maxSurge`. Terminoituvia Podeja ei lasketa mukaan (`concepts/workloads/controllers/deployment.md:327-332`).

**Päätelmä:** 6 − 2 = 4. Päivityksen aikana käytettävissä voi olla vain 4 replikaa, ja PDB ei estä sitä. Jos haluatte pitää vähintään 5 replikaa myös päivityksessä, asettakaa `maxUnavailable: 1`. Vaihtoehtona on `maxUnavailable: 0` yhdessä `maxSurge` ≥ 1 -asetuksen kanssa (molemmat eivät voi olla 0, `deployment.md:1197`, `:1204`).

## 2. Solmun drain

**Dokumentoitu takuu ja sen ehdot:**
- `kubectl drain` käyttää Eviction API:a. Hylätyt eviction-pyynnöt yritetään uudelleen, kunnes Podit ovat poistuneet tai aikakatkaisu täyttyy (`disruptions.md:107-117`).
- Juuri teidän tapauksenne on dokumentoitu: "With a `minAvailable` of 5, evictions are allowed as long as they leave behind 5 or more healthy pods" (`tasks/run-application/configure-pdb.md:128-129`). Kuudella replikalla häädetään siis yksi Pod kerrallaan.
- Healthy tarkoittaa Podia, jonka ehto `Ready=True` on voimassa (`configure-pdb.md:236-240`). Readiness-tiedon pitää siis kuvata oikeasti käytettävyyttä.
- Tavoitemäärä lasketaan omistavan työkuorman `.spec.replicas`-arvosta `ownerReferences`-kentän kautta. Selectorin pitää olla sama kuin kontrollerilla (`disruptions.md:124-129`).

**Poikkeukset:**
- Kaikkia vapaaehtoisia häiriöitä PDB ei rajoita. Deploymentin tai Podin suora poisto ohittaa sen (`disruptions.md:62-65`). Ylläpidon työkalujen pitää käyttää Eviction API:a (`disruptions.md:103-105`).
- Jos `minAvailable` olisi sama kuin replikamäärä (6), drain ei koskaan valmistuisi (`configure-pdb.md:157-160`). Nykyinen 5 jättää liikkumavaraa yhden Podin verran.
- Kun ehtoa ei ole asetettu, oletus on `IfHealthyBudget`. Silloin `CrashLoopBackOff`-tilassa olevat tai Readyä raportoimattomat Podit voivat estää drainin (`configure-pdb.md:248-263`).

**Suositus:** dokumentaatio suosittelee `unhealthyPodEvictionPolicy: AlwaysAllow` -asetusta, jotta huonosti käyttäytyvät Podit voidaan häätää drainin aikana (`disruptions.md:138-141`, `configure-pdb.md:265-273`).

## 3. Odottamaton solmuvika

**Dokumentoitu:** PDB ei voi estää tahattomia häiriöitä, mutta ne lasketaan budjettiin (`disruptions.md:131-132`). Budjetti ei siis oikeasti takaa, että määritetty määrä Podeja on aina ylhäällä. Jos solmu kaatuu juuri kun kokoelma on minimikoossa, käytettävissä olevien määrä putoaa alle rajan (`configure-pdb.md:148-155`). Tahattomia häiriöitä ovat esimerkiksi laitevika, VM:n poisto, kernel panic, verkko-osio ja resurssipulasta johtuva eviction (`disruptions.md:26-34`).

**Suositukset tahattomiin häiriöihin:** pyytäkää riittävät resurssit (requests), replikoikaa sovellus ja hajauttakaa Podit eri solmuille tai vyöhykkeille anti-affinityllä (`disruptions.md:69-79`).

**Päätelmä:** jos samalla solmulla on useita replikoita, yksi solmuvika vie ne kaikki kerralla.

## Mitä muuttaa tai varmistaa

1. Laskekaa `maxUnavailable` arvoon 1, tai käyttäkää 0 ja `maxSurge` ≥ 1, jos 5 replikaa on vaatimus myös päivityksen aikana.
2. Lisätkää PDB:hen `unhealthyPodEvictionPolicy: AlwaysAllow`.
3. Varmistakaa, että Podit on hajautettu solmuille ja vyöhykkeille. Jos 5 replikaa pitää kestää myös yhden solmun vika, tarvitaan päätelmäni mukaan lisäkapasiteettia, esimerkiksi enemmän replikoita. Dokumentaatio ei anna tähän lukuarvoa.
4. Varmistakaa, että readiness probe kuvaa oikeaa käytettävyyttä ja että PDB:n selector vastaa Deploymentin selectoria.
5. Varmistakaa ylläpitäjältä tai palveluntarjoajalta, että heidän työkalunsa (esimerkiksi solmupäivitykset ja autoscaler) käyttävät Eviction API:a eivätkä poista Podeja suoraan (`disruptions.md:56-58`, `:81-87`).

**Puuttuvat tiedot:**
- `maxSurge`-arvonne
- Podien nykyinen sijoittelu solmuille ja vyöhykkeille
- Mitkä automaattiset vapaaehtoiset häiriöt klusterissanne on käytössä
- Kubernetes-versio: `unhealthyPodEvictionPolicy` on feature gaten (`PDBUnhealthyPodEvictionPolicy`) takana, eikä sen tilaa versiossanne ole tarkistettu (`configure-pdb.md:244`)