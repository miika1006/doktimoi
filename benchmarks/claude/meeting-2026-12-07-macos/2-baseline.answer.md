**Lyhyesti: ei takaa.** PDB, jossa `minAvailable: 5`, rajoittaa vain Eviction API:n kautta tehtyjä vapaaehtoisia häiriöitä. Teidän kolmesta tilanteestanne se suojaa käytännössä vain solmun drainia, ja siinäkin vain tietyin ehdoin. Rolling update voi pudottaa saatavilla olevat replikat neljään (6 − 2), ja solmuvika voi pudottaa ne vielä alemmas.

Polut ovat suhteessa hakemistoon `docs/`.

## 1. Mitä dokumentaatio takaa ja mitä ei

| Tilanne | Pitääkö PDB vähintään 5 replikaa? | Peruste |
|---|---|---|
| Deploymentin rolling update | **Ei.** Deployment ei noudata PDB:tä päivityksen aikana. Päivityksen aikana poistuvat tai epäkunnossa olevat podit kuitenkin lasketaan budjettiin. Saatavuutta ohjaa Deploymentin oma `maxUnavailable`. | `concepts/workloads/pods/disruptions.md:133-136` |
| `kubectl drain` | **Kyllä, ehdoin.** Drain häätää podit Eviction API:n kautta. Jos häätö hylätään, drain yrittää uudelleen, kunnes se onnistuu tai aikakatkaisu täyttyy. | `disruptions.md:107-116`, `tasks/run-application/configure-pdb.md:131-132` |
| Odottamaton solmuvika | **Ei.** PDB ei voi estää tahattomia häiriöitä, mutta ne lasketaan budjettiin. | `disruptions.md:26-34`, `disruptions.md:130-131` |

Dokumentaatio sanoo tämän myös suoraan: "A disruption budget does not truly guarantee that the specified number/percentage of pods will always be up". Esimerkkinä on solmu, joka kaatuu juuri, kun podeja on jo budjetin minimimäärä (`configure-pdb.md:148-155`).

## 2. Ehdot ja poikkeukset tilanteittain

**Rolling update, kun `maxUnavailable: 2`**
- `maxUnavailable` kertoo, kuinka moni podi saa olla päivityksen aikana poissa käytöstä. Saatavilla olevien podien määrä pysyy vähintään tasossa replicas − maxUnavailable (`concepts/workloads/controllers/deployment.md:1191-1199`). Teillä 6 − 2 = **4**.
- `availableReplicas` pysyy välillä `replicas - maxUnavailable` … `replicas + maxSurge`. Lopettamassa olevia (terminating) podeja ei lasketa saatavilla oleviksi (`deployment.md:327-331`).
- `maxUnavailable` ja `maxSurge` eivät voi olla molemmat 0. Kummankin oletusarvo on 25 % (`deployment.md:1194`, `deployment.md:1205-1206`).

**Drain**
- Kun kaikki kuusi podia ovat kunnossa, PDB sallii yhden häädön kerrallaan, koska jäljelle on jäätävä vähintään 5 tervettä podia (`configure-pdb.md:131-132`). Kunnossa olevaksi lasketaan podi, jolla on ehto `Ready=True` (`configure-pdb.md:236-239`).
- Jos yksikin podi on jo valmiiksi epäkunnossa, häätöjä sallitaan 0 ja drain jää jumiin. Sama koskee drainia, joka osuu käynnissä olevaan päivitykseen, koska päivityksen poissa olevat podit kuluttavat budjettia (`disruptions.md:133-134`).
- Kaikki vapaaehtoiset toimet eivät noudata PDB:tä:
  - Podien tai Deploymentin suora poistaminen ohittaa sen (`disruptions.md:62-65`).
  - `kubectl drain --disable-eviction` käyttää häädön sijaan poistoa ja ohittaa PDB-tarkistuksen (`reference/kubectl/generated/kubectl_drain/_index.md:73-76`).
  - Klusterin ylläpidon työkalujen pitäisi käyttää Eviction API:a (`disruptions.md:107-109`).
