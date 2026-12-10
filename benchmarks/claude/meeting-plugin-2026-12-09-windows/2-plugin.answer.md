**Lyhyesti: ei.** PDB, jossa `minAvailable: 5`, rajoittaa vain vapaaehtoisia häätöjä (Eviction API). Kolmesta tilanteesta se suojaa vain drainia, ja sitäkin ehdollisesti. Rolling update -päivityksellänne asetuksella `maxUnavailable: 2` käytettävissä voi olla vain 4 replikaa.

## 1. Deploymentin rolling update: ei takuuta viidestä

- **Dokumentoitu:** Rolling upgraden takia poistetut tai poissa käytöstä olevat podit lasketaan budjettiin, mutta PDB ei rajoita Deploymentia tai StatefulSetia rolling upgraden aikana. Päivityksen aikaiset viat hallitaan workload-resurssin omassa specissä (`concepts/workloads/pods/disruptions.md:92-145`).
- **Dokumentoitu:** Kun `maxUnavailable` on 30 %, vanha ReplicaSet voi pienentyä heti 70 %:iin halutusta määrästä. Käytettävissä on koko päivityksen ajan vähintään 70 % halutuista podeista. Prosenttiarvo pyöristetään alaspäin ja oletus on 25 % (`concepts/workloads/controllers/deployment.md:1183-1310`).
- **Päättely:** Kun replikoita on 6 ja `maxUnavailable: 2`, käytettävissä voi päivityksen aikana olla vain 6 − 2 = **4** podia. PDB ei estä tätä.

## 2. Solmun drain: suojaa ehdollisesti

- **Dokumentoitu takuu:** Kun `minAvailable` on 5, häätö sallitaan vain, jos valitsimen podeista jää vähintään 5 [healthy](#)-podia (`tasks/run-application/configure-pdb.md:106-146`). `kubectl drain` käyttää Eviction APIa ja yrittää hylättyjä häätöjä uudelleen, kunnes podit ovat poissa tai aikakatkaisu täyttyy (`concepts/workloads/pods/disruptions.md:92-145`).
  - **Päättely:** Kuudella replikalla häädettäväksi sallitaan yksi pod kerrallaan.
- **Ehdot ja poikkeukset:**
  - `kubectl drain` käyttää tavallista DELETEä, jos API-palvelin ei tue evictionia (`reference/kubectl/generated/kubectl_drain/_index.md:22-37`).
  - Kaikkia vapaaehtoisia häiriöitä PDB ei rajoita. Deploymentin tai podin poistaminen ohittaa PDB:n (`concepts/workloads/pods/disruptions.md:21-89`). Klusterin ylläpitotyökalujen pitäisi kutsua Eviction APIa eikä poistaa podeja suoraan (`concepts/workloads/pods/disruptions.md:92-145`).
  - Drain jumittuu, jos budjetti ei salli häätöä tai korvaavalle podille ei ole tilaa. Silloin klusteriin on lisättävä solmu (`concepts/workloads/pods/disruptions.md:190-232`).
  - Jos `minAvailable` on sama kuin replikamäärä (6) tai 100 %, drain ei valmistu koskaan (`tasks/run-application/configure-pdb.md:146-160`).
  - **Päättely:** Jos yksikin pod on jo epäterve tai päivitys on kesken, drain pysähtyy.

## 3. Odottamaton solmuvika: ei suojaa

- **Dokumentoitu:** PDB ei voi estää tahattomia häiriöitä, mutta ne lasketaan budjettiin (`concepts/workloads/pods/disruptions.md:92-145`). Laitevika, VM:n katoaminen, kernel panic, verkkopartitio ja resurssipulan aiheuttama häätö ovat tahattomia häiriöitä (`concepts/workloads/pods/disruptions.md:21-89`).
- **Dokumentoitu:** Budjetti ei oikeasti takaa, että määritetty määrä podeja on aina käynnissä. Jos solmu kaatuu, kun podeja on jo minimimäärä, määrä putoaa sen alle (`tasks/run-application/configure-pdb.md:146-160`).

## Dokumentoidut suositukset

- Aseta PDB:lle Unhealthy Pod Eviction Policy -arvoksi `AlwaysAllow`. Oletuksena drain odottaa, että podit tulevat terveiksi (`concepts/workloads/pods/disruptions.md:92-145`).
- Tahattomien häiriöiden varalle: määritä resurssipyynnöt, replikoi sovellus ja hajauta replikat räkkeihin (anti-affinity) tai vyöhykkeisiin (`concepts/workloads/pods/disruptions.md:21-89`).
- Varaa kriittisille palveluille lisäkapasiteettia, jotta podit voidaan ajoittaa heti uudelleen (`tutorials/stateful-application/zookeeper.md:1136-1153`).

## Mitä muuttaa tai varmistaa (omaa päättelyä)

1. **Rolling update:** Jos 5 käytettävissä olevaa on vaatimus, aseta `maxUnavailable: 1`. Vaihtoehto on `maxUnavailable: 0` ja `maxSurge` ≥ 1. Molempia ei saa asettaa nollaksi (`deployment.md:1183-1310`).
2. **Solmuvika:** Varmista, ettei samalla solmulla ole kahta podia. Muuten yksi vika vie määrän alle viiden. Kestääksenne yhden solmun vian, kun yksi pod on jo pois (esim. drainin aikana), tarvitsette lisää replikoita tai varmuuden siitä, että korvaavat podit käynnistyvät nopeasti.
3. Tarkista, että PDB:n valitsin vastaa Deploymentin podeja (`configure-pdb.md:106-146`). Tarkista myös, että ylläpito- ja autoskaalaustyökalut käyttävät Eviction APIa.
4. Varmista, että klusterissa on tilaa korvaaville podeille drainin ja päivityksen aikana.

## Puuttuva tieto

- Podien jakautuminen solmuille ja vyöhykkeille sekä anti-affinity- tai spread-asetukset.
- `maxSurge`-arvo (oletus on 25 %) ja nykyinen `unhealthyPodEvictionPolicy`.
- Klusterin vapaa kapasiteetti.
- Mitkä automaattiset vapaaehtoiset häiriölähteet ovat käytössä, esimerkiksi palveluntarjoajan solmupäivitykset tai autoskaalaus. Dokumentaation mukaan tämä pitää kysyä klusterin ylläpitäjältä tai palveluntarjoajalta (`disruptions.md:21-89`).
- Kubernetes-versio.