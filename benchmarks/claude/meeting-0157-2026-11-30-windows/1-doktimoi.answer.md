**Lyhyesti: ei takaa.** PDB, jossa `minAvailable: 5`, rajoittaa vain Eviction API:n kautta tehtäviä vapaaehtoisia häiriöitä. Kolmesta tilanteesta se koskee käytännössä vain solmun drain-operaatiota. Rolling update ja solmuvika voivat kumpikin pudottaa käytettävissä olevien replikoiden määrän alle viiden.

## Tilanteet yksitellen

| Tilanne | Takaako PDB ≥ 5 replikaa? | Peruste |
|---|---|---|
| Deploymentin rolling update | **Ei.** Kun `maxUnavailable: 2`, käytettävissä voi olla vain 6 − 2 = **4** replikaa. | Päivitykseen liittyvät Podit lasketaan budjettiin, mutta PDB ei rajoita Deploymentia rolling updaten aikana (`concepts/workloads/pods/disruptions.md:133-136`). Deployment sallii enintään `maxUnavailable`-arvon verran käyttämättömiä Podeja (`concepts/workloads/controllers/deployment.md:1189-1199`). |
| Solmun drain (`kubectl drain`) | **Kyllä, ehdoin.** Häätö kerrallaan sallitaan vain, jos sen jälkeen jäljellä on vähintään 5 Podia. Kun kaikki 6 ovat kunnossa, kerralla voi lähteä 1 Pod. | `minAvailable` (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:57-79`). Drain käyttää Eviction API:a ja yrittää hylättyjä häätöjä uudelleen, kunnes Podit ovat poissa tai aikakatkaisu täyttyy (`concepts/workloads/pods/disruptions.md:92-131`). |
| Odottamaton solmuvika | **Ei.** | PDB ei voi estää tahattomia häiriöitä, mutta ne lasketaan budjettiin (`concepts/workloads/pods/disruptions.md:130-131`). Budjetti ei oikeasti takaa, että määritetty määrä Podeja on aina ylhäällä (`tasks/run-application/configure-pdb.md:148-156`). |

## Dokumentoidut takuut

- PDB rajoittaa vapaaehtoisista häiriöistä johtuvien samanaikaisten katkojen määrää (`concepts/workloads/pods/disruptions.md:99-101`).
- Eviction API sallii häädön vain, jos valitsimen mukaisia Podeja on häädön jälkeen käytettävissä vähintään `minAvailable` (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:57-79`).
- Häädetty Pod lopetetaan hallitusti, ja `terminationGracePeriodSeconds`-asetusta noudatetaan (`concepts/workloads/pods/disruptions.md:143-145`).

## Ehdot ja poikkeukset

- **Suojaa ei ole, jos Eviction API:a ei käytetä.** Kaikki vapaaehtoiset häiriöt eivät kuulu PDB:n piiriin. Esimerkiksi Deploymentin tai Podien poistaminen ohittaa PDB:n (`concepts/workloads/pods/disruptions.md:62-65`). Klusterin ylläpitäjien ja palveluntarjoajien työkalujen pitäisi käyttää Eviction API:a (`concepts/workloads/pods/disruptions.md:107-109`).
- **Tavoitemäärä tulee omistavan resurssin `.spec.replicas`-kentästä.** Kontrollitaso löytää resurssin Podin `ownerReferences`-tiedoista. PDB:n valitsimen pitää olla sama kuin kontrollerin valitsin (`concepts/workloads/pods/disruptions.md:122-128`).
- **Tahattomat häiriöt kuluttavat budjettia.** Jos yksi Pod on jo kaatunut, `minAvailable: 5` jättää häädöille nollan pelivaran. Silloin drain ei etene ennen kuin replikoita on taas kuusi (`concepts/workloads/pods/disruptions.md:130-131`).
- **Epäterveet Podit voivat jumittaa drainin.** Oletuskäytäntö on `IfHealthyBudget`. Sen mukaan käynnissä olevan mutta epäterveen Podin saa häätää vain, jos sovellus ei ole jo häiriötilassa. Siksi esimerkiksi `CrashLoopBackOff`-tilassa olevat Podit voivat estää drainin. `Pending`-, `Succeeded`- ja `Failed`-tilassa olevat Podit saa aina häätää (`tasks/run-application/configure-pdb.md:242-278`).
- **Raja-arvo:** jos `minAvailable` on 6 eli sama kuin replikoiden määrä, vapaaehtoisia häätöjä ei sallita lainkaan, eikä drain koskaan valmistu (`tasks/run-application/configure-pdb.md:158-162`).

## Dokumentoidut suositukset

- Käytä `minAvailable`-kentän sijaan `maxUnavailable`-kenttää. Se mukautuu automaattisesti, kun replikoiden määrä muuttuu (`tasks/run-application/configure-pdb.md:174-176`).
- Aseta PDB:hen `unhealthyPodEvictionPolicy: AlwaysAllow`, jotta drain voi häätää virheellisesti toimivat Podit (`concepts/workloads/pods/disruptions.md:138-141`).
- Varaa kriittisille palveluille lisäkapasiteettia, jotta niiden Podit voidaan ajoittaa uudelleen heti (`tutorials/stateful-application/zookeeper.md:1150-1153`).

## Mitä muuttaa tai varmistaa

1. **Rolling update:** jos päivityksen aikana tarvitaan vähintään 5 replikaa, aseta Deploymentiin `maxUnavailable: 1`. Silloin käytettävissä on vähintään 6 − 1 = 5 replikaa. Arvo voi olla myös 0, jos `maxSurge` on suurempi kuin 0 (`concepts/workloads/controllers/deployment.md:1189-1199`). PDB ei tätä hoida, vaan asetus tehdään Deploymentin omaan spesifikaatioon (`concepts/workloads/pods/disruptions.md:133-136`).
2. **Solmuvika:** viittä replikaa ei voi taata, jos yksi solmu voi viedä mukanaan useita Podeja. Varaa lisäkapasiteettia tai lisää replikoita.
3. **Drain:** varmista, että ylläpitäjien ja palveluntarjoajan automaatio käyttää Eviction API:a eikä poista Podeja suoraan. Harkitse `AlwaysAllow`-käytäntöä ja aseta drainille aikakatkaisu.
4. **PDB:n muoto:** harkitse muotoa `maxUnavailable: 1`. Kun replikoita on 6, se vastaa nykyistä asetusta mutta seuraa skaalausta automaattisesti.

## Puuttuvat tiedot

- **`maxSurge`:** dokumentaatiosta ei löytynyt sen oletusarvoa eikä sitä, montako Podia se voi lisätä päivityksen aikana. Teidän nykyistä arvoanne ei myöskään tiedetä.
- **Podien sijoittelu:** ei tiedetä, miten 6 Podia jakautuvat solmuille tai onko käytössä anti-affinity-sääntöjä tai topology spread -rajoitteita. Näistä riippuu, montako Podia yksi solmuvika vie.
- **Sallittujen häiriöiden lähteet:** ei tiedetä, mitkä vapaaehtoisten häiriöiden lähteet klusterissa ovat käytössä, eikä sitä, käyttävätkö palveluntarjoajan työkalut Eviction API:a. Dokumentaatio neuvoo kysymään tätä ylläpitäjältä tai palveluntarjoajalta (`concepts/workloads/pods/disruptions.md:59-60`).