- Drain voi jumittua myös silloin, kun korvaavalle podille ei löydy tilaa klusterista. Silloin klusteriin on lisättävä solmu (`disruptions.md:212-223`).
- PDB:n status voi laahata todellisen tilan perässä. `disruptionsAllowed` pitää paikkansa vain, kun `observedGeneration` vastaa objektin generaatiota (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:101`, `:176`).
- Jos podi kuuluu useamman PDB:n piiriin, sen häätö estetään kokonaan (`configure-pdb.md:297-300`).

**Solmuvika**
- Kaikki vikaantuneen solmun replikat menetetään kerralla, eikä PDB voi estää sitä.

## 3. Dokumentoidut suositukset
- Aseta PDB:hen `unhealthyPodEvictionPolicy: AlwaysAllow`. Silloin drainia eivät estä podit, jotka ovat esimerkiksi tilassa `CrashLoopBackOff` tai eivät raportoi `Ready`-tilaa. Oletusarvo on `IfHealthyBudget` (`disruptions.md:138-141`, `configure-pdb.md:242-275`).
- Suosi PDB:ssä `maxUnavailable`-kenttää `minAvailable`-kentän sijaan, koska se mukautuu replikamäärän muutoksiin. Kuudella replikalla `maxUnavailable: 1` vastaa nykyistä asetusta (`configure-pdb.md:174-176`).
- Tahattomia häiriöitä vastaan: aseta podeille resurssipyynnöt (requests), aja useita replikoita ja hajauta ne anti-affinityllä eri telineisiin tai vyöhykkeille (`disruptions.md:69-79`).
- Varmista klusterin ylläpitäjältä tai palveluntarjoajalta, että heidän työkalunsa noudattavat PDB:tä (`configure-pdb.md:26-27`, `disruptions.md:58-60`).

## 4. Mitä teidän kannattaa muuttaa tai varmistaa
Nämä ovat omia johtopäätöksiäni yllä olevista kohdista:
1. **Muuttakaa Deploymentin `maxUnavailable` arvoon 1**, jos tavoite on 5 replikaa myös päivityksen aikana. Toinen vaihtoehto on `maxUnavailable: 0` ja `maxSurge` ≥ 1, jolloin päivitys tarvitsee klusteriin tilaa ylimääräisille podeille.
2. **Hyväksykää, ettei 5 replikaa voi taata solmuvian aikana pelkällä PDB:llä.** Jos 5 replikan on kestettävä yhden solmun menetys, tarvitaan lisää replikoita ja hajautus. Esimerkiksi 7 replikaa, joista enintään yksi per solmu, kestää yhden solmun kaatumisen. Ilman lisäreplikoita budjetti on jo valmiiksi minimissä esimerkiksi päivityksen aikana, ja solmuvika vie määrän sen alle.
3. Lisätkää PDB:hen `unhealthyPodEvictionPolicy: AlwaysAllow`.
4. Tarkistakaa, ettei ylläpidossa käytetä `--disable-eviction`-valintaa tai podien suoraa poistoa ja että automaatio käyttää Eviction API:a.
5. Varmistakaa, että PDB:n selektori vastaa täsmälleen Deploymentin selektoria eikä mene päällekkäin toisen PDB:n kanssa, ja että readiness-tarkistukset kertovat todellisen palvelukyvyn. PDB laskee terveiksi vain `Ready`-tilassa olevat podit.
6. Varmistakaa, että klusterissa on kapasiteettia sekä korvaaville podeille drainin aikana että `maxSurge`-podeille.

## 5. Puuttuvat tiedot
- Solmujen määrä ja se, miten podit jakautuvat niille. Näistä riippuu, montako replikaa yksi solmuvika vie.
- Deploymentin `maxSurge`-arvo ja klusterin vapaa kapasiteetti.
- PDB:n nykyinen `unhealthyPodEvictionPolicy`, selektori ja mahdolliset päällekkäiset PDB:t.
- Käyttääkö palveluntarjoaja tai automaatio, kuten automaattinen skaalaus tai solmupäivitykset, Eviction API:a.
- Paikallisesta korpuksesta puuttuu sivu `tasks/administer-cluster/safely-drain-node`, johon useampi kohta viittaa. Drainin yksityiskohdat perustuvat siksi `disruptions.md`- ja `kubectl drain` -sivuihin.