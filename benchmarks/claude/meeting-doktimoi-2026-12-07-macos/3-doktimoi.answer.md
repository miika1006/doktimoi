Lyhyesti: **ei takaa.** PDB, jossa `minAvailable: 5`, rajoittaa vain Eviction API:n kautta tehtyjä vapaaehtoisia häiriöitä. Solmun drain kuuluu tähän, mutta rolling update ja solmuvika eivät kuulu.

## Dokumentoitu: mitä PDB lupaa ja mitä ei

- **Mitä PDB tekee:** häätö (eviction) sallitaan vain, jos sen jälkeen jäljelle jää vähintään 5 tervettä podia. Dokumentaation esimerkki käyttää samaa lukua 5. — `tasks/run-application/configure-pdb.md:131-132`, `reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:71-73`
- **Mitä "terve" tarkoittaa:** pod lasketaan terveeksi, kun sen `Ready`-ehto on `True`. — `tasks/run-application/configure-pdb.md:236-240`
- **Ei aitoa takuuta:** dokumentaation mukaan budjetti "does not truly guarantee" ‑ eli ei aidosti takaa ‑ että vähimmäismäärä podeja olisi aina ylhäällä. Se suojaa vain vapaaehtoisilta häädöiltä. — `tasks/run-application/configure-pdb.md:148-155`

## Tilanteittain

**1. Rolling update (`maxUnavailable: 2`): PDB ei suojaa**
- Deployment ja StatefulSet eivät ole PDB:n rajoittamia rolling updaten aikana. Päivityksen aiheuttamat poistot ja käyttökatkot kuitenkin lasketaan budjettiin. Päivityksen virheiden käsittely määritellään työkuorman omassa specissä. — `concepts/workloads/pods/disruptions.md:133-136`
- `maxUnavailable` on päivityksen aikana sallittu enimmäismäärä podeja, jotka eivät ole käytettävissä. Prosenttiarvo pyöristetään alaspäin, ja oletus on 25 %. — `concepts/workloads/controllers/deployment.md:1183-1310`
- **Päätelmä:** kun replikoita on 6 ja `maxUnavailable` on 2, käytettävissä voi päivityksen aikana olla vain 4 replikaa. Tämä alittaa tavoitteen 5.

**2. Solmun drain: suojaa ehdollisesti**
- `kubectl drain` käyttää Eviction API:a. Hylätyt häätöpyynnöt yritetään uudelleen, kunnes podit ovat päättyneet tai aikakatkaisu täyttyy. — `concepts/workloads/pods/disruptions.md:111-116`
- **Poikkeus:** `--disable-eviction` poistaa podit suoraan ja ohittaa PDB-tarkistukset. — `reference/kubectl/generated/kubectl_drain/_index.md:72-76`
- **Poikkeus:** Deploymentin tai podien poistaminen ohittaa PDB:n. Myös klusterin ylläpidon työkalujen ja palveluntarjoajan pitäisi kutsua Eviction API:a. — `concepts/workloads/pods/disruptions.md:61-64`, `:106-108`
- **Päätelmä:** kun kaikki 6 podia ovat terveitä, häiriöitä sallitaan vain 1 kerrallaan. Jos yksikin pod on jo epäterve, esimerkiksi kesken olevan päivityksen tai solmuvian takia, drain jumittuu. Dokumentaation esimerkissä drain estyy juuri tällä tavalla. — `concepts/workloads/pods/disruptions.md:192-195`
- **Oletuskäytös epäterveille podeille:** oletuksena on `IfHealthyBudget`. Silloin `CrashLoopBackOff`-tilassa olevat tai `Ready`-tilaa raportoimattomat podit voivat estää drainin. `Pending`-, `Succeeded`- ja `Failed`-vaiheen podit voidaan aina häätää. — `tasks/run-application/configure-pdb.md:242-278`

**3. Odottamaton solmuvika: PDB ei suojaa**
- PDB ei voi estää tahattomia häiriöitä, kuten laitteistovikaa, kernel panicia, verkon osittumista tai resurssipulasta johtuvaa häätöä. Ne kuitenkin lasketaan budjettiin. — `concepts/workloads/pods/disruptions.md:21-35`, `:130-131`
- Jos solmu kaatuu, kun podeja on budjetin minimimäärä, käytettävissä olevien määrä laskee alle minimin. — `tasks/run-application/configure-pdb.md:148-155`

## Suositukset

**Dokumentoitu suositus:** aseta PDB:hen `unhealthyPodEvictionPolicy: AlwaysAllow`, jotta drain onnistuu myös virheellisesti toimivien sovellusten kanssa. Kentän tila on beta, ja se toimii feature gaten `PDBUnhealthyPodEvictionPolicy` ollessa päällä (oletuksena päällä). — `concepts/workloads/pods/disruptions.md:138-141`, `reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:81-93`

**Omat päätelmäni (eivät suoraan dokumentaatiosta):**
- **Päivitykset:** jos viiden replikan minimin on päädyttävä myös päivityksen ajan, laske `maxUnavailable` arvoon 1. Vaihtoehtoisesti aseta se arvoon 0 ja `maxSurge` vähintään arvoon 1. Kumpikaan ei saa olla 0 yhtä aikaa (`deployment.md:1183-1310`).
- **Solmuvika:** jos 5 replikaa on oltava käytössä myös solmuvian aikana, replikoita tarvitaan enemmän kuin 6. Lisäksi podit pitää jakaa eri solmuille, jottei yksi vika vie montaa podia kerralla.
- **Drain:** varmista, ettei kukaan aja draineja `--disable-eviction`-valinnalla ja että automaatio käyttää Eviction API:a. Vältä samanaikaisia päivityksiä ja draineja, koska budjetissa on vain yhden podin liikkumavara.
- **Readiness:** PDB laskee vain `Ready`-tilassa olevat podit, joten readiness-probejen pitää kuvata todellista käytettävyyttä.

## Puuttuvat tiedot
- Miten podit jakautuvat solmuille, eli montako replikaa yksi solmuvika voi viedä.
- `maxSurge`-arvo ja se, onko readiness-probet määritelty.
- Mitkä työkalut tekevät drainit (esim. autoskaalain tai palveluntarjoaja) ja kutsuvatko ne Eviction API:a.
- Kubernetes-versio ja feature gaten `PDBUnhealthyPodEvictionPolicy` tila.
- Tarkoittaako "käytettävissä" samaa kuin Kubernetesin `Ready`-tila vai sovelluksen omaa kapasiteettitarvetta.