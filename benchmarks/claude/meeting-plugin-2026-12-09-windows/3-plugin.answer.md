**Lyhyesti:** Ei takaa. PDB rajoittaa vain Eviction API:n kautta tehtäviä vapaaehtoisia häiriöitä. Teidän kolmesta tilanteestanne se koskee käytännössä vain solmun drain-operaatiota. Rolling update maxUnavailable-arvolla 2 voi pudottaa käytettävissä olevat replikat neljään, eikä solmuvikaa PDB voi estää lainkaan.

## Dokumentoidut takuut ja rajat

| Tilanne | Rajoittaako PDB? | Dokumentaatio |
|---|---|---|
| **Solmun drain** (`kubectl drain`) | **Kyllä, ehdoin.** Drain kutsuu Eviction API:a. Hylätyt evictionit yritetään uudelleen, kunnes podit on poistettu tai aikaraja täyttyy. Arvolla `minAvailable: 5` evictionit sallitaan vain, jos jäljelle jää vähintään 5 **healthy**-podia. | `concepts/workloads/pods/disruptions.md:107-116`, `tasks/run-application/configure-pdb.md:130-131` |
| **Deploymentin rolling update** | **Ei.** Päivityksen takia poistetut tai käytöstä poissa olevat podit lasketaan budjettiin, mutta PDB ei rajoita Deploymentia. Päivityksen virheiden käsittely määritellään työkuorman omassa specissä. | `concepts/workloads/pods/disruptions.md:133-136`; listattu vapaaehtoiseksi häiriöksi rivillä 45 |
| **Odottamaton solmuvika** | **Ei.** "Involuntary disruptions cannot be prevented by PDBs; however they do count against the budget." | `concepts/workloads/pods/disruptions.md:130-131`, esimerkit rivit 28-34 |

## Ehdot ja poikkeukset, jotka vaikuttavat päätökseen

- **Rolling update, maxUnavailable 2:** Deployment saa pitää enintään 2 podia poissa käytöstä päivityksen aikana (`concepts/workloads/controllers/deployment.md:1188-1192`). Kuudesta replikasta jää siis vähintään 4 käytettävissä olevaa, ei 5. Tämä on oma laskelmani dokumentin esimerkin perusteella. Esimerkissä 30 % tarkoittaa, että käytettävissä on aina vähintään 70 % (rivit 1194-1197).
- **Päivitys ja drain samaan aikaan:** Päivityksen poissa olevat podit kuluttavat budjettia (`disruptions.md:133`). Kun käytettävissä on 5 tai vähemmän, evictionit estyvät ja drain jää odottamaan. Tämä on oma päätelmäni riveistä 133 ja `configure-pdb.md:130-131`.
- **Healthy-määritelmä:** Podi on healthy vain, jos sillä on `Ready=True` (`configure-pdb.md:236-240`). Oletuspolitiikka `IfHealthyBudget` estää drainin, jos sovelluksessa on esimerkiksi `CrashLoopBackOff`-tilassa olevia tai Ready-tilaa raportoimattomia podeja (`configure-pdb.md:250-264`).
- **PDB ohitetaan:** Deploymentin tai podin poistaminen suoraan ohittaa PDB:n (`disruptions.md:60-63`). Jos API-palvelin ei tue evictionia, `kubectl drain` käyttää tavallista DELETE-kutsua (`reference/kubectl/generated/kubectl_drain/_index.md:26`). Myös klusterin ylläpitäjän työkalujen pitää kutsua Eviction API:a, jotta PDB:tä noudatetaan (`disruptions.md:107-109`).
- **Ei liian tiukka:** Jos `minAvailable` on yhtä suuri kuin replikamäärä (tässä 6), drain ei valmistu koskaan (`configure-pdb.md:157-161`). Arvo 5 sallii yhden evictionin kerrallaan.

## Dokumentoidut suositukset

- Aseta PDB:hen `unhealthyPodEvictionPolicy: AlwaysAllow`, jotta drain ei jumitu virheellisesti toimivien podien takia (`disruptions.md:138-141`). Kenttä on beta-tasoa, ja se vaatii feature gaten `PDBUnhealthyPodEvictionPolicy`, joka on oletuksena päällä (`pod-disruption-budget-v1.md:93`).
- Lievennä solmuvikoja: määritä resurssipyynnöt, aja useita replikoita ja hajauta podit telineiden tai vyöhykkeiden välille anti-affinityllä (`disruptions.md:69-79`). Toinen keino on topology spread constraints (`concepts/scheduling-eviction/topology-spread-constraints.md:596-598`).
- Selvitä klusterin ylläpitäjältä tai palveluntarjoajalta, mitkä automaattiset vapaaehtoiset häiriöt ovat käytössä, esimerkiksi solmupäivitykset tai autoscaler (`disruptions.md:56-58`, `81-87`).

## Mitä kannattaa muuttaa tai varmistaa

Nämä ovat omia päätelmiäni edellä mainituista kohdista.

1. **Rolling update:** Jos viiden replikan raja on ehdoton myös päivityksen aikana, laske `maxUnavailable` arvoon 1. Vaihtoehto on `maxUnavailable: 0` ja `maxSurge` ≥ 1, koska arvot eivät saa olla molemmat 0 (`deployment.md:1191`, `1201-1202`).
2. **Solmuvika:** Varmista, ettei yhdellä solmulla ole kahta tai useampaa replikaa. Muuten yhden solmun vika pudottaa määrän alle viiden. Käytä anti-affinityä tai topology spread constraintsia.
3. **PDB:** Lisää `AlwaysAllow` ja varmista, että readiness-tarkistukset toimivat luotettavasti. PDB laskee vain Ready-tilassa olevat podit.
4. **Toimintatavat:** Älä aja drainia päivityksen aikana. Varmista, että käytössä olevat drain- ja automaatiotyökalut kutsuvat Eviction API:a.

## Puuttuva tieto

Dokumentaatiosta tai kysymyksestä ei selviä:
- solmujen määrä ja podien nykyinen sijoittelu solmuille ja vyöhykkeille
- Deploymentin `maxSurge`-arvo (oletus on 25 %, `deployment.md:1201-1203`)
- onko viiden replikan raja ehdoton vaatimus vai tavoite
- Kubernetes-versio ja feature gatejen tila
- mitkä automaattiset vapaaehtoiset häiriöt klusterissa ovat käytössä ja käyttävätkö ne Eviction API:a