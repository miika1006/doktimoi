Ei takaa. PodDisruptionBudget (PDB), jossa `minAvailable: 5`, rajoittaa vain Eviction API:n kautta tehtäviä vapaaehtoisia häätöjä. Kolmesta kysytystä tilanteesta se suojaa vain solmun drainia, eikä sitäkään ehdoitta.

## Tilanne kerrallaan (6 replikaa, `minAvailable: 5`, `maxUnavailable: 2`)

| Tilanne | Pitääkö PDB vähintään 5 käytettävissä? | Peruste |
|---|---|---|
| Rolling update | **Ei.** Deploymentin oma `maxUnavailable: 2` sallii, että käytettävissä on vain 6 − 2 = **4** podia. | Rolling updaten poistamat tai käyttökelvottomiksi tekemät podit lasketaan budjettiin, mutta PDB ei rajoita Deploymentia tai StatefulSetia päivityksen aikana. Päivitystä säädetään workload-resurssin omalla specillä (`docs/concepts/workloads/pods/disruptions.md:133-136`). `availableReplicas` pysyy välillä `replicas - maxUnavailable` … `replicas + maxSurge` (`docs/concepts/workloads/controllers/deployment.md:328-329`). Prosenttiarvot pyöristetään alaspäin (`deployment.md:1191-1194`). |
| Solmun drain (`kubectl drain`) | **Kyllä, ehdoin.** Häätö sallitaan vain, jos vähintään 5 tervettä podia jää jäljelle. Kun kaikki 6 ovat terveitä, voidaan häätää 1 kerrallaan. | `docs/tasks/run-application/configure-pdb.md:131-132`. Tervettä podia vastaa `Ready=True` (`configure-pdb.md:238-240`). Drain yrittää hylättyjä häätöjä uudelleen aikakatkaisuun asti (`disruptions.md:111-116`). Esimerkki laskusta: `disruptions.md:118-121`. |
| Odottamaton solmuvika | **Ei.** | Tahattomia häiriöitä PDB ei estä, mutta ne lasketaan budjettiin (`disruptions.md:130-131`). Budjetti ei oikeasti takaa, että määritetty määrä podeja on aina käynnissä. Jos solmu kaatuu, kun joukko on jo minimissä, käytettävissä olevia podeja jää alle rajan (`configure-pdb.md:148-155`). Solmuviat ja resurssipulasta johtuvat häädöt ovat tahattomia häiriöitä (`disruptions.md:26-34`). |

## Poikkeukset ja ehdot, jotka vaikuttavat päätökseen

- **Drain voi ohittaa PDB:n.** Podin tai Deploymentin suora poisto ohittaa PDB:n (`disruptions.md:62-65`). Sama pätee lippuun `kubectl drain --disable-eviction`, joka käyttää delete-kutsua häätöjen sijaan (`docs/reference/kubectl/generated/kubectl_drain/_index.md:73-76`). Jos API-palvelin ei tue häätöä, drain käyttää tavallista DELETE-kutsua (`kubectl_drain/_index.md:27`). Työkalujen pitäisi kutsua Eviction API:a (`disruptions.md:107-109`).
- **Häiriöt kasautuvat.** Jos päivitys tai solmuvika on jo pudottanut terveiden podien määrän alle 5:n, drain ei voi häätää terveitä podeja. Se jää odottamaan (`configure-pdb.md:246-247`). Esimerkki jumiutuvasta drainista: `disruptions.md:195-214`.
- **Oletuspolitiikka `IfHealthyBudget`.** Käynnissä olevan mutta ei-terveen podin saa häätää vain, jos `currentHealthy >= desiredHealthy`. `CrashLoopBackOff`-tilassa olevat podit tai podit, jotka eivät raportoi `Ready`-tilaa, voivat siksi estää drainin (`configure-pdb.md:249-264`).
- **Valitsin ja omistus.** Tavoitemäärä lasketaan omistavan resurssin `.spec.replicas`-kentästä (`disruptions.md:126-128`). Jos podiin osuu useampi PDB, Eviction API ei salli sen häätämistä lainkaan (`configure-pdb.md:297-299`).
- **Väärin asetettu PDB estää drainin kokonaan.** Jos `minAvailable` on sama kuin replikamäärä (tässä 6), drain ei koskaan valmistu (`configure-pdb.md:157-161`). Nykyinen arvo 5 ei tähän johda.

## Mitä kannattaa muuttaa tai varmistaa

1. **Jos 5 käytettävissä olevaa podia on oikeasti vaatimus myös päivityksen aikana:** aseta Deploymentiin `maxUnavailable: 1` (tai 0). `maxSurge` ei saa olla 0, jos `maxUnavailable` on 0 (`deployment.md:1194`, `1205`). Tällöin ylimääräisille podeille tarvitaan kapasiteettia (`deployment.md:1203-1211`).
2. **Varaudu solmuvikoihin hajauttamalla.** Dokumentaatio suosittelee replikointia, anti-affinityä ja hajauttamista vyöhykkeille sekä oikeita resurssipyyntöjä (`disruptions.md:69-79`). Kuusi podia ei auta, jos useampi niistä on samalla solmulla. Jos viisi podia pitää riittää vikatilanteessakin, replikoita tarvitaan enemmän kuin 6. Varsinainen kapasiteettilaskelma ei ole dokumentaatiossa.
3. **Suositus:** aseta `unhealthyPodEvictionPolicy: AlwaysAllow`, jotta drain ei jää kiinni rikkinäisiin podeihin (`disruptions.md:138-141`).
4. **Harkitse `maxUnavailable: 1` PDB:hen `minAvailable: 5`:n sijaan.** Se seuraa automaattisesti replikamäärän muutoksia (`configure-pdb.md:174-176`). Nykyinen kiinteä `minAvailable: 5` sallisi esimerkiksi 5 replikalla nolla häätöä.
5. **Varmista ylläpitokäytännöt.** Ylläpito- ja autoskaalaustyökalujen pitää käyttää Eviction API:a eikä `--disable-eviction`-lippua tai suoria poistoja. Selvitä ylläpitäjältä, mitkä automaattiset vapaaehtoiset häiriöt klusterissa ovat käytössä (`disruptions.md:58-60`, `81-89`).
6. **Tarkista tila.** `kubectl get poddisruptionbudgets` -komennon `ALLOWED DISRUPTIONS` pitäisi olla 1, kun kaikki 6 podia ovat terveitä (`configure-pdb.md:200-211`, `228-233`).

## Puuttuvat tiedot

- **Ratkaisua varten:** `maxSurge`-arvo (oletus 25 %, `deployment.md:1206`), podien sijoittelu solmuille ja vyöhykkeille, readiness-probejen toiminta, klusterin vapaa kapasiteetti sekä klusterissa käytetyt drain- ja autoskaalaustyökalut.
- **Paikallisesta dokumentaatiosta:** sivua `tasks/administer-cluster/safely-drain-node` ei ole, joten Eviction API:n tarkempi toiminta drainissa jää näiden lähteiden varaan.