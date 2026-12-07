**Lyhyesti:** ei takaa. PDB, jossa `minAvailable: 5`, pitää viisi replikaa käytettävissä vain silloin, kun Podeja poistetaan Eviction API:n kautta, esimerkiksi `kubectl drain` -komennolla. Se ei rajoita Deploymentin rolling updatea eikä estä solmuvikoja. Kun `maxUnavailable` on 2, päivityksen aikana käytettävissä voi olla vain 4 replikaa.

## 1. Deploymentin rolling update – viittä replikaa ei taata

**Dokumentoitu:**
- Deploymentin pod-templaatin päivittäminen lasketaan vapaaehtoiseksi häiriöksi (`concepts/workloads/pods/disruptions.md:40-46`).
- Rolling updatessa poistetut tai käyttökelvottomat Podit lasketaan budjettiin, mutta PDB ei rajoita Deploymentia tai StatefulSetia rolling updaten aikana. Päivityksen virheiden käsittely määritetään workload-resurssin omassa specissä (`concepts/workloads/pods/disruptions.md:133-136`).
- `maxUnavailable` kertoo, montako Podia saa enintään olla käyttökelvottomana päivityksen aikana. Prosenttiarvosta absoluuttinen luku pyöristetään alaspäin. Oletusarvo on 25 %, eikä arvo voi olla 0, jos `maxSurge` on 0 (`concepts/workloads/controllers/deployment.md:1189-1199`).
- `availableReplicas` pysyy välillä `replicas - maxUnavailable` … `replicas + maxSurge` (`concepts/workloads/controllers/deployment.md:327-332`).

**Mitä tämä tarkoittaa teillä (oma päätelmä):** 6 − 2 = 4. Rollout saa siis laskea käytettävissä olevat replikat neljään, eikä PDB estä sitä.

**Muutettava:** aseta `maxUnavailable: 1`, jolloin alaraja on 6 − 1 = 5. Vaihtoehto on `maxUnavailable: 0` ja `maxSurge` vähintään 1 (`deployment.md:1203-1206`). Myös oletusarvo 25 % pyöristyy alaspäin yhteen Podiin, mutta arvo kannattaa asettaa näkyvästi.

## 2. Solmun drain – takuu pätee ehdoin

**Dokumentoitu takuu:**
- Kun `minAvailable` on 5, evictionit sallitaan vain, jos selectorin valitsemista Podeista jää vähintään 5 *healthy*-tilaan (`tasks/run-application/configure-pdb.md:131-132`).
- *Healthy* tarkoittaa, että Podin `Ready`-ehto on `True` (`configure-pdb.md:238-240`).
- `kubectl drain` käyttää Eviction API:a. Hylätyt pyynnöt yritetään uudelleen, kunnes Podit on lopetettu tai aikakatkaisu täyttyy (`disruptions.md:107-116`).

**Ehdot ja poikkeukset:**
- Kaikki vapaaehtoiset häiriöt eivät noudata PDB:tä. Deploymentin tai Podin suora poisto ohittaa sen (`disruptions.md:62-65`). Klusterin ylläpitäjän ja palveluntarjoajan työkalujen pitäisi käyttää Eviction API:a (`disruptions.md:107-109`).
- Kuudella replikalla vain yksi Pod voidaan evictata kerrallaan. Jos samalla solmulla on useampi Pod, drain pysähtyy, kunnes korvaava Pod on Ready. Jos klusterissa ei ole tilaa korvaavalle Podille, drain jää jumiin, kunnes solmuja lisätään (`disruptions.md:195-197`, `disruptions.md:205-224`).
- Päivityksen aikana käyttökelvottomat Podit kuluttavat samaa budjettia (`disruptions.md:133-134`). Päätelmä: jos rollout ja drain osuvat samaan aikaan, drain pysähtyy.
- Oletuspolitiikka `IfHealthyBudget` voi estää drainin, jos Podit ovat CrashLoopBackOff-tilassa tai eivät raportoi Ready-tilaa (`configure-pdb.md:252-262`). Pending-, Succeeded- ja Failed-vaiheessa olevat Podit voidaan aina evictata (`configure-pdb.md:276-278`).
- Jos `minAvailable` on yhtä suuri kuin replikamäärä, yhtäkään vapaaehtoista evictionia ei sallita, eikä drain koskaan valmistu (`configure-pdb.md:158-162`). Päätelmä: jos Deployment skaalataan viiteen replikaan, `minAvailable: 5` estää drainin kokonaan.

