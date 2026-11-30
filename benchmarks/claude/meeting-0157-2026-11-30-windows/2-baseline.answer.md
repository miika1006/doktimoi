Lyhyt vastaus: ei takaa. PDB (`minAvailable: 5`) koskee vain vapaaehtoisia häiriöitä, jotka kulkevat Eviction API:n kautta. Siksi se suojaa käytännössä vain drain-operaatiota. Rolling update ja odottamaton solmuvika voivat molemmat pudottaa käytettävät replikat alle viiden.

Viittaukset ovat polkuja kansioon `docs\`.

## 1. Tilanne skenaarioittain

| Skenaario | Pitääkö viisi replikaa? | Dokumentoitu peruste |
|---|---|---|
| Deploymentin rolling update, `maxUnavailable: 2` | **Ei.** Deployment saa pudottaa käytettävät replikat määrään 6 − 2 = **4**. | PDB ei rajoita Deploymentin rolling updatea, vaikka päivityksen aikana poissa olevat Podit lasketaan budjettiin. Päivityksen käytöksen määrää workloadin oma spec (`concepts\workloads\pods\disruptions.md:133-136`). `availableReplicas` pidetään välillä `replicas - maxUnavailable` ja `replicas + maxSurge` (`concepts\workloads\controllers\deployment.md:328-329`, myös `:1191-1199`). |
| Solmun drain (`kubectl drain`) | **Kyllä, ehdoin.** Kun kaikki 6 ovat terveitä, sallittuja häiriöitä on 6 − 5 = **1**. Häätö sallitaan vain, jos jäljelle jää vähintään 5 tervettä Podia. | `tasks\run-application\configure-pdb.md:131-132`. Drain yrittää hylättyjä häätöjä uudelleen, kunnes ne onnistuvat tai aikakatkaisu täyttyy (`concepts\workloads\pods\disruptions.md:111-116`). |
| Odottamaton solmuvika | **Ei.** PDB ei voi estää tahattomia häiriöitä, mutta ne lasketaan budjettiin. | `concepts\workloads\pods\disruptions.md:130-131`. Dokumentti antaa juuri tämän esimerkin: jos solmu kaatuu, kun replikoita on jo minimimäärä, käytettävien määrä putoaa sen alle (`tasks\run-application\configure-pdb.md:148-155`). |

## 2. Dokumentoidut takuut
- PDB rajoittaa sitä, kuinka monta Podia voi olla yhtä aikaa poissa **vapaaehtoisten** häiriöiden vuoksi (`concepts\workloads\pods\disruptions.md:99-101`).
- Eviction API sallii häädön vain, jos jäljelle jää vähintään `minAvailable` **tervettä** Podia. Terveeksi lasketaan Pod, jolla on `Ready=True` (`tasks\run-application\configure-pdb.md:131-132`, `:238-240`).
- Häädetty Pod sammutetaan hallitusti ja sen `terminationGracePeriodSeconds` huomioidaan (`concepts\workloads\pods\disruptions.md:143-145`).

## 3. Ehdot ja poikkeukset, joissa PDB ei suojaa
- Deploymentin tai Podin poistaminen suoraan ohittaa PDB:n (`concepts\workloads\pods\disruptions.md:62-65`).
- `kubectl drain --disable-eviction` poistaa Podit häätämisen sijaan ja ohittaa PDB-tarkistuksen (`reference\kubectl\generated\kubectl_drain\_index.md:73-76`).
- PDB:tä noudattavat vain työkalut, jotka käyttävät Eviction API:a (`concepts\workloads\pods\disruptions.md:107-109`). Siksi klusterin omistajalta tai palveluntarjoajalta on varmistettava, että heidän työkalunsa noudattavat PDB:tä (`tasks\run-application\configure-pdb.md:26-27`).
- Kubelet ei noudata PDB:tä, kun se häätää Podeja solmun resurssipaineen vuoksi (`concepts\scheduling-eviction\node-pressure-eviction.md:32-33`).
- Prioriteettipohjaisessa preemptiossa PDB:n noudattaminen on vain best effort. Jos sopivaa uhria ei löydy, Pod poistetaan PDB:stä huolimatta (`concepts\scheduling-eviction\pod-priority-preemption.md:230-238`).
- Drain voi jumittua:
  - Jos korvaavalle Podille ei ole tilaa muilla solmuilla, drain pysähtyy, ja ylläpitäjän on lisättävä solmu (`concepts\workloads\pods\disruptions.md:212-223`).
  - Oletuspolitiikalla `IfHealthyBudget` drain odottaa, että sovelluksen Podit muuttuvat terveiksi. Esimerkiksi `CrashLoopBackOff`-tilassa olevat Podit voivat estää drainin (`tasks\run-application\configure-pdb.md:254-264`).
- Rolling update ja drain yhtä aikaa: päivityksen vuoksi poissa olevat Podit kuluttavat budjettia (`concepts\workloads\pods\disruptions.md:133-134`). Kun käytettäviä on päivityksen aikana vain 4–5, sallittuja häiriöitä on 0, joten drain odottaa. Tämä on johtopäätös dokumentoiduista säännöistä, ei suoraan dokumentoitu esimerkki.

## 4. Dokumentoidut suositukset
- Aseta PDB:hen `unhealthyPodEvictionPolicy: AlwaysAllow`, jotta drain voi häätää huonosti toimivat Podit (`concepts\workloads\pods\disruptions.md:138-141`).
- Käytä PDB:ssä mieluummin `maxUnavailable`-arvoa, koska se mukautuu automaattisesti replikamäärän muutoksiin (`tasks\run-application\configure-pdb.md:174-176`).
- Tahattomia häiriöitä vastaan dokumentti suosittelee kolmea keinoa (`concepts\workloads\pods\disruptions.md:69-79`):
  - riittävät resurssipyynnöt (requests)
  - replikointi
  - Podien hajauttaminen eri räkkeihin tai vyöhykkeisiin anti-affinityllä.
- PDB:n selektorin on oltava sama kuin Deploymentin `.spec.selector` (`tasks\run-application\configure-pdb.md:50-51`). Vältä päällekkäisiä PDB:itä, koska Eviction API estää kokonaan sellaisen Podin häätämisen, jota useampi PDB kattaa (`tasks\run-application\configure-pdb.md:297-300`).

## 5. Mitä teidän kannattaa muuttaa tai varmistaa
Nämä ovat johtopäätöksiä yllä olevista dokumentoiduista säännöistä:
1. **Pienennä Deploymentin `maxUnavailable` arvoon 1, jos tavoite on vähintään 5 replikaa myös päivityksen aikana.** Vaihtoehto on `maxUnavailable: 0` ja `maxSurge` ≥ 1. Molemmat eivät saa olla nollia (`concepts\workloads\controllers\deployment.md:1194`, `:1205`). Lisäkapasiteettia tarvitaan, koska terminoituvat Podit kuluttavat resursseja vielä hetken (`concepts\workloads\controllers\deployment.md:328-331`).
2. **Hajauta replikat eri solmuille ja vyöhykkeille.** Silloin yksi solmuvika vie vain yhden replikan, mikä on ainoa keino rajata tahattomia häiriöitä.
3. **Varmista, että klusterissa on tilaa korvaaville Podeille drainin aikana.**
4. Lisää PDB:hen `unhealthyPodEvictionPolicy: AlwaysAllow` ja varmista, että readiness-tarkistus antaa oikean `Ready`-tilan.
5. Varmista, että klusterin ylläpito ja autoscaler käyttävät Eviction API:a. Älä käytä `--disable-eviction`-valitsinta.

## 6. Puuttuva tieto
Seuraavia tietoja ei ole kysymyksessä, eikä dokumentaatio voi niitä kertoa:
- solmujen määrä ja replikoiden sijoittelu (onko useampi replika samalla solmulla)
- Deploymentin nykyinen `maxSurge`-arvo
- klusterin vapaa kapasiteetti
- käytetäänkö klusterissa automaattisia vapaaehtoisia häiriöitä, kuten autoscaleria tai solmupäivityksiä, ja noudattavatko ne PDB:tä
- käytetäänkö PriorityClass-luokkia (preemptio)
- tarvitaanko viisi replikaa myös solmuvian aikana. Jos tarvitaan, pelkkä PDB ei riitä, vaan tarvitaan lisää replikoita tai parempi hajautus. Dokumentaatio ei anna tähän lukuarvoa.