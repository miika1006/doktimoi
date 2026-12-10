**Lyhyesti:** Ei takaa. PDB (`minAvailable: 5`) rajoittaa vain Eviction API:n kautta tehtäviä vapaaehtoisia häiriöitä. Kolmesta tilanteesta se suojaa vain solmun drainia, ja sitäkin vain tietyin ehdoin. Rolling update voi nykyisellä `maxUnavailable: 2` -asetuksella pudottaa käytettävissä olevat replikat neljään. Odottamattomalta solmuvialta PDB ei suojaa lainkaan.

## 1. Deploymentin rolling update: ei takuuta viidestä replikasta

**Dokumentoitu:**
- Rolling updatessa poistuvat tai käyttökelvottomat Podit lasketaan budjettiin, mutta PDB ei rajoita Deploymentia tai StatefulSetiä rolling updaten aikana. Päivityksen aikaista saatavuutta säädetään työkuormaresurssin omassa specissä (`docs/concepts/workloads/pods/disruptions.md:133-136`).
- `maxUnavailable` on päivityksen aikana käyttökelvottomien Podien enimmäismäärä. Prosenttiarvo pyöristetään alaspäin, ja oletus on 25 % (`docs/concepts/workloads/controllers/deployment.md:1191-1194`).
- `availableReplicas` pysyy välillä `replicas - maxUnavailable` … `replicas + maxSurge`. Terminoituvia Podeja ei lasketa mukaan (`deployment.md:327-331`).

**Johtopäätös:** 6 − 2 = 4, eli päivityksen aikana voi olla vain neljä käytettävissä olevaa replikaa, vaikka PDB on olemassa.

**Muutettava:**
- `maxUnavailable: 1` pitää vähintään 5 replikaa käytettävissä.
- `maxUnavailable: 0` ja `maxSurge: 1` (tai enemmän) pitää kaikki 6 käytettävissä, mutta vaatii klusterista tilaa ylimääräiselle Podille.
- Molemmat kentät eivät voi olla samaan aikaan 0 (`deployment.md:1194`, `1205`).

## 2. Solmun drain: suojaa, mutta vain ehdoin

**Dokumentoitu takuu:**
- `kubectl drain` käyttää Eviction API:a. Jos eviction-pyyntö hylätään, drain yrittää uudelleen, kunnes Podit ovat poistuneet tai aikakatkaisu täyttyy (`disruptions.md:111-116`).
- `minAvailable: 5` sallii evictionin vain, jos jäljelle jää vähintään 5 healthy-Podia (`docs/tasks/run-application/configure-pdb.md:131-132`).
- Kuudella healthy-replikalla häiriöitä sallitaan siis yksi kerrallaan. Seuraava eviction odottaa, kunnes korvaava Pod on Ready-tilassa (vrt. esimerkki `disruptions.md:195-210`).
- "Healthy" tarkoittaa, että Podilla on ehto `Ready=True` (`configure-pdb.md:238-240`).

**Ehdot ja poikkeukset:**
- `kubectl drain --disable-eviction` poistaa Podit suoraan ja ohittaa PDB:n (`docs/reference/kubectl/generated/kubectl_drain/_index.md:76`).
- Podien tai Deploymentin suora poistaminen ohittaa PDB:n (`disruptions.md:62-65`).
- Klusterin ylläpitäjän ja palveluntarjoajan työkalujen pitää käyttää Eviction API:a (`disruptions.md:107-109`). Tämä on varmistettava heiltä (`configure-pdb.md:26-27`).
- Jos klusterissa ei ole tilaa korvaavalle Podille, drain jumittuu (`disruptions.md:212-223`).
- Oletuspolitiikka `IfHealthyBudget` voi estää drainin, jos jokin Pod on esimerkiksi `CrashLoopBackOff`-tilassa (`configure-pdb.md:254-264`).
- Podit, jotka ovat `Pending`-, `Succeeded`- tai `Failed`-vaiheessa, voidaan aina evictata (`configure-pdb.md:276-278`).
- **Päätelmä:** rolling updaten aikana käyttökelvottomat Podit kuluttavat budjettia (`disruptions.md:133-134`). Jos drain osuu samaan aikaan päivityksen kanssa, sallittuja häiriöitä on 0 ja drain odottaa.

