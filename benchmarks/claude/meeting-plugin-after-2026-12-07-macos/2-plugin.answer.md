**Lyhyt vastaus: ei.** PDB, jossa `minAvailable: 5`, rajoittaa vain Eviction API:n kautta tehtäviä vapaaehtoisia häiriöitä, kuten solmun drainia. Se ei rajoita Deploymentin rolling updatea eikä estä solmuvikaa. Nykyisillä asetuksilla Deployment voi päivityksen aikana pudota neljään käytettävissä olevaan replikaan.

## Tilanne kolmessa tapauksessa

| Tilanne | Vaikuttaako PDB? | Mitä dokumentaatio sanoo |
|---|---|---|
| **Solmun drain** (`kubectl drain`) | **Kyllä**, ehdoin | Evictionit sallitaan vain, jos jäljelle jää vähintään 5 *healthy*-tilaista Podia (`tasks/run-application/configure-pdb.md:131-132`). Kuudella replikalla tämä tarkoittaa yhtä evictionia kerrallaan. Drain yrittää hylättyjä pyyntöjä uudelleen, kunnes Podit on poistettu tai aikakatkaisu umpeutuu (`concepts/workloads/pods/disruptions.md:111-116`). |
| **Rolling update** (`maxUnavailable: 2`) | **Ei** | Deployment ja StatefulSet eivät ole PDB:n rajoittamia rolling updatessa. Päivityksen aikana poistetut tai käytettävissä olemattomat Podit kuitenkin lasketaan budjettiin (`concepts/workloads/pods/disruptions.md:133-136`). Deploymentin `maxUnavailable` määrää, montako Podia voi olla poissa päivityksen aikana (`concepts/workloads/controllers/deployment.md:1189-1199`). Arvolla 2 käytettävissä voi olla vain 6 − 2 = **4**. |
| **Odottamaton solmuvika** | **Ei** | PDB ei voi estää tahattomia häiriöitä, mutta ne lasketaan budjettiin (`concepts/workloads/pods/disruptions.md:130-131`). Esimerkkejä ovat laitevika, VM:n katoaminen, kernel panic, verkon osittuminen ja resurssipulasta johtuva eviction (`concepts/workloads/pods/disruptions.md:21-38`). |

## Dokumentoidut takuut
- PDB rajoittaa samanaikaisesti alhaalla olevien Podien määrää **vapaaehtoisissa** häiriöissä (`concepts/workloads/pods/disruptions.md:99-101`).
- Eviction sallitaan vain, jos `minAvailable` täyttyy myös evictioitavan Podin puuttuessa (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:71-73`).
- "Healthy" tarkoittaa Podia, jolla on ehto `Ready=True` (`tasks/run-application/configure-pdb.md:238-241`).

## Ehdot ja poikkeukset
- **Takuu koskee vain Eviction API:a.** Deploymentin tai Podin suora poistaminen ohittaa PDB:n (`concepts/workloads/pods/disruptions.md:62-65`). `kubectl drain` käyttää tavallista DELETE-kutsua, jos API-palvelin ei tue evictionia (`reference/kubectl/generated/kubectl_drain/_index.md:22-37`). Klusterin ylläpitäjän ja palveluntarjoajan työkalujen pitäisi käyttää Eviction API:a (`concepts/workloads/pods/disruptions.md:106-108`).
- **Budjetti on yhteinen.** Rolling updaten ja solmuvian aiheuttamat puuttuvat Podit kuluttavat samaa budjettia. Päätelmä: jos yksikin replika on päivityksen tai vian vuoksi poissa, drain jää odottamaan, kunnes korvaava Pod on Ready.
- **Oletuskäytäntö `IfHealthyBudget` voi jumittaa drainin.** Ei-terveitä Podeja, esimerkiksi `CrashLoopBackOff`-tilassa olevia, voi evictioida vain, jos sovellus ei ole jo häiriintynyt (`tasks/run-application/configure-pdb.md:250-264`). `Pending`-, `Succeeded`- ja `Failed`-tilaiset Podit ovat aina evictioitavissa (`tasks/run-application/configure-pdb.md:276-278`).
- **Arvo ei saa nousta kuuteen.** Jos `minAvailable` on yhtä suuri kuin replikamäärä, vapaaehtoisia evictioneita ei sallita lainkaan, ja drain ei koskaan valmistu (`tasks/run-application/configure-pdb.md:157-161`). Nykyinen arvo 5/6 on vielä sallittu.
- **Prosenttiarvojen pyöristys.** Deploymentin `maxUnavailable` pyöristetään prosenttiarvosta alaspäin, ja oletus on 25 %. Arvo ei voi olla 0, jos `maxSurge` on 0 (`concepts/workloads/controllers/deployment.md:1191-1194`).

## Dokumentoidut suositukset
- Aseta PDB:hen `unhealthyPodEvictionPolicy: AlwaysAllow`, jotta virheellisesti käyttäytyvät Podit eivät estä drainia (`concepts/workloads/pods/disruptions.md:138-141`). Kenttä on beta-tasoinen, ja sitä käytetään, kun feature gate `PDBUnhealthyPodEvictionPolicy` on päällä. Se on oletuksena päällä (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:81-93`).
- Tahattomia häiriöitä vastaan:
  - määritä Podeille riittävät resurssipyynnöt (requests)
  - käytä riittävästi replikoita
  - hajauta Podit räkkeihin anti-affinityllä tai eri vyöhykkeille (`concepts/workloads/pods/disruptions.md:67-79`).
