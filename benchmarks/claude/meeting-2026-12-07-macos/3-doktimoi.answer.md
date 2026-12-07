**Lyhyt vastaus: ei takaa.** PDB, jossa `minAvailable: 5`, rajoittaa vain Eviction API:n kautta tehtyjä vapaaehtoisia häiriöitä. Kuudesta replikasta se sallii tällöin yhden kerrallaan. Rolling update, jossa `maxUnavailable: 2`, voi laskea käytettävissä olevat replikat neljään, eikä PDB estä tätä. Solmuvikaa PDB ei estä lainkaan.

## 1. Mitä dokumentaatio takaa ja mitä ei

**Yleinen ehto:** Dokumentaation mukaan disruption budget ei oikeasti takaa, että määritetty määrä podeja on aina ylhäällä. Se suojaa vain vapaaehtoisilta evictioneilta, ei kaikilta saatavuuden menetyksen syiltä (`tasks/run-application/configure-pdb.md:148-156`). PDB:n kenttä toimii näin: eviction sallitaan, jos evictionin jälkeen vähintään `minAvailable` podia on yhä käytettävissä (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:69-71`). Teillä se on 6 − 5 = 1 kerrallaan. Tämä laskelma on minun johtopäätökseni, mutta se vastaa dokumentin esimerkkiä, jossa 5 replikaa ja sallittu 4 tarkoittaa "yksi, ei kahta" (`concepts/workloads/pods/disruptions.md:118-121`).

| Tilanne | Suojaako PDB? | Peruste |
|---|---|---|
| **Rolling update** | **Ei rajoita.** Päivityksen poistamat tai käytöstä poistuneet podit lasketaan budjettiin, mutta PDB ei rajoita Deploymentia rolling updaten aikana. Vikojen käsittely määritetään työkuorman omassa specissä. | `concepts/workloads/pods/disruptions.md:133-136` |
| **Solmun drain** (`kubectl drain`, Eviction API) | **Kyllä, ehdoin.** Drain evictoi podit, hylätyt pyynnöt yritetään uudelleen kunnes podit ovat poissa tai aikakatkaisu täyttyy. Budjettia kunnioitetaan. | `concepts/workloads/pods/disruptions.md:107-116`, `tutorials/stateful-application/zookeeper.md:1150-1153` |
| **Odottamaton solmuvika** | **Ei.** PDB ei voi estää tahattomia häiriöitä, mutta ne lasketaan budjettiin. Solmuvika on tahaton häiriö. | `concepts/workloads/pods/disruptions.md:130-131`, `:26-34` |

## 2. Poikkeukset, jotka vaikuttavat päätökseen

- **Rolling update, `maxUnavailable: 2`:** Dokumentaation mukaan arvo on päivityksen aikana poissa käytöstä olevien podien enimmäismäärä (`concepts/workloads/controllers/deployment.md:1189-1194`). Kuudesta replikasta voi siis olla käytettävissä vain 4, ja PDB:n `minAvailable: 5` ei muuta tätä (johtopäätös riveistä `deployment.md:1189-1199` ja `disruptions.md:133-136`).
- **Drainia voi kiertää:** `kubectl drain --disable-eviction` käyttää deleteä ja ohittaa PDB-tarkistuksen (`reference/kubectl/generated/kubectl_drain/_index.md:73-77`). Myös Deploymentin tai podien suora poistaminen ohittaa PDB:n (`concepts/workloads/pods/disruptions.md:62-65`).
- **Tahaton häiriö ja drain yhdessä:** Jos solmu kaatuu, kun sovellus on jo minimikoossa, käytettävissä olevien määrä putoaa alle rajan (`configure-pdb.md:150-155`). Koska tahattomat häiriöt kuluttavat budjettia, yksi kaatunut pod käyttää koko yhden sallitun häiriön. Silloin drain jää odottamaan (johtopäätös riveistä `disruptions.md:130-131`).
- **Epäterveet podit voivat jumittaa drainin:** Oletuspolitiikka on `IfHealthyBudget`. Sen mukaan Running-tilassa olevan mutta vielä epäterveen podin saa evictoida vain, jos sovellus ei ole jo häiriintynyt. Siksi esimerkiksi `CrashLoopBackOff`-tilassa olevat tai Ready-ehtoa raportoimattomat podit voivat estää drainin (`tasks/run-application/configure-pdb.md:248-264`). Terveenä pidetään podia, jolla on `Ready=True` (`configure-pdb.md:237-240`). `Pending`-, `Succeeded`- ja `Failed`-tilassa olevat podit voidaan aina evictoida (`configure-pdb.md:276-278`).
- **Kenttä on beta-tasoa:** `unhealthyPodEvictionPolicy` on beta, ja Eviction API käyttää sitä feature gaten `PDBUnhealthyPodEvictionPolicy` ollessa päällä. Se on oletuksena päällä (`pod-disruption-budget-v1.md:81-93`).
- **"Intended"-määrä tulee työkuormasta:** Tavoitemäärä lasketaan omistavan työkuorman `.spec.replicas`-kentästä (`disruptions.md:126-128`).

## 3. Dokumentoidut suositukset

- **Unhealthy Pod Eviction Policy:** Dokumentaatio suosittelee asettamaan PDB:ille arvon `AlwaysAllow`, jotta huonosti käyttäytyvät sovellukset voidaan evictoida drainin aikana (`disruptions.md:138-141`). Hinta on se, että häiriintyneen sovelluksen uudet podit eivät välttämättä ehdi tulla terveiksi (`configure-pdb.md:266-274`).
- **PDB:n muoto:** Suositus on käyttää PDB:ssä `maxUnavailable`-arvoa, koska se mukautuu automaattisesti replikamäärän muutoksiin (`configure-pdb.md:174-176`).
- **Tahattomiin häiriöihin varautuminen:** Pyydä tarvittavat resurssit, replikoi sovellus ja hajauta podit rackeille anti-affinityllä tai vyöhykkeille (`disruptions.md:67-79`). Kriittisille palveluille kannattaa varata lisäkapasiteettia, jotta podit voidaan ajoittaa heti uudelleen (`zookeeper.md:1153`).
- **Häiriölähteiden selvittäminen:** Kysy klusterin ylläpitäjältä tai palveluntarjoajalta, mitä vapaaehtoisia häiriölähteitä on käytössä, kuten solmupäivitykset tai autoskaalaus (`disruptions.md:56-60`, `:81-89`). Klusterin ylläpitäjän työkalujen pitäisi käyttää Eviction API:a (`disruptions.md:103-105`).

## 4. Mitä teidän kannattaa muuttaa tai varmistaa

Nämä ovat johtopäätöksiäni yllä olevista lähteistä:

1. **Laske Deploymentin `maxUnavailable` arvoon 1**, jos tavoite on vähintään viisi replikaa myös päivityksen aikana. Toinen vaihtoehto on `maxUnavailable: 0` yhdessä arvon `maxSurge ≥ 1` kanssa. Molemmat eivät voi olla 0 (`deployment.md:1194`, `:1203-1206`). Harkitse myös `minReadySeconds`-arvoa, jotta uutta podia pidetään käytettävissä vasta vakaan Ready-jakson jälkeen. Oletus on 0 (`deployment.md:1323-1328`).
2. **Vaihda PDB muotoon `maxUnavailable: 1`.** Se on dokumentoitu suositus, ja se mukautuu replikamäärän muutoksiin.
3. **Aseta `unhealthyPodEvictionPolicy: AlwaysAllow`**, jos drainit eivät saa jumittua epäterveisiin podeihin.
4. **Hajauta replikat solmuille**, esimerkiksi anti-affinityllä. Varmista myös, että klusterissa on kapasiteettia ajoittaa evictoidut ja kaatuneet podit uudelleen.
5. **Varmista, ettei drain- tai ylläpitoautomaatio käytä `--disable-eviction`-valitsinta tai suoraa poistoa.**
6. **Hyväksykää, että solmuvika voi pudottaa replikamäärän alle viiden.** Jos viisi on ehdoton alaraja, tarvitsette enemmän replikoita kuin viisi + 1.

## Puuttuva tieto

- Miten podit jakautuvat solmuille. Kaatuvan solmun vaikutus riippuu siitä, montako replikaa sillä on.
- Deploymentin `maxSurge`-arvo. Oletus on 25 %, eli kuudesta replikasta pyöristettynä ylöspäin 2 (`deployment.md:1203-1206`).
- Readiness-probet ja `minReadySeconds`, jotka määrittävät mitä "käytettävissä" käytännössä tarkoittaa.
- Onko käytössä HPA (`deployment.md:1135-1140`).
- Mitä automaattisia vapaaehtoisia häiriöitä klusterissa on.
- Onko feature gate `PDBUnhealthyPodEvictionPolicy` käytössä teidän Kubernetes-versiossanne.

Dokumentaatio ei suoraan kerro, miten rolling update ja samanaikainen drain vaikuttavat toisiinsa. Se toteaa vain, että päivityksen podit lasketaan budjettiin.