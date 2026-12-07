**Lyhyesti:** ei takaa. PDB (`minAvailable: 5`) rajoittaa vain vapaaehtoisia häiriöitä, jotka kulkevat Eviction API:n kautta. Siksi se suojaa käytännössä vain drain-tilanteessa. Rolling update ei ole PDB:n rajoittama, ja asetuksella `maxUnavailable: 2` käytettävissä voi olla vain 4 replikaa. Odottamatonta solmuvikaa PDB ei estä lainkaan.

Polut ovat suhteessa hakemistoon `docs/`.

## 1. Deploymentin rolling update – ei takuuta viidestä

**Mitä dokumentaatio sanoo:**
- Rolling updaten aikana poistetut tai käytöstä poissa olevat Podit lasketaan budjettiin, mutta Deployment ja StatefulSet eivät ole PDB:n rajoittamia rolling updatessa. Päivityksen virheiden käsittely määritetään itse työkuormaresurssissa (`concepts/workloads/pods/disruptions.md:133-136`).
- Rolling update pitää `availableReplicas`-arvon välillä `replicas - maxUnavailable` ja `replicas + maxSurge` (`concepts/workloads/controllers/deployment.md:328-331`).
- Teillä tämä tarkoittaa, että käytettävissä on vähintään 6 − 2 = **4 replikaa**, ei 5.
- Terminating-tilassa olevia Podeja ei lasketa käytettäviksi. Siksi resurssien kulutus voi ylittää rajan `replicas + maxSurge`, kunnes `terminationGracePeriodSeconds` on kulunut (`deployment.md:328-331`).

**Ehdot:**
- `maxUnavailable` voi olla absoluuttinen luku tai prosentti. Prosentti pyöristetään alaspäin, ja oletus on 25 %. Arvo ei saa olla 0, jos `maxSurge` on 0 (`deployment.md:1191-1194`).
- `maxSurge` pyöristetään ylöspäin, ja oletus on 25 % (`deployment.md:1203-1206`). Jos ette ole asettaneet sitä, 6 replikalla se olisi 2. Tämä on oma laskelmani.
- Pod on käytettävissä vasta, kun se on ollut valmiina `minReadySeconds` sekuntia (oletus 0) (`deployment.md:1325-1328`).

## 2. Solmun drain – suojattu, mutta ehdoin