## 3. Odottamaton solmuvika: ei suojaa

**Dokumentoitu:**
- PDB ei voi estää tahattomia häiriöitä. Ne kuitenkin lasketaan budjettiin (`disruptions.md:130-131`).
- Budjetti ei takaa minimimäärää. Jos solmu kaatuu, kun Podeja on jo minimimäärä, käytettävissä olevien määrä laskee sen alle (`configure-pdb.md:148-155`).
- Myös nämä ohittavat PDB:n:
  - kubeletin node-pressure eviction (`docs/concepts/scheduling-eviction/node-pressure-eviction.md:32-34`)
  - prioriteettiin perustuva preemption, jossa PDB:n kunnioittaminen on vain best effort (`docs/concepts/scheduling-eviction/pod-priority-preemption.md:230-238`, `disruptions.md:86-89`).

**Suositus:**
- Määritä Podeille resurssipyynnöt (requests).
- Hajauta replikat räkkien tai vyöhykkeiden välille anti-affinityllä (`disruptions.md:69-79`).
- **Päätelmä:** jos yksi solmu ajaa kahta replikaa, sen kaatuminen pudottaa käytettävissä olevat neljään. Viiden replikan pitäminen yhden solmuvian aikana vaatii, että replikat on hajautettu. Jos vika osuu drainin tai päivityksen ajalle, tarvitaan lisäksi enemmän kuin kuusi replikaa.

## Mitä muuttaa ja varmistaa

1. **Muuta** Deploymentin `maxUnavailable` arvoon 1, tai käytä `0` + `maxSurge ≥ 1`.
2. **Harkitse** PDB:hen `maxUnavailable: 1` minimimäärän sijaan. Kuudella replikalla se tarkoittaa samaa kuin `minAvailable: 5`, mutta mukautuu automaattisesti replikamäärän muutoksiin, ja dokumentaatio suosittelee sitä (`configure-pdb.md:174-176`). Säilytä sama selector kuin Deploymentilla (`configure-pdb.md:50-51`).
3. **Suositus:** aseta `unhealthyPodEvictionPolicy: AlwaysAllow`, jotta virheellisesti toimivat Podit eivät estä drainia (`disruptions.md:138-141`).
4. **Varmista** ylläpitäjältä, että drain ja automaattiset työkalut käyttävät Eviction API:a eivätkä `--disable-eviction`-valintaa. Selvitä samalla, mitkä vapaaehtoisten häiriöiden lähteet klusterissa ovat käytössä (`disruptions.md:58-59`, `81-87`).
5. **Varmista** kapasiteetti: tilaa korvaaville Podeille drainin aikana ja `maxSurge`-Podeille päivityksen aikana.
6. **Hajauta** replikat anti-affinityllä tai vyöhykkeille, ja mitoita replikamäärä solmuvian varalle.

## Puuttuvat tiedot

- Miten 6 replikaa jakautuvat solmuille ja vyöhykkeille.
- Nykyinen `maxSurge`-arvo (oletus 25 %, 6 replikalla pyöristys ylöspäin 2).
- Käytetäänkö `minReadySeconds`-asetusta. Deploymentin "available" ja PDB:n "healthy" (`Ready`) eivät välttämättä tarkoita samaa. Ero on päätelmäni, eikä haetuissa kohdissa kerrota sitä suoraan.
- Klusterin vapaa kapasiteetti.
- Käytetäänkö PriorityClass-asetuksia tai node autoscaleria.
- Onko kyse yhdestä sovelluskokonaisuudesta, jota "viisi replikaa" koskee, vai kuormitusvaatimuksesta. Tämä vaikuttaa siihen, riittääkö PDB:n Ready-määritelmä.