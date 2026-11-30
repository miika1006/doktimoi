**Lyhyesti:** ei takaa. Dokumentaation mukaan PDB rajoittaa vain vapaaehtoisia häiriöitä, jotka kulkevat Eviction API:n kautta. Kolmesta tilanteestanne se suojaa käytännössä vain solmun drain-operaatiota. Rolling update sallii nykyisillä asetuksilla neljä käytettävissä olevaa replikaa, ja solmuvikaa PDB ei estä lainkaan.

## 1. Deploymentin rolling update (maxUnavailable = 2): ei takuuta viidestä

- **Dokumentoitu:** Deployment ja StatefulSet eivät ole PDB:n rajoittamia rolling updaten aikana. Päivityksen poistamat tai käytöstä pois olevat Podit lasketaan kyllä budjettiin. Päivityksen vikojen käsittely määritetään työkuorman omassa specissä (`concepts/workloads/pods/disruptions.md:133-136`).
- **Dokumentoitu:** `maxUnavailable` on niiden Podien enimmäismäärä, jotka voivat olla käytössä pois päivityksen aikana. Prosenttiarvo pyöristetään alaspäin, ja oletus on 25 %. Arvo ei voi olla 0, jos `maxSurge` on 0 (`concepts/workloads/controllers/deployment.md:1189-1199`; `reference/kubernetes-api/workload-resources/deployment-v1.md:79-111`).
- **Johtopäätös:** kuudella replikalla ja arvolla `maxUnavailable: 2` vain 6 − 2 = **4** replikaa on taattu käytettäviksi. PDB:n `minAvailable: 5` ei estä tätä.
- **Muutos:** aseta `maxUnavailable: 1`. Ehtona `maxSurge` ≥ 1, koska molemmat eivät voi olla 0. Tämä vastaa minAvailable 5 -tavoitetta päivityksen osalta.

## 2. Solmun drain: rajoitettu, mutta tietyin ehdoin

- **Dokumentoitu:** `kubectl drain` evictoi Podit Eviction API:n kautta. Hylätyt evict-pyynnöt yritetään uudelleen, kunnes Podit ovat poissa tai aikakatkaisu umpeutuu (`concepts/workloads/pods/disruptions.md:107-115`).
- **Dokumentoitu:** evict on sallittu vain, jos evictin jälkeen vähintään `minAvailable` Podia on yhä käytettävissä (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:57-79`). Esimerkissä budjetti, joka sallii yhden Podin alle tavoitteen, sallii yhden mutta ei kahta evictiä kerrallaan (`concepts/workloads/pods/disruptions.md:117-120`). Teidän tapauksessanne eli 6/5 tämä tarkoittaa yhtä evictiä kerrallaan.
- **Poikkeukset, joissa takuu ei päde:**
  - Podien tai Deploymentin suora poistaminen ohittaa PDB:n (`concepts/workloads/pods/disruptions.md:63-65`).
  - `kubectl drain --disable-eviction` käyttää poistoa evictin sijaan ja ohittaa PDB-tarkistuksen (`reference/kubectl/generated/kubectl_drain/_index.md:49-119`).
  - Klusterin ylläpitäjien ja palveluntarjoajien kuuluu käyttää Eviction API:a. Kyse on suosituksesta, ei pakotuksesta (`concepts/workloads/pods/disruptions.md:107-109`).
- **Sivuvaikutus:** jos yksikin replika on jo valmiiksi epäterve tai päivitys on kesken, budjetti on täynnä ja drain voi jumittua. Oletuspolitiikka `IfHealthyBudget` sallii Running-tilaisen mutta ei-Ready-Podin evictin vain, kun `currentHealthy` ≥ `desiredHealthy`. Tämä voi estää drainin esimerkiksi `CrashLoopBackOff`-tilanteissa (`tasks/run-application/configure-pdb.md:242-278`). "Healthy" tarkoittaa ehtoa `Ready=True` (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:81-93`).
- **Suositus:** käytä PDB:ssä asetusta `unhealthyPodEvictionPolicy: AlwaysAllow` (`concepts/workloads/pods/disruptions.md:138-141`).

## 3. Odottamaton solmuvika: ei takuuta

- **Dokumentoitu:** PDB ei voi estää tahattomia häiriöitä, mutta ne lasketaan budjettiin (`concepts/workloads/pods/disruptions.md:128-129`).
- **Dokumentoitu:** budjetti ei oikeasti takaa, että määritetty määrä Podeja on aina ylhäällä. Jos solmu kaatuu, kun Podeja on jo minimimäärä, käytettävissä olevien määrä laskee sen alle (`tasks/run-application/configure-pdb.md:148-156`).
- Tahattomia häiriöitä ovat esimerkiksi laitevika, VM:n poisto, kernel panic, verkon osittuminen ja node-pressure eviction (`concepts/workloads/pods/disruptions.md:21-34`).
- **Suositukset:** määritä resurssipyynnöt oikein ja levitä replikat räkkeihin anti-affinityllä tai vyöhykkeille (`concepts/workloads/pods/disruptions.md:67-79`). Muuten yksi solmuvika voi viedä useita replikoita kerralla.

## Mitä muuttaa tai varmistaa

1. Muuta Deploymentiin `maxUnavailable: 1` ja `maxSurge` ≥ 1.
2. Lisää PDB:hen `unhealthyPodEvictionPolicy: AlwaysAllow`.
3. Harkitse `minAvailable: 5` -asetuksen tilalle asetusta `maxUnavailable: 1`. Dokumentaatio suosittelee sitä, koska se mukautuu replikamäärän muutoksiin (`tasks/run-application/configure-pdb.md:174-176`). Huomaa, että jos replikoita olisi 5, `minAvailable: 5` estäisi kaikki evictit ja drain ei koskaan valmistuisi (`tasks/run-application/configure-pdb.md:157-161`).
4. Varmista, että PDB:n selector vastaa Deploymentin selectoria (`concepts/workloads/pods/disruptions.md:122-123`).
5. Varmista, että ylläpito ja automaatio, kuten autoscaler ja palveluntarjoajan päivitykset, käyttävät Eviction API:a eikä `--disable-eviction`-valintaa tai suoria poistoja (`concepts/workloads/pods/disruptions.md:81-89`).
6. Levitä replikat solmuille, räkkeihin ja vyöhykkeille.

## Puuttuva tieto

Kysymyksestä ei käy ilmi:

- nykyinen `maxSurge`
- miten replikat jakautuvat solmuille ja vyöhykkeille
- readiness probet ja `minReadySeconds`
- nykyinen `unhealthyPodEvictionPolicy`
- käyttääkö palveluntarjoajan automaatio Eviction API:a.

Lisäksi kun rolling update ja drain osuvat samaan aikaan, päivityksen poistamat Podit kuluttavat budjettia ja drain odottaa. Dokumentaatio ei kerro tästä tarkempaa ajoitusta.