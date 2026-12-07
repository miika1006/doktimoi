Lyhyesti: **ei takaa.** PDB, jossa `minAvailable: 5`, rajoittaa vain Eviction API:n kautta tehtäviä vapaaehtoisia häiriöitä. Normaalissa `kubectl drain` -ajossa se siis pätee. Deploymentin rolling update -päivitystä ja odottamatonta solmuvikaa se ei rajoita.

## Tilanteet yksi kerrallaan

| Tilanne | Pitääkö "vähintään 5"? | Peruste |
|---|---|---|
| **Rolling update, maxUnavailable 2** | **Ei.** Deployment saa pudottaa käytettävissä olevat replikat tasolle 6 − 2 = **4**. | PDB ei rajoita Deploymentin rolling update -päivitystä. Päivityksen takia poistetut tai käyttökelvottomat Podit kuitenkin lasketaan budjettiin (`docs/concepts/workloads/pods/disruptions.md:133-136`). Saatavuuden alaraja on `replicas - maxUnavailable` (`docs/concepts/workloads/controllers/deployment.md:328-329`, `:1191-1199`). |
| **Solmun drain** (`kubectl drain`, Eviction API) | **Kyllä, ehdoin.** Kun kaikki 6 ovat terveitä, sallittuja häiriöitä on 1. Eviction hylätään, jos terveitä jäisi alle 5. | Esimerkki `minAvailable` 5: evictionit sallitaan, kun jäljelle jää vähintään 5 tervettä Podia (`docs/tasks/run-application/configure-pdb.md:131-132`). Drain yrittää hylättyjä evictioneita uudelleen, kunnes onnistuu tai aikakatkaisu täyttyy (`disruptions.md:111-116`). |
| **Odottamaton solmuvika** | **Ei.** PDB ei estä tahattomia häiriöitä, vaikka ne lasketaan budjettiin. | `disruptions.md:130-131`. Dokumentaatio sanoo suoraan, ettei budjetti oikeasti takaa määrää: jos solmu kaatuu, kun joukko on jo minimikoossa, käytettävissä olevia jää alle rajan (`configure-pdb.md:148-155`). Jos samalla solmulla on 2 replikaa, yksi vika vie heti tasolle 4. |

## Dokumentoidut takuut

- PDB rajoittaa samanaikaisesti alhaalla olevien Podien määrää **vapaaehtoisissa** häiriöissä (`disruptions.md:99-101`).
- PDB ylläpitää `currentHealthy ≥ desiredHealthy` -ehtoa estämällä terveiden Podien evictionin (`configure-pdb.md:246-247`).

## Ehdot ja poikkeukset, jotka heikentävät takuuta

- **"Terve" tarkoittaa Readya:** Pod lasketaan terveeksi, kun sillä on `Ready=True`-ehto (`configure-pdb.md:238-239`). Readiness-tarkistuksen laatu ratkaisee siis, mitä "käytettävissä" käytännössä tarkoittaa.
- **Kaikki vapaaehtoiset toimet eivät kunnioita PDB:tä:** Deploymentin tai Podin poistaminen ohittaa sen (`disruptions.md:62-65`). Samoin `kubectl drain --disable-eviction` ohittaa sen (`docs/reference/kubectl/generated/kubectl_drain/_index.md:73-76`).
- **Kubeletin node-pressure-eviction** ei kunnioita PDB:tä eikä `terminationGracePeriodSeconds`-arvoa (`docs/concepts/scheduling-eviction/node-pressure-eviction.md:32-36`).
- **Priority-preemptio** kunnioittaa PDB:tä vain parhaansa mukaan, eli rikkominen on mahdollista (`docs/concepts/scheduling-eviction/pod-priority-preemption.md:230-238`).
- **Drain voi jumittua.** Jos rollout on käynnissä tai yksi Pod on muuten epäterve, sallittuja häiriöitä on 0 ja drain odottaa. Sama käy, jos korvaavalle Podille ei ole kapasiteettia (`disruptions.md:195-197`, `:212-223`).
- **Oletuspolitiikka `IfHealthyBudget`:** CrashLoopBackOff-tilassa olevat tai Readya raportoimattomat Podit voivat estää drainin (`configure-pdb.md:254-264`).
- **Päällekkäiset PDB-selektorit:** jos Podiin osuu useampi PDB, sen eviction estetään kokonaan (`configure-pdb.md:297-300`).

## Dokumentoidut suositukset

- Varmista klusterin omistajalta tai palveluntarjoajalta, että ylläpitotyökalut kunnioittavat PDB:tä eli käyttävät Eviction API:a eivätkä poista Podeja suoraan (`configure-pdb.md:26-27`, `disruptions.md:107-109`, `:58-59`).
- Aseta `unhealthyPodEvictionPolicy: AlwaysAllow`, jotta drain ei jumitu virheellisesti käyttäytyviin Podeihin (`disruptions.md:138-141`).
- Tahattomia häiriöitä vastaan dokumentaatio suosittaa resurssipyyntöjä, replikointia ja replikoiden hajauttamista räkkeihin tai vyöhykkeille anti-affinityllä (`disruptions.md:69-79`).
- `maxUnavailable`-muotoista PDB:tä suositellaan, koska se mukautuu replikamäärän muutoksiin (`configure-pdb.md:174-176`).

## Mitä kannattaa muuttaa tai varmistaa

Nämä ovat omia johtopäätöksiäni yllä olevista kohdista:

1. **Päivitys:** jos 5 on ehdoton alaraja myös rolloutin aikana, laske Deploymentin `maxUnavailable` arvoon 1. Vaihtoehto on `maxUnavailable: 0` ja `maxSurge ≥ 1`; molemmat eivät voi olla 0 (`deployment.md:1194`, `:1205`). Varaa ylimääräisille Podeille kapasiteettia (`deployment.md:328-331`).
2. **Solmuvika:** 6 replikaa ja minimi 5 tarkoittaa, että varaa on vain yksi Pod. Yksi solmuvika drainin tai rolloutin aikana pudottaa tason neljään. Jos 5 halutaan pitää myös vian aikana, nosta replikamäärää ja hajauta Podit niin, ettei yksi solmu tai vyöhyke kanna useaa replikaa.
3. **Drain:** älä tee drainia rolloutin aikana. Kiellä `--disable-eviction` ylläpitokäytännöissä ja varmista, että korvaaville Podeille on kapasiteettia.
4. **Readiness:** varmista, että readiness probe kertoo oikeasti palvelukyvyn, koska PDB laskee terveet Podit sen perusteella.

## Tieto, joka puuttuu

- Podien jakauma solmuille ja vyöhykkeille sekä anti-affinity- ja spread-asetukset.
- Deploymentin `maxSurge`-arvo.
- Käyttääkö ylläpito tai autoskaalaus Eviction API:a.
- `unhealthyPodEvictionPolicy` ja PriorityClass-asetukset.
- Klusterin vapaa kapasiteetti korvaaville Podeille.
- Tarkoitetaanko "käytettävissä olevalla" samaa kuin Ready-tilaa.