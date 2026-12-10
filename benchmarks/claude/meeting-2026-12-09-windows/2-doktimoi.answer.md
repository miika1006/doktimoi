Lyhyesti: **ei takaa.** PDB, jossa `minAvailable: 5`, rajoittaa vain Eviction API:n kautta tehtäviä vapaaehtoisia häiriöitä. Dokumentaation mukaan se toimii näistä kolmesta tilanteesta vain drainissa, ja siinäkin vain tietyin ehdoin.

## 1. Deploymentin rolling update: PDB ei rajoita

- **Dokumentoitu:** Rolling updaten takia poistetut tai käyttökelvottomat Podit lasketaan budjettiin, mutta PDB ei rajoita Deploymentia tai StatefulSetia rolling updaten aikana. Vikojen käsittely päivityksen aikana määritetään työkuorman omassa specissä. `concepts/workloads/pods/disruptions.md:133-136`
- **Dokumentoitu takuu:** Deployment pitää käytettävissä vähintään halutun määrän miinus `maxUnavailable`. Esimerkiksi arvolla 30 % vähintään 70 % Podeista on käytettävissä koko päivityksen ajan. `concepts/workloads/controllers/deployment.md:1189-1199`
- **Laskettu tähän tapaukseen (päättely):** 6 − 2 = **4 käytettävissä olevaa Podia**. Viittä ei siis taata päivityksen aikana.
- **Ehto:** `maxUnavailable` ei voi olla 0, jos `maxSurge` on 0. Molempien oletusarvo on 25 %. `maxUnavailable`-prosentti pyöristetään alas ja `maxSurge`-prosentti ylös. `reference/kubernetes-api/workload-resources/deployment-v1.md:99-108`

## 2. Solmun drain: PDB rajoittaa, mutta ehdoin

- **Dokumentoitu:** Häätö sallitaan vain, jos vähintään `minAvailable` valituista Podeista on käytettävissä häädön jälkeenkin. `reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:71-73`
- Kokonaisluku tarkoittaa Podien määrää, joiden on aina oltava käytettävissä myös häiriön aikana. `tasks/run-application/configure-pdb.md:89-91`
- **Päättely:** Kuudesta replikasta voidaan häätää kerrallaan vain yksi, ja vain silloin, kun kaikki kuusi ovat käytettävissä. Vastaava esimerkki: 5 replikaa ja PDB, joka sallii 4 → yksi häätö kerrallaan, ei kahta. `concepts/workloads/pods/disruptions.md:117-120`
- **Dokumentoitu menettely:** `kubectl drain` yrittää hylättyjä häätöjä uudelleen, kunnes Podit ovat päättyneet tai aikakatkaisu täyttyy. `concepts/workloads/pods/disruptions.md:111-116`

**Poikkeukset, joissa PDB:tä ei noudateta tai drain jumittuu:**

- Jos API-palvelin ei tue evictionia, drain poistaa Podit tavallisella DELETE-kutsulla. `reference/kubectl/generated/kubectl_drain/_index.md:27`
- `--disable-eviction` ohittaa PDB-tarkistuksen. `reference/kubectl/generated/kubectl_drain/_index.md:73-78`
- Deploymentin tai Podin suora poistaminen ohittaa PDB:n. `concepts/workloads/pods/disruptions.md:61-64`
- Jos korvaavalle Podille ei ole kapasiteettia, drain jää jumiin, kunnes klusteriin lisätään solmu. `concepts/workloads/pods/disruptions.md:206-218`
- Jos `minAvailable` on yhtä suuri kuin replikamäärä, eli tässä 6, drain ei koskaan valmistu. `tasks/run-application/configure-pdb.md:157-162`
- Oletuspolitiikalla `IfHealthyBudget` epäterveet Podit, esimerkiksi `CrashLoopBackOff`-tilassa olevat, voivat estää drainin. `tasks/run-application/configure-pdb.md:254-262`

## 3. Odottamaton solmuvika: ei takuuta

- **Dokumentoitu:** PDB ei voi estää tahattomia häiriöitä, mutta ne lasketaan budjettiin. `concepts/workloads/pods/disruptions.md:130-131`
- Budjetti ei oikeasti takaa, että määritetty määrä Podeja on aina käynnissä. Jos solmu kaatuu, kun Podeja on jo minimimäärä, käytettävissä olevien määrä laskee sen alle. `tasks/run-application/configure-pdb.md:148-156`
- Tahattomia häiriöitä ovat muun muassa laitevika, VM:n katoaminen, kernel panic, verkon osittuminen ja node-pressure eviction. `concepts/workloads/pods/disruptions.md:27-33`

**Yhdistelmävaikutus (päättely):** Kun päivitys tai solmuvika on pudottanut käytettävissä olevien määrän alle kuuden, budjetti on jo käytetty. Silloin draineissa ei sallita yhtään häätöä, ennen kuin kaikki kuusi ovat taas käytettävissä.

## Mitä muuttaa tai varmistaa

**Dokumentoidut suositukset:**
1. Aseta PDB:hen `unhealthyPodEvictionPolicy: AlwaysAllow`, jotta epäterveet Podit eivät estä drainia. `concepts/workloads/pods/disruptions.md:138-141`
   - Kenttä on beta-tasoa ja edellyttää feature gatea `PDBUnhealthyPodEvictionPolicy`, joka on oletuksena päällä. `reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:93`
2. Harkitse `minAvailable`-arvon sijaan PDB:n `maxUnavailable`-kenttää. Se mukautuu automaattisesti replikamäärän muutoksiin. `tasks/run-application/configure-pdb.md:174-176`
3. Varaa kriittisille palveluille lisäkapasiteettia, jotta korvaavat Podit voidaan ajastaa heti. `tutorials/stateful-application/zookeeper.md:1150-1153`
4. Varmista, että drain-työkalut ja palveluntarjoajan automaatio käyttävät Eviction API:a eivätkä poista Podeja suoraan. `concepts/workloads/pods/disruptions.md:107-109`

**Päättelyyn perustuvat muutokset:**
5. Jos vähintään viisi replikaa on vaatimus myös päivityksen aikana, muuta Deploymentin `maxUnavailable` arvoon 1 tai 0. Varmista samalla, että `maxSurge` on suurempi kuin 0.
6. Solmuvikaa vastaan PDB ei auta. Ainoat keinot ovat lisää replikoita ja Podien hajauttaminen eri solmuille. Hajautusohjeita, kuten topology spread tai anti-affinity, en hakenut tähän vastaukseen.

## Puuttuvat tiedot

- `maxSurge`-arvo
- Solmujen määrä ja se, miten Podit jakautuvat niille. Tästä riippuu, montako Podia yksi solmuvika vie.
- Klusterin vapaa kapasiteetti korvaaville Podeille
- Kubernetes-versio ja se, onko `PDBUnhealthyPodEvictionPolicy` käytössä
- Mitkä työkalut tekevät drainit ja käyttävätkö ne Eviction API:a
- Readiness-probejen määritys. Käytettävissä oleva Pod tarkoittaa `Ready`-tilaista Podia. `reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:83`