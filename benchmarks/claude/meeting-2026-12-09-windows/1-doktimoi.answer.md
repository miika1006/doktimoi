**Lyhyt vastaus: ei kaikissa kolmessa tilanteessa.** PodDisruptionBudget (PDB) suojaa vain vapaaehtoisilta häiriöiltä, jotka kulkevat Eviction API:n kautta, eli käytännössä solmun drainilta. Deploymentin rolling update ei ole PDB:n rajoittama, eikä PDB voi estää solmuvikaa.

## 1. Mitä dokumentaatio takaa ja millä ehdoilla

| Tilanne | Pitääkö PDB vähintään 5 replikaa? | Peruste |
|---|---|---|
| **Solmun drain** (`kubectl drain`, Eviction API) | **Kyllä, ehdollisesti.** Eviction sallitaan vain, jos sen jälkeen jää vähintään 5 *healthy*-tilaista Podia. | `tasks/run-application/configure-pdb.md:132-133`, `reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:70-72`, `concepts/workloads/pods/disruptions.md:107-116` |
| **Deploymentin rolling update** | **Ei.** Päivityksessä poistuvat Podit lasketaan budjettiin, mutta PDB ei rajoita Deploymentia tai StatefulSetia. Rajan asettaa työkuorman oma spec. | `concepts/workloads/pods/disruptions.md:133-136` |
| **Odottamaton solmuvika** | **Ei.** PDB ei voi estää tahattomia häiriöitä, mutta ne lasketaan budjettiin. | `concepts/workloads/pods/disruptions.md:26-34`, `:130-131`, `tasks/run-application/configure-pdb.md:149-156` |

**Ehdot ja poikkeukset, jotka vaikuttavat päätökseen:**
- **"Healthy" tarkoittaa Readyä.** Pod lasketaan käytettäväksi vain, jos sillä on ehto `type="Ready"`, `status="True"` (`configure-pdb.md:238-240`). Viisi käynnissä olevaa mutta ei-Ready-tilaista Podia ei täytä budjettia.
- **Suora poisto ohittaa PDB:n.** Podien tai Deploymentin poistaminen ei kulje budjetin kautta (`disruptions.md:62-65`). Suoja koskee vain työkaluja, jotka kutsuvat Eviction API:a (`disruptions.md:107-109`).
- **Drain voi epäonnistua aikakatkaisuun.** `kubectl drain` yrittää hylättyjä evictioneita uudelleen, kunnes Podit ovat poissa tai määritetty aikakatkaisu täyttyy (`disruptions.md:111-116`).
- **Oletuskäytäntö voi jumittaa drainin.** Oletus on `IfHealthyBudget`. Silloin käynnissä olevan mutta ei-healthy-tilaisen Podin saa evictata vain, jos sovellus ei ole jo häiriintynyt. Esimerkiksi `CrashLoopBackOff`-tilaiset tai Ready-ehtoa raportoimattomat Podit voivat estää drainin (`configure-pdb.md:244-264`).
- **Vika ei ole PDB:n hallinnassa.** Jos solmu kaatuu juuri, kun käytettävissä on minimimäärä, käytettävien Podien määrä putoaa budjetin alle (`configure-pdb.md:149-156`).

## 2. Mitä teidän luvuistanne seuraa (päättelyä, ei suoraan dokumentoitua)

- **Rolling update:** `maxUnavailable: 2` sallii vanhan ReplicaSetin skaalautua heti pienemmäksi niin, että käytettävissä on vähintään haluttu määrä miinus `maxUnavailable` (`deployment.md:1191-1199`). Kuudella replikalla tämä tarkoittaa **vähintään neljää** replikaa, ei viittä. PDB ei estä tätä.
- **Drain:** 6 − 5 = 1, joten PDB sallii **yhden** eviction kerrallaan. Dokumentaation vastaava esimerkki on `disruptions.md:118-121`.
- **Jos yksi Pod on jo poissa** (vika, päivitys käynnissä tai Pod ei ole Ready), budjetti on käytetty. Silloin drain ei etene ennen kuin Pod on taas healthy, tai kunnes drainin aikakatkaisu täyttyy.
- **Solmuvika:** jos samalla solmulla on useita replikoita, yksi solmuvika voi pudottaa käytettävien määrän suoraan alle viiden.

## 3. Mitä muuttaa tai varmistaa

**Dokumentoidut suositukset:**
1. **Aseta PDB:hen `unhealthyPodEvictionPolicy: AlwaysAllow`.** Silloin huonosti toimivat Podit eivät estä drainia (`disruptions.md:138-141`). Kenttä on beta-tasoinen ja vaatii feature gaten `PDBUnhealthyPodEvictionPolicy`, joka on oletuksena päällä (`pod-disruption-budget-v1.md:81-93`).
2. **Harkitse PDB:ssä `maxUnavailable`-kenttää `minAvailable`-kentän sijaan.** Se mukautuu automaattisesti replikamäärän muutoksiin (`configure-pdb.md:174-176`). Kuudella replikalla `maxUnavailable: 1` vastaa nykyistä `minAvailable: 5` -asetusta.
3. **Hajauta replikat solmuille, telineisiin tai vyöhykkeisiin anti-affinityn avulla ja varmista resurssipyynnöt.** Ne ovat dokumentoidut keinot tahattomia häiriöitä vastaan (`disruptions.md:67-79`).
4. **Varaa lisäkapasiteettia**, jotta Podit voidaan ajoittaa heti uudelleen (`tutorials/stateful-application/zookeeper.md:1150-1153`).
5. **Älä aseta budjettia nollaan.** Jos `minAvailable` on sama kuin replikamäärä (6), vapaaehtoisia evictioneita ei sallita, eikä drain koskaan valmistu (`configure-pdb.md:158-162`).

**Oma johtopäätös (päättelyä):**
- Jos tavoite on vähintään viisi replikaa myös päivityksen aikana, aseta Deploymentiin `maxUnavailable: 1`, tai `0` ja `maxSurge` vähintään 1. Arvo ei saa olla 0, jos myös `maxSurge` on 0 (`deployment.md:1191-1194`).
- Jos viisi on ehdoton minimi myös solmuvian aikana, replikoita tarvitaan enemmän kuin kuusi, ja ne on hajautettava niin, ettei yksi vika vie niitä useampaa kuin ylimääräisten replikoiden verran.

## 4. Puuttuvat tiedot

- **`maxSurge`-arvo:** sitä ei kerrottu, ja se vaikuttaa päivityksen aikaiseen kapasiteettiin.
- **Podien sijoittelu:** montako replikaa on samalla solmulla tai vyöhykkeellä, ja onko anti-affinity tai topology spread käytössä.
- **Readiness-probet:** onko ne määritetty niin, että Ready vastaa todellista palvelukykyä.
- **Klusterin automaatio:** käyttävätkö palveluntarjoajan tai klusterin työkalut (solmupäivitykset, autoscaler) Eviction API:a vai poistavatko ne Podeja suoraan (`disruptions.md:58-60`, `:81-86`).
- **Drainin aikakatkaisu** ja Kubernetes-versio sekä se, onko feature gate `PDBUnhealthyPodEvictionPolicy` päällä.
- **Aiheuttavatko PriorityClassit preemptiota**, joka on myös häiriön lähde (`disruptions.md:86-88`).