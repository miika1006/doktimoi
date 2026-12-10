**Lyhyesti:** Ei takaa. `minAvailable: 5` rajoittaa vain Eviction API:n kautta tehtäviä vapaaehtoisia häiriöitä, kuten `kubectl drain` -komentoa. Se ei rajoita Deploymentin rolling updatea, eikä se suojaa odottamattomalta solmuvialta. Nykyisillä asetuksilla rolling update saa pudottaa käytettävät replikat neljään.

Rivit viittaavat `docs`-hakemiston tiedostoihin.

## 1. Rolling update (`maxUnavailable: 2`)

**Dokumentoitu:**
- PDB ei rajoita Deploymentia rolling updaten aikana. Päivitystä ohjaavat Deploymentin omat asetukset (`concepts/workloads/pods/disruptions.md:133-136`).
- Deployment pitää käytettäviä Podeja vähintään `replicas - maxUnavailable` (`concepts/workloads/controllers/deployment.md:328-329`, `:1191-1199`). Teillä 6 − 2 = **4**.
- Ehto: kokonaisluku `maxUnavailable` ja `maxSurge` eivät voi olla molemmat 0. Prosenttiarvona `maxUnavailable` pyöristetään alaspäin ja `maxSurge` ylöspäin (`deployment.md:1192-1194`, `:1204-1206`). Oletusarvo on 25 % (`:1194`).
- Päivityksen takia poistetut tai käytöstä poissa olevat Podit lasketaan silti PDB:n budjettiin (`disruptions.md:133-134`). Päätelmä: jos päivitys pudottaa käytettävät Podit 4:ään, PDB ei salli yhtään evictiota. Silloin päivityksen kanssa samaan aikaan ajettu drain jumittuu.

**Muutos:** Aseta `maxUnavailable: 1` ja `maxSurge` vähintään 1, jos haluatte päivityksen aikanakin vähintään 5 käytettävää replikaa. Tämä on johdettu edellisistä luvuista.

## 2. Solmun drain

**Dokumentoitu takuu ja ehdot:**
- `kubectl drain` käyttää Eviction API:a. Evictio sallitaan vain, jos sen jälkeen jää vähintään 5 tervettä Podia (`tasks/run-application/configure-pdb.md:131-132`; `reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:72`). Kuudella terveellä replikalla tämä tarkoittaa **yhtä häiriötä kerrallaan**.
- "Terve" tarkoittaa Podia, jonka `Ready`-ehto on `True` (`configure-pdb.md:238-240`). Deploymentin "available" on eri asia, koska siihen vaikuttaa `minReadySeconds` (`deployment.md:1325-1327`).
- Hylätyt evictiot yritetään uudelleen, kunnes kaikki Podit ovat päättyneet tai aikakatkaisu täyttyy (`disruptions.md:111-116`).
- Jos solmulla on kaksi replikaa, toisen evictio odottaa, kunnes korvaava Pod on Ready. Jos korvaavalle ei ole tilaa klusterissa, drain jumittuu ja klusteriin on lisättävä solmu (`disruptions.md:206-223`).

**Poikkeukset, joissa PDB ohitetaan:**
- `kubectl drain --disable-eviction` ohittaa PDB-tarkistuksen (`reference/kubectl/generated/kubectl_drain/_index.md:73-76`).
- Podien tai Deploymentin suora poistaminen ohittaa PDB:n (`disruptions.md:62-65`).
- Ylläpitotyökalujen pitää käyttää Eviction API:a (`disruptions.md:107-109`). Varmistakaa klusterin ylläpitäjältä tai palveluntarjoajalta, että niiden työkalut kunnioittavat PDB:tä (`configure-pdb.md:26-27`, `disruptions.md:81-89`).
- Päällekkäisten PDB:iden kattamia Podeja ei voi evictoida lainkaan (`configure-pdb.md:297-299`).

**Suositus:**
- Asettakaa `unhealthyPodEvictionPolicy: AlwaysAllow` (`disruptions.md:138-141`). Oletus `IfHealthyBudget` voi jumittaa drainin, jos Podit ovat esimerkiksi `CrashLoopBackOff`-tilassa (`configure-pdb.md:248-264`).

## 3. Odottamaton solmuvika

**Dokumentoitu: ei takuuta.**
- PDB ei voi estää tahattomia häiriöitä, mutta ne lasketaan budjettiin (`disruptions.md:130-131`).
- Jos solmu kaatuu, kun replikoita on jo minimimäärä, käytettävien määrä putoaa minimin alle (`configure-pdb.md:148-155`).
- Kubelet ei noudata PDB:tä node-pressure-evictiossa. Kovilla raja-arvoilla Podin lopetusaika on 0 s (`concepts/scheduling-eviction/node-pressure-eviction.md:32-36`).
- Ennaltaehkäisyssä (preemption) PDB:tä noudatetaan vain "best effort" (`concepts/scheduling-eviction/pod-priority-preemption.md:230-238`).

**Suositukset:**
- Määrittäkää Podeille resurssipyynnöt (`disruptions.md:71`).
- Hajauttakaa replikat solmuille tai vyöhykkeille anti-affinityllä (`disruptions.md:75-79`). Yhden solmun vika vie niin monta replikaa kuin sillä solmulla on.

## Muutettavaa ja varmistettavaa

1. Muuttakaa Deploymentin `maxUnavailable` arvosta 2 arvoon 1 ja pitäkää `maxSurge` ≥ 1.
2. Harkitkaa PDB:hen muotoa `maxUnavailable: 1`. Kuudella replikalla se vastaa nykyistä asetusta, ja dokumentaatio suosittelee sitä, koska se mukautuu replikamäärän muutoksiin (`configure-pdb.md:174-176`).
3. Asettakaa `unhealthyPodEvictionPolicy: AlwaysAllow`.
4. Tarkistakaa, että PDB:n selector on sama kuin Deploymentin `.spec.selector` (`configure-pdb.md:50-51`) ja ettei PDB:itä ole päällekkäin.
5. Varmistakaa, että ylläpitotyökalut käyttävät Eviction API:a eikä kukaan käytä `--disable-eviction`-valintaa.
6. Varmistakaa readiness probet, koska PDB laskee terveiksi vain Ready-tilassa olevat Podit.
7. Varmistakaa, että klusterissa on tilaa korvaaville Podeille.
8. Hajauttakaa replikat, jos tavoite koskee myös solmuvikoja.

## Puuttuvat tiedot

- Solmujen määrä ja replikoiden jakautuminen niille.
- Nykyinen `maxSurge`-arvo.
- Klusterin vapaa kapasiteetti.
- Ajaako klusterin automaatio tai autoscaler drainia, ja käyttääkö se Eviction API:a.
- Muuttaako HPA replikamäärää.
- PriorityClass-asetukset.
- Kubernetes-versio: `PDBUnhealthyPodEvictionPolicy`-ominaisuuden tila näkyy dokumentissa vain shortcodena (`configure-pdb.md:244`).