**Mitä dokumentaatio sanoo:**
- `minAvailable` sallii evictionin vain, jos valitsimen Podeista vähintään `minAvailable` on käytettävissä evictionin jälkeen (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:72`).
- Esimerkki samalla arvolla 5: evictionit sallitaan niin kauan kuin jäljelle jää vähintään 5 *healthy*-Podia (`tasks/run-application/configure-pdb.md:131-132`).
- Teillä tämä tarkoittaa, että 6 replikalla sallitaan **yksi eviction kerrallaan**.
- `kubectl drain` yrittää evictionia uudelleen, kunnes onnistuu tai aikakatkaisu täyttyy (`disruptions.md:111-116`). Jos käytettävissä on vain minimimäärä, drain pysähtyy odottamaan (`disruptions.md:195-197`).

**Ehdot ja poikkeukset:**
- **Vain Eviction API:n kautta.** Deploymentin tai Podin suora poisto ohittaa PDB:n (`disruptions.md:62-65`). `kubectl drain --disable-eviction` käyttää deleteä ja ohittaa PDB-tarkistuksen (`reference/kubectl/generated/kubectl_drain/_index.md:73-76`). Klusterin ylläpidon ja palveluntarjoajan työkalujen pitää käyttää Eviction API:a (`disruptions.md:107-109`). Varmistakaa tämä klusterin omistajalta (`configure-pdb.md:26-27`).
- **Healthy tarkoittaa Ready-tilaa.** Podilla pitää olla `Ready=True` (`configure-pdb.md:238-240`). Jos yksikin kuudesta ei ole Ready, sallittuja häiriöitä on 0 ja drain jumittuu.
- **Rolling update kuluttaa samaa budjettia** (`disruptions.md:133-134`). Päivityksen aikana drain siis estyy.
- **Korvaavalle Podille tarvitaan tilaa.** Jos sille ei löydy kapasiteettia, drain jumittuu ja ylläpitäjän pitää lisätä solmu (`disruptions.md:212-223`).
- **Päällekkäiset PDB:t.** Jos Podia koskee useampi PDB, sen eviction estetään (`configure-pdb.md:298-299`). PDB:n valitsimen pitää olla sama kuin Deploymentin `.spec.selector` (`configure-pdb.md:50-51`).
- **Esietuoikeutus ja resurssipaine.** Prioriteettiin perustuva preemption kunnioittaa PDB:tä vain best effort -periaatteella (`concepts/scheduling-eviction/pod-priority-preemption.md:230-238`). Kubeletin node-pressure eviction ei kunnioita PDB:tä lainkaan (`concepts/scheduling-eviction/node-pressure-eviction.md:32-34`).

## 3. Odottamaton solmuvika – ei takuuta

- PDB ei voi estää tahattomia häiriöitä, mutta ne lasketaan budjettiin (`disruptions.md:130-131`).
- Budjetti ei oikeasti takaa, että määritetty määrä on aina ylhäällä. Jos solmu kaatuu, kun Podeja on jo minimimäärä, käytettävissä olevien määrä putoaa alle rajan (`configure-pdb.md:148-155`).
- Jos samalla solmulla on useita replikoita, yksi vika vie ne kaikki. PDB ei vaikuta Podien sijoitteluun.

## Mitä kannattaa muuttaa tai varmistaa

1. **Rolling update:** asettakaa `maxUnavailable: 1`, tai `maxUnavailable: 0` ja `maxSurge` vähintään 1. Silloin päivitys ei laske käytettävissä olevia alle viiden. Tämä on oma johtopäätökseni rivien `deployment.md:328-329` laskusäännöstä. Lisäksi `minReadySeconds` ja toimiva readiness-tarkistus estävät sen, että keskeneräinen Pod lasketaan käytettäväksi liian aikaisin (`deployment.md:1325-1328`).
2. **Solmuvika:** dokumentaation suositus on hajauttaa replikat anti-affinityllä tai vyöhykkeiden välille ja varata tarvittavat resurssit (`disruptions.md:69-79`). Jos viisi replikaa vaaditaan myös yhden solmun kaatuessa, tarvitaan kapasiteettia yli kuuden replikan tai enintään yksi replika per solmu. Tämä on minun johtopäätökseni, dokumentaatio ei sano sitä suoraan.
3. **PDB:n muoto:** dokumentaatio suosittelee `maxUnavailable`-kenttää, koska se seuraa replikamäärän muutoksia automaattisesti (`configure-pdb.md:175-176`). `maxUnavailable: 1` vastaa nykyistä asetusta 6 replikalla, mutta pysyy järkevänä myös skaalattaessa.
4. **Unhealthy Pod Eviction Policy:** dokumentaatio suosittelee arvoa `AlwaysAllow`, jotta drain ei jumitu esimerkiksi CrashLoopBackOff-tilassa oleviin Podeihin (`disruptions.md:138-141`, `configure-pdb.md:254-274`). Oletus on `IfHealthyBudget`.
5. **Varmistettavat asiat:** klusterin työkalut käyttävät Eviction API:a, kukaan ei aja drainia `--disable-eviction`-lipulla, PDB:n valitsin vastaa Deploymentia eikä ole päällekkäisiä PDB:itä, ja `kubectl get pdb` näyttää ALLOWED DISRUPTIONS -arvon 1 (`configure-pdb.md:200-211`).

## Puuttuva tieto

- Miten Podit jakautuvat solmuille ja vyöhykkeille, ja paljonko klusterissa on vapaata kapasiteettia.
- Deploymentin `maxSurge`- ja `minReadySeconds`-arvot sekä readiness-probet.
- Mitkä automaattiset vapaaehtoiset häiriöt klusterissa on käytössä, esimerkiksi autoscaler tai palveluntarjoajan solmupäivitykset (`disruptions.md:58-60`, `81-89`).
- Paikallisesta korpuksesta puuttuvat sivut, joihin viitataan: `tasks/administer-cluster/safely-drain-node` ja `concepts/scheduling-eviction/api-eviction`. Eviction API:n tarkempi käytös, kuten hylätyn pyynnön vastauskoodi, jää siksi tarkistamatta.