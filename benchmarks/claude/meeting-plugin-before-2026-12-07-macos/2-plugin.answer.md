**Lyhyesti:** ei takaa. PDB (`minAvailable: 5`) rajoittaa vain Eviction API:n kautta tehtäviä vapaaehtoisia häiriöitä, käytännössä siis drainia. Rolling update ei noudata sitä, eikä se voi estää solmuvikaa.

## Mitä dokumentaatio takaa ja millä ehdoilla

| Tilanne | Takaako PDB vähintään 5 replikaa? | Dokumentaatio |
|---|---|---|
| **Solmun drain** | **Kyllä, ehdoin.** Häätö sallitaan vain, jos jäljelle jää vähintään 5 *healthy*-tilaista podia. Healthy tarkoittaa, että podilla on ehto `Ready=True`. Kun kaikki 6 ovat kunnossa, kerralla voi siis häätää yhden podin. Hylättyä häätöä `kubectl drain` yrittää uudelleen, kunnes podit ovat poistuneet tai aikakatkaisu täyttyy. | `tasks/run-application/configure-pdb.md:131-132`, `:238-240`; `reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:72`; `concepts/workloads/pods/disruptions.md:111-116` |
| **Deploymentin rolling update** | **Ei.** Päivityksen takia poistetut tai käytöstä poissa olevat podit lasketaan budjettiin, mutta PDB ei rajoita Deploymentia rolling updaten aikana. Päivityksen vikojen käsittely määritellään Deploymentin omassa spekissä. | `concepts/workloads/pods/disruptions.md:133-136` |
| **Odottamaton solmuvika** | **Ei.** PDB ei voi estää tahattomia häiriöitä, mutta ne lasketaan budjettiin. Tahattomia häiriöitä ovat esimerkiksi laitevika, VM:n katoaminen, kernel panic, verkon osittuminen ja node-pressure-häätö. | `concepts/workloads/pods/disruptions.md:26-34`, `:130-131` |

### Poikkeukset, jotka vaikuttavat päätökseen
- **Kaikki vapaaehtoiset häiriöt eivät kulje PDB:n kautta.** Deploymentin tai podin poistaminen ohittaa PDB:n (`concepts/workloads/pods/disruptions.md:62-65`). Klusterin työkalujen pitäisi käyttää Eviction API:a eikä poistaa podeja suoraan (`concepts/workloads/pods/disruptions.md:107-109`).
- **`kubectl drain` voi ohittaa PDB:n.** Jos API-palvelin ei tue evictionia, drain käyttää tavallista DELETEä. Ilman kontrolleria olevia podeja se poistaa vain `--force`-lipulla (`reference/kubectl/generated/kubectl_drain/_index.md:27`).
- **Unhealthy-podien häätö.** Oletuspolitiikalla drain odottaa, että podit ovat healthy, joten esimerkiksi `CrashLoopBackOff`-tilassa oleva sovellus voi jumittaa drainin. `AlwaysAllow` sallii Running-tilassa olevien mutta ei-healthy-podien häädön PDB:stä riippumatta (`tasks/run-application/configure-pdb.md:259-264`, `:270-274`; `reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:86-89`). Kenttä on beta-tasoa, ja sitä käytetään feature gaten `PDBUnhealthyPodEvictionPolicy` ollessa päällä, mikä on oletus (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:92-93`).
- **Tiukemmalla asetuksella drain ei valmistu koskaan.** Jos `minAvailable` olisi 6 eli sama kuin replikoiden määrä, yhtään vapaaehtoista häätöä ei sallittaisi eikä drain valmistuisi (`tasks/run-application/configure-pdb.md:157-161`). Arvolla 5 tämä ei vielä päde.

## Teidän luvuillanne

- **`maxUnavailable: 2`** sallii päivityksen aikana, että käytettävissä on 6 − 2 = **4 replikaa**. `availableReplicas` pidetään välillä `replicas - maxUnavailable` … `replicas + maxSurge`, eikä terminoituvia podeja lasketa käytettäviksi (`concepts/workloads/controllers/deployment.md:327-332`, `:1191-1194`). Päivitys voi siis rikkoa viiden replikan tavoitteen, eikä PDB estä sitä.
- **Päätelmä, ei suoraan dokumentoitu:** koska päivityksen ja vikojen poistamat podit lasketaan budjettiin, healthy-podeja voi olla alle viisi samaan aikaan kun ajetaan drainia. Silloin häätöjä ei sallita, joten drain jää odottamaan eikä laske määrää lisää. Jos solmu kaatuu ja sillä on useita replikoita, niitä voi kadota kerralla enemmän kuin yksi. PDB ei estä tätä.
- **`maxSurge`:** oletus on 25 %, ja prosentti pyöristetään ylöspäin (`concepts/workloads/controllers/deployment.md:1203-1206`). **Päätelmä:** 6 × 25 % = 1,5, joten oletuksella maxSurge on 2.

## Suositukset

**Dokumentoidut:**
- Asettakaa PDB:lle `unhealthyPodEvictionPolicy: AlwaysAllow`, jotta drain ei jumitu virheellisesti toimiviin podeihin (`concepts/workloads/pods/disruptions.md:138-141`).
- Varatkaa kriittisille palveluille lisäkapasiteettia, jotta häädetyt podit voidaan ajoittaa heti uudelleen (`tutorials/stateful-application/zookeeper.md:1150-1153`).
- Varmistakaa, että ylläpitotyökalut käyttävät Eviction API:a (`concepts/workloads/pods/disruptions.md:107-109`).

**Omat johtopäätökseni dokumentaation pohjalta:**
1. Jos viisi replikaa on oltava saatavilla myös päivityksen aikana, asettakaa `maxUnavailable: 1`, jolloin minimi on 5. Toinen vaihtoehto on `maxUnavailable: 0` ja `maxSurge` ≥ 1; maxSurge ei saa olla 0, jos maxUnavailable on 0 (`concepts/workloads/controllers/deployment.md:1191-1194`).
2. Jos haluatte pitää viisi replikaa myös solmuvian aikana, tarvitaan replikoita yli kuuden tai niiden levittäminen solmuille. PDB ei tähän riitä.
3. Tarkistakaa, ettei kukaan aja drainia `--force`-lipulla tai poista podeja suoraan ylläpidon aikana.
4. Varmistakaa, että readiness-tarkistus kuvaa oikeasti palvelukykyä, koska PDB laskee healthy-podit `Ready`-ehdon perusteella.

## Puuttuvat tiedot
- Solmujen määrä ja se, miten replikat jakautuvat niille. Tästä riippuu, montako replikaa yksi solmuvika vie.
- Deploymentin `maxSurge`-arvo ja klusterin vapaa kapasiteetti, jota surge ja uudelleenajoitus tarvitsevat.
- Mitkä työkalut tekevät drainin ja päivitykset (Eviction API vai DELETE, käytetäänkö `--force`-lippua).
- Kubernetes-versio ja feature gaten `PDBUnhealthyPodEvictionPolicy` tila.
- Podien levittämistä solmuille (topology spread, anti-affinity) en hakenut dokumentaatiosta, joten sen ohjeet ja edellytykset ovat tässä tarkistamatta.