**Suositukset:**
- Dokumentaatio suosittelee asettamaan `unhealthyPodEvictionPolicy: AlwaysAllow`, jotta drain ei jää jumiin virheellisesti toimivien Podien takia (`disruptions.md:138-141`). Huomioita:
  - Kenttä on beta-tasoa. Sen feature gate `PDBUnhealthyPodEvictionPolicy` on oletuksena päällä (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:93`).
  - Hintana on, että päätelmänä vielä käynnistyvät Podit eivät välttämättä ehdi muuttua healthy-tilaan (`configure-pdb.md:264-273`).
- PDB:ssä `maxUnavailable` on suositeltavampi kuin `minAvailable`, koska se mukautuu replikamäärän muutoksiin (`configure-pdb.md:174-176`). Kuudella replikalla `maxUnavailable: 1` vastaa nykyistä asetusta (oma päätelmä).
- Kriittisille palveluille kannattaa varata ylimääräistä kapasiteettia, jotta Podit voidaan sijoittaa heti uudelleen (`tutorials/stateful-application/zookeeper.md:1150-1153`).

## 3. Odottamaton solmuvika – ei takuuta

**Dokumentoitu:**
- Laitteistovika, VM:n katoaminen, kernel panic, verkon osittuminen ja out-of-resources-eviction ovat tahattomia häiriöitä (`disruptions.md:26-34`).
- PDB ei voi estää tahattomia häiriöitä, mutta ne lasketaan budjettiin (`disruptions.md:130-131`).
- Budjetti ei oikeasti takaa, että määritetty määrä Podeja on aina ylhäällä. Jos solmu kaatuu, kun ollaan jo minimissä, käytettävissä olevien määrä putoaa sen alle (`configure-pdb.md:148-156`).

**Mitä tämä tarkoittaa (oma päätelmä):** jos yksi solmu kaatuu, menetätte kaikki sillä olevat replikat. Jos vika osuu drainin tai rolloutin aikaan, määrä voi pudota alle viiden. Replikat kannattaa jakaa eri solmuille. Pod anti-affinitya tai topology spread -rajoitteita ei käsitelty lähteissä, joita hain, joten en esitä niistä dokumentoituja yksityiskohtia.

## Toimenpidelista

1. Muuta Deploymentin `maxUnavailable` arvoon 1, tai käytä arvoja 0 ja `maxSurge` ≥ 1.
2. Harkitse PDB:hen `maxUnavailable: 1` arvon `minAvailable: 5` sijaan.
3. Lisää PDB:hen `unhealthyPodEvictionPolicy: AlwaysAllow`.
4. Varmista, että readiness probe kertoo Podin todellisen palvelukyvyn, koska PDB laskee vain Ready-tilassa olevat Podit.
5. Varmista, että klusterissa on vapaata kapasiteettia korvaaville Podeille.
6. Varmista, että ylläpitotyökalut ja autoscaler käyttävät Eviction API:a eivätkä poista Podeja suoraan.
7. Jaa replikat eri solmuille.

## Puuttuvat tiedot

- Miten Podit jakautuvat solmuille ja montako replikaa yhdellä solmulla voi olla.
- Deploymentin `maxSurge`-arvo.
- Klusterin vapaa kapasiteetti.
- Mitkä automaatiot aiheuttavat vapaaehtoisia häiriöitä (autoscaler, palveluntarjoajan päivitykset) ja käyttävätkö ne Eviction API:a.
- Vastaako PDB:n selector täsmälleen Deploymentin Podeja.
- Readiness-probejen määritys.
- Kubernetes-versio ja feature gatejen tila.