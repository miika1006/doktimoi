**Lyhyesti: ei takaa.** Kuuden replikan ja `minAvailable: 5` -asetuksen PodDisruptionBudget (PDB) suojaa viittä replikaa vain vapaaehtoisilta häätöiltä eli Eviction API:n kautta tehdyiltä poistoilta, kuten `kubectl drain`. Se ei rajoita Deploymentin rolling updatea eikä estä solmuvikaa.

## Tilanne kolmessa tapauksessa

| Tilanne | Pitääkö PDB viisi replikaa käytettävissä? | Peruste |
|---|---|---|
| Rolling update, `maxUnavailable: 2` | **Ei.** Deployment saa pudottaa käytettävissä olevat replikat neljään (6 − 2). | PDB-dokumentaation mukaan Deployment ja StatefulSet eivät ole PDB:n rajoittamia rolling updaten aikana. Päivityksen vikojen käsittely määritetään workloadin omassa specissä. Päivityksen poistamat tai käyttökelvottomat Podit lasketaan silti budjettiin (`concepts/workloads/pods/disruptions.md:133-136`). `maxUnavailable` kertoo, montako Podia saa olla poissa päivityksen aikana. Absoluuttinen luku, esim. 5, käytetään sellaisenaan, ja prosenttiarvo pyöristetään alaspäin. Oletus on 25 % (`concepts/workloads/controllers/deployment.md:1189-1194`). |
| Solmun drain | **Kyllä, ehdoin.** | Häätö sallitaan vain, jos sen jälkeen jäljelle jää vähintään viisi tervettä Podia (`tasks/run-application/configure-pdb.md:131-132`). Terve tarkoittaa ehtoa `Ready=True` (`configure-pdb.md:236-240`). `kubectl drain` kutsuu Eviction API:a ja yrittää hylättyjä häätöjä uudelleen, kunnes Podit ovat päättyneet tai aikakatkaisu umpeutuu (`disruptions.md:107-116`). Ehdot on listattu alla. |
| Odottamaton solmuvika | **Ei.** | Tahattomia häiriöitä PDB ei voi estää, mutta ne lasketaan budjettiin (`disruptions.md:128-129`). Dokumentaatio sanoo suoraan, ettei budjetti takaa minimimäärää: jos solmu kaatuu, kun Podeja on jo minimimäärä, käytettävissä olevien määrä laskee sen alle (`configure-pdb.md:148-155`). |

## Ehdot ja poikkeukset drainille

- **Liikkumavaraa on vain yksi Pod.** Kuudesta terveestä Podista voidaan häätää kerrallaan yksi. Jos yksikin Pod on valmiiksi epäterve, häätöjä ei sallita ollenkaan (päätelmä esimerkistä `configure-pdb.md:131-132` ja vastaavasta 5/4-esimerkistä `disruptions.md:118-121`).
- **Ohituskeinot.** `kubectl drain --disable-eviction` poistaa Podit suoraan ja ohittaa PDB-tarkistuksen (`reference/kubectl/generated/kubectl_drain/_index.md:73-77`). Myös Deploymentin tai Podien suora poistaminen ohittaa PDB:n (`disruptions.md:63-65`).
- **Rolling update ja drain samaan aikaan.** Päivityksen alas ajamat Podit lasketaan budjettiin. Siksi päivityksen aikana drain todennäköisesti pysähtyy ja odottaa (päätelmä kohdasta `disruptions.md:133-136`).
- **Epäterveet Podit oletuskäytännöllä.** Oletus on `IfHealthyBudget`. Silloin `CrashLoopBackOff`-tilassa olevat tai Ready-tilaa raportoimattomat Podit voivat estää drainin (`configure-pdb.md:242-264`).
- **Ristiriita dokumentaatiossa.** Kohta `configure-pdb.md:90-91` sanoo, että kokonaisluku-`minAvailable` tarkoittaa Podien olevan aina käytettävissä "even during a disruption". Saman tiedoston huomautus `configure-pdb.md:148-155` kumoaa tämän. Huomautus on se, joka pätee.

## Dokumentaation suositukset

- **Käytä `AlwaysAllow`-käytäntöä.** Dokumentaatio suosittaa asetusta `unhealthyPodEvictionPolicy: AlwaysAllow`, jotta drain pystyy häätämään virheellisesti toimivat Podit (`disruptions.md:138-141`). Kenttä on beta-tasoinen ja vaatii feature gaten `PDBUnhealthyPodEvictionPolicy`, joka on oletuksena päällä (`reference/kubernetes-api/policy-resources/pod-disruption-budget-v1.md:81-93`).
- **Harkitse `maxUnavailable`-kenttää PDB:ssä.** `minAvailable`-kentän sijaan suositellaan `maxUnavailable`-kenttää, koska se mukautuu automaattisesti replikamäärän muutoksiin (`configure-pdb.md:174-176`).
- **Varaudu tahattomiin häiriöihin.** Pyydä tarvittavat resurssit, replikoi sovellus ja hajauta replikat räkkeihin anti-affinityllä tai useaan vyöhykkeeseen (`disruptions.md:67-78`).
- **Varaa ylimääräistä kapasiteettia.** Kriittisille palveluille kannattaa varata lisäkapasiteettia, jotta Podit voidaan ajoittaa heti uudelleen (`tutorials/stateful-application/zookeeper.md:1151-1153`).

## Mitä kannattaa muuttaa tai varmistaa

1. **Rolling update.** Jos tavoite on vähintään viisi replikaa myös päivityksen aikana, aseta Deploymentiin `maxUnavailable: 1`. Voit myös käyttää arvoa `0` yhdessä `maxSurge` ≥ 1 -asetuksen kanssa, sillä molemmat eivät saa olla 0 (`deployment.md:1191-1203`). Nykyinen arvo 2 rikkoo tavoitteen PDB:stä riippumatta.
2. **Solmuvika.** Varmista, ettei yhdellä solmulla tai vyöhykkeellä ole enempää kuin yksi replika. Muuten yksi vika vie määrän alle viiden. Tämä ehto on päätelmä, ja se tarkoittaa käytännössä anti-affinityä tai vyöhykehajautusta. Vaihtoehtoisesti nosta replikamäärää.
3. **Drain.** Varmista, ettei ylläpito tai automaatio käytä valitsinta `--disable-eviction` eikä poista Podeja suoraan. Lisää PDB:hen `unhealthyPodEvictionPolicy: AlwaysAllow` ja varmista, että klusterissa on tilaa ajoittaa häädetyt Podit uudelleen.
4. **Valitsin.** Varmista, että PDB:n `selector` vastaa Deploymentin valitsinta (`disruptions.md:123-124`).

## Puuttuvat tiedot

- Miten kuusi replikaa on nyt jakautunut solmuille ja vyöhykkeille.
- Deploymentin `maxSurge`-arvo. Oletus on 25 % eli 2, koska pyöristys on ylöspäin (`deployment.md:1201-1205`).
- `minReadySeconds`-arvo ja readiness-probet. Ne ratkaisevat, milloin Pod lasketaan käytettävissä olevaksi tai terveeksi (`deployment.md:1323-1328`).
- Ajavatko ylläpitäjä tai palveluntarjoaja automaattisia vapaaehtoisia häiriöitä, esimerkiksi node-autoskaalausta tai solmupäivityksiä, ja kunnioittavatko ne Eviction API:a (`disruptions.md:56-58`, `80-86`).
- Kubernetes-versio ja feature gaten tila. Ne määräävät, onko `unhealthyPodEvictionPolicy` käytettävissä.