- Selvitä klusterin ylläpitäjältä tai palveluntarjoajalta, mitkä automaattiset vapaaehtoiset häiriöt ovat käytössä, esimerkiksi solmupäivitykset ja autoscalerin tiivistys (`concepts/workloads/pods/disruptions.md:81-89`).

## Mitä kannattaa muuttaa tai varmistaa
Seuraavat kohdat ovat omia päätelmiäni dokumentaation perusteella:
1. **Rolling update:** jos viiden käytettävissä olevan replikan pitää säilyä myös päivityksen aikana, laske `maxUnavailable` arvoon 1. Toinen vaihtoehto on `maxUnavailable: 0` ja `maxSurge` ≥ 1, jolloin uudet Podit luodaan ennen vanhojen poistamista. PDB ei tätä hoida.
2. **Solmuvika:** viisi replikaa säilyy vain, jos yhdellä solmulla on enintään yksi replika. Varmista se Pod anti-affinityllä tai topologian mukaisella hajautuksella. Jos yhden solmun ja samanaikaisen päivityksen yhteisvaikutus pitää kestää, tarvitaan enemmän replikoita.
3. **Drain:** lisää `AlwaysAllow`. Varmista, että muut solmut pystyvät ajamaan korvaavat Podit, koska drain etenee yhden Podin kerrallaan vasta, kun korvaaja on Ready. Varmista myös, että readiness probe kuvaa todellista käytettävyyttä, koska PDB laskee vain `Ready`-tilaiset Podit.
4. Varmista, että drainia tekevät työkalut käyttävät Eviction API:a eivätkä poista Podeja suoraan.

## Puuttuva tieto
- Podien sijoittelu solmuille ja zoneille, eli onko käytössä anti-affinity.
- Deploymentin `maxSurge`-arvo, jota ei kerrottu. Oletus on 25 % (`concepts/workloads/controllers/deployment.md:1203-1206`).
- Kubernetes-versio ja feature gatet.
- Mitkä automaattiset drain- tai skaalaustyökalut ovat käytössä.
- Klusterin vapaa kapasiteetti korvaaville Podeille.
- Miten readiness probe on määritelty.

Hakemistossa ei myöskään löytynyt dokumenttia `tasks/administer-cluster/safely-drain-node.md`. Eviction API:n tarkkoja hylkäysvastauksia, kuten HTTP 429:ää, en siksi pystynyt tarkistamaan.