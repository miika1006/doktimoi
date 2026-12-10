**Lyhyesti: ei.** PDB, jossa `minAvailable: 5`, suojaa viittä replikaa vain vapaaehtoisilta häiriöiltä, jotka kulkevat Eviction API:n kautta. Solmun drain kuuluu niihin. Rolling update ei kuulu, eikä odottamaton solmuvika. Dokumentaatio sanoo tämän suoraan: *"A disruption budget does not truly guarantee that the specified number/percentage of pods will always be up"* (`docs/tasks/run-application/configure-pdb.md:148-155`).

## Tilanteet yksitellen

| Tilanne | Pitääkö vähintään 5? | Peruste |
|---|---|---|
| **Rolling update, `maxUnavailable: 2`** | **Ei.** Deploymentin rajat sallivat 6 − 2 = **4** käytettävissä olevaa podia. | PDB ei rajoita Deploymentin rolling updatea, vaikka päivityksen takia poistetut tai käyttämättömät podit lasketaan budjettiin (`docs/concepts/workloads/pods/disruptions.md:133-136`). Käytettävissä olevien podien määrän on pysyttävä välillä `replicas - maxUnavailable` … `replicas + maxSurge` (`docs/concepts/workloads/controllers/deployment.md:328-329`, `:1191-1199`). |
| **Solmun drain (`kubectl drain`)** | **Kyllä, ehdoin.** | Evictio sallitaan vain, jos sen jälkeen jää vähintään 5 tervettä podia (`configure-pdb.md:131-132`, `pod-disruption-budget-v1.md:72`). Kun kaikki 6 ovat terveitä, sallittu häiriömäärä on 1. Drain yrittää hylättyjä evictioita uudelleen, kunnes ne onnistuvat tai aikakatkaisu täyttyy (`disruptions.md:111-116`). Ehdot ovat seuraavassa osiossa. |
| **Odottamaton solmuvika** | **Ei.** | PDB ei voi estää tahattomia häiriöitä, mutta ne lasketaan budjettiin (`disruptions.md:130-131`). Esimerkiksi solmu voi kaatua juuri, kun podeja on budjetin minimimäärä, jolloin määrä putoaa alle minimin (`configure-pdb.md:150-153`). |

## Draintakuun ehdot ja poikkeukset

- **Vain Eviction API.** Deploymentin tai podien suora poistaminen ohittaa PDB:n (`disruptions.md:62-65`). Samoin `kubectl drain --disable-eviction` ohittaa PDB-tarkistuksen (`docs/reference/kubectl/generated/kubectl_drain/_index.md:73-76`). Klusterin ylläpitäjän ja palveluntarjoajan työkalujen pitää käyttää Eviction API:a (`disruptions.md:107-109`, `configure-pdb.md:26-27`).
- **Kubeletin resurssipaine-evictio** ei noudata PDB:tä (`docs/concepts/scheduling-eviction/node-pressure-eviction.md:32`). Dokumentaatio luokittelee sen tahattomaksi häiriöksi (`disruptions.md:34`).
- **Priority-preemptio** noudattaa PDB:tä vain parhaan yrityksen periaatteella, ja PDB voi rikkoutua (`docs/concepts/scheduling-eviction/pod-priority-preemption.md:234-238`).
- **Tervettä podia** tarkoittaa podia, jonka `Ready=True` (`configure-pdb.md:238-240`). Ilman toimivaa readiness-tarkistusta "5 tervettä" ei vastaa todellista palvelukykyä.
- **Drain voi jumittua.** Jos podeja on terveenä vain 5, esimerkiksi päivityksen tai solmuvian aikana, sallittu häiriömäärä on 0 ja drain odottaa. Drain jumittuu myös, jos korvaavalle podille ei ole tilaa (`disruptions.md:195-197`, `:212-223`). Jos replikat skaalataan viiteen, `minAvailable` on sama kuin replikamäärä, eikä drain valmistu koskaan (`configure-pdb.md:157-160`).
- **Oletuskäytäntö `IfHealthyBudget`.** Ajossa olevaa mutta ei-tervettä podia, esimerkiksi `CrashLoopBackOff`-tilassa olevaa, ei voi evictoida, jos sovellus on jo häiriintynyt. Tämä voi estää drainin (`configure-pdb.md:254-264`).
- **Valitsimet.** PDB:n valitsimen pitää vastata Deploymentin valitsinta (`configure-pdb.md:50-51`). Jos pod kuuluu useampaan PDB:hen, sen evictio estetään (`configure-pdb.md:297-299`).

## Dokumentoidut suositukset ja mitä niistä seuraa

1. **Päätä, koskeeko 5 replikan vaatimus myös päivityksiä.** Jos koskee, aseta `maxUnavailable: 1` tai `maxUnavailable: 0` yhdessä `maxSurge` ≥ 1 kanssa. `maxUnavailable` ja `maxSurge` eivät saa olla molemmat 0 (`deployment.md:1194`, `:1205`). Tämä on oma johtopäätökseni dokumentoiduista rajoista, ei dokumentin suora suositus.
2. **Aseta PDB:hen `unhealthyPodEvictionPolicy: AlwaysAllow`,** jotta virheellisesti toimivat sovellukset eivät jumita drainia (`disruptions.md:138-141`).
3. **Harkitse PDB:hen `maxUnavailable: 1` `minAvailable: 5`:n sijaan.** Dokumentaatio suosittelee `maxUnavailable`-kenttää, koska se seuraa replikamäärän muutoksia (`configure-pdb.md:174-176`). Silloin myöskään skaalaus viiteen ei estä drainia kokonaan.
4. **Lievennä tahattomia häiriöitä,** koska PDB ei auta niihin. Hajauta replikat räkkeihin tai vyöhykkeisiin anti-affinityllä, määritä resurssipyynnöt ja varaa replikoita (`disruptions.md:69-79`). Kuudesta replikasta jää solmuvian jälkeen 5 vain, jos samalla solmulla on enintään yksi replika eikä muita häiriöitä ole samanaikaisesti käynnissä.
5. **Varmista klusterin ylläpitäjältä tai palveluntarjoajalta,** että heidän työkalunsa kunnioittavat PDB:tä ja mitä automaattisia vapaaehtoisia häiriöitä on käytössä (`disruptions.md:58-59`, `:81-86`).
6. **Varaa klusteriin tilaa korvaaville podeille,** jotta drain ei jumitu (`disruptions.md:212-223`).

## Puuttuvat tiedot

- **`maxSurge`.** Oletus on 25 %, eli 6 replikalla 2 (pyöristetään ylöspäin) (`deployment.md:1205-1206`). Arvo vaikuttaa siihen, onko päivityksen aikana tilaa ylimääräisille podeille.
- Podien jakautuminen solmuille ja vyöhykkeille sekä solmujen määrä ja vapaa kapasiteetti.
- Readiness-probejen laatu.
- Ajavatko klusterissa autoscaler, palveluntarjoajan päivitykset tai priority-preemptio.
- Kubernetes-versio ja onko `PDBUnhealthyPodEvictionPolicy` käytettävissä (`configure-pdb.md:244`).
- Paikallisessa korpuksessa ei ole `safely-drain-node`- eikä `api-eviction`-sivua, joten drainin aikakatkaisujen ja uudelleenyritysten tarkemmat yksityiskohdat jäivät tarkistamatta.