**Lyhyesti:** ei takaa. `minAvailable: 5` rajoittaa vain Eviction API:n kautta tehtäviä vapaaehtoisia häiriöitä, kuten `kubectl drain` -operaatiota. Se ei rajoita Deploymentin rolling updatea eikä estä solmuvikaa. Nykyisellä `maxUnavailable: 2` -arvolla päivityksen aikana voi olla käytettävissä vain 6 − 2 = 4 replikaa.

## Tilannekohtaisesti

| Tilanne | Pitääkö PDB vähintään 5 käytettävissä? | Peruste |
|---|---|---|
| Rolling update | **Ei.** Deploymentia ei rajoita PDB, vaan sen oma `maxUnavailable`. Arvolla 2 käytettävissä voi olla 4 replikaa. | disruptions.md:133-136, deployment.md:1189-1199 |
| Solmun drain | **Kyllä, ehdoin.** Pätee vain, kun Pod poistetaan Eviction API:n kautta. Kuudesta replikasta voi silloin häiritä kerrallaan yhtä. | disruptions.md:107-120, configure-pdb.md:106-113 |
| Odottamaton solmuvika | **Ei.** PDB ei estä tahattomia häiriöitä. | configure-pdb.md:148-155, disruptions.md:130-131 |

## Dokumentoidut takuut

- PDB rajoittaa, montako Podia vapaaehtoiset häiriöt saavat viedä alas samaan aikaan. Esimerkki: 5 replikaa ja PDB, joka sallii 4, jolloin Eviction API sallii yhden häiriön kerrallaan (disruptions.md:99-122).
- `minAvailable`: eviction sallitaan vain, jos vähintään `minAvailable` valituista Podeista on käytettävissä evictionin jälkeen (pod-disruption-budget-v1.md:57-79).
- PDB estää terveiden (Ready) Podien evictionin, jos `.status.currentHealthy` laskisi alle arvon `.status.desiredHealthy` (configure-pdb.md:242-250).
- Rolling updaten oma takuu: käytettävissä on koko päivityksen ajan vähintään haluttu määrä miinus `maxUnavailable`. Prosenttiarvo pyöristetään alaspäin, oletus on 25 % (deployment.md:1189-1199).

## Ehdot ja poikkeukset

- **Rolling update:** päivityksen vuoksi poistetut tai käytöstä poissa olevat Podit lasketaan PDB-budjettiin, mutta Deploymentia PDB ei rajoita (disruptions.md:133-136).
  - Käytännössä samaan aikaan ajettu drain voi estyä, koska budjetti on jo käytetty. Tämä on päätelmä, ei dokumentin suora toteamus.
- **Kaikki vapaaehtoiset häiriöt eivät noudata PDB:tä.** Deploymentin tai Podin suora poisto ohittaa sen. Ylläpitotyökalujen pitää käyttää Eviction API:a (disruptions.md:21-65 lopun caution-kohta, disruptions.md:107-109).
- **Drain voi jäädä jumiin:**
  - Drain yrittää uudelleen, kunnes kaikki Podit on päätetty tai aikakatkaisu täyttyy (disruptions.md:111-116).
  - Jos korvaava Pod ei mahdu klusteriin, drain pysähtyy, kunnes klusteriin lisätään solmu (disruptions.md:190-232).
  - Oletuskäytännöllä `IfHealthyBudget` drain voi jäädä odottamaan Podeja, jotka eivät tule Readyksi, esimerkiksi `CrashLoopBackOff`-tilassa olevia (configure-pdb.md:252-264).
  - `Pending`-, `Succeeded`- ja `Failed`-vaiheen Podit voidaan aina evictoida (configure-pdb.md:276-278).
- **Solmuvika:** tahattomat häiriöt lasketaan budjettiin, mutta PDB ei estä niitä (disruptions.md:130-131).
  - Jos solmu kaatuu, kun sovellus on jo minimikoossa, esimerkiksi kesken drainin, käytettävissä olevien määrä putoaa alle 5:n (configure-pdb.md:148-155).
  - Yksi kaatunut solmu voi viedä useita replikoita kerralla, jos niitä on samalla solmulla.
- **Replikamäärän muutos:** jos replikoita on 5 ja `minAvailable` on 5, vapaaehtoisia evictioneita sallitaan 0, eikä drain valmistu koskaan (configure-pdb.md:157-161).
  - Halutun määrän PDB laskee työkuorman `.spec.replicas`-kentästä (disruptions.md:127-129).

## Dokumentin suositukset

- Aseta PDB:hen `unhealthyPodEvictionPolicy: AlwaysAllow`, jotta drain ei jumiudu huonosti käyttäytyviin Podeihin (disruptions.md:138-141, configure-pdb.md:266-274).
  - Hinta: vasta käynnistyvät Podit eivät välttämättä ehdi tulla terveiksi.
  - Kenttä on beta-tasoinen ja käytössä, kun feature gate `PDBUnhealthyPodEvictionPolicy` on päällä (oletuksena on) (pod-disruption-budget-v1.md:81-93).
- Suosi PDB:ssä `maxUnavailable`-kenttää `minAvailable`-kentän sijaan, koska se mukautuu replikamäärän muutoksiin (configure-pdb.md:174-176).
- Varaa kriittisille palveluille lisäkapasiteettia, jotta Podit voidaan ajoittaa uudelleen heti (zookeeper.md:1150-1153).

## Mitä muuttaa tai varmistaa

1. **Rolling update:** jos vähintään 5 käytettävissä on vaatimus myös päivityksen aikana, muuta Deploymentin `maxUnavailable` arvoon 1 tai 0. Arvo 0 vaatii, että `maxSurge` on vähintään 1 (deployment.md:1189-1206).
   - Varmista, että klusterissa on tilaa surge-Podeille. `maxSurge`-oletus on 25 %, mikä kuudella replikalla tarkoittaa ylöspäin pyöristettynä 2:ta (deployment.md:1201-1206).
2. **PDB:** harkitse muotoa `maxUnavailable: 1` arvon `minAvailable: 5` sijaan, ja lisää `unhealthyPodEvictionPolicy: AlwaysAllow`.
3. **Drain:** varmista, että drain ja muut ylläpitotyökalut (myös palveluntarjoajan automaatio) käyttävät Eviction API:a eivätkä poista Podeja suoraan. Varmista myös, että korvaaville Podeille on kapasiteettia.
4. **Solmuvika:** PDB ei suojaa siltä. Jos 5 on ehdoton minimi, tarvitaan lisää replikoita. Tämä on päätelmä dokumentin perusteella, sillä dokumentti suosittaa vain lisäkapasiteettia. Lisäksi replikat kannattaa hajauttaa eri solmuille. Hajautuksen mekanismeja (esim. topology spread, anti-affinity) en hakenut tästä aineistosta, joten ne ovat tarkistamatta.

## Puuttuva tieto

- Deploymentin nykyinen `maxSurge`-arvo.
- Miten replikat jakautuvat solmuille ja montako solmua on.
- Paljonko klusterissa on vapaata kapasiteettia.
- Toimivatko readiness-tarkistukset luotettavasti, koska "käytettävissä" ja "healthy" perustuvat Ready-tilaan (pod-disruption-budget-v1.md:81-93).
- Mitkä vapaaehtoisten häiriöiden lähteet klusterissa on käytössä, esimerkiksi autoscaler tai palveluntarjoajan päivitykset (disruptions.md:55-60).