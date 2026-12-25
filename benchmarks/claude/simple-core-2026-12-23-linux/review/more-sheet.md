# Blind review

## node-api na-09

**Question:** How does the cluster module distribute incoming connections by default, and is it the same on every OS?

**Reference answer:** Round-robin (SCHED_RR) everywhere except Windows, where scheduling is left to the OS.

**Expected sources:** cluster.md

### B-38738b

> Answer: By default the primary process uses round-robin: it listens on the port, accepts connections and hands them to workers in turn, with some logic to avoid overloading a worker. This is not the same on every OS. Round-robin (`SCHED_RR`) is the default everywhere except Windows. Windows will switch to it once libuv can distribute IOCP handles without a large performance cost. The policy is effectively fixed once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
> Sources: cluster.md:90-105, cluster.md:879-892

### B-a6b5d7

> Answer: Round-robin (`SCHED_RR`): the primary process accepts new connections and hands them to the workers in turn, with some logic to avoid overloading a worker. It is not the same on every OS. Round-robin is the default everywhere except Windows. The other policy is `SCHED_NONE`, which leaves distribution to the OS. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. The policy is effectively frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
> Sources: cluster.md:90-115, cluster.md:879-892

### B-f61fec

> Answer: The default is round-robin (`SCHED_RR`). The primary process listens on the port, accepts connections and hands them to workers in turn, with some logic to avoid overloading a worker. It is not the same on every OS: round-robin is the default everywhere except Windows. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. The setting is global and effectively frozen once the first worker is spawned or `setupPrimary()` is called.
> Sources: cluster.md:879-892, cluster.md:90-105

### B-350f41

> Answer: By default it uses round-robin (`SCHED_RR`). The primary process accepts connections and spreads them across the workers, with some logic to avoid overloading a worker. This is not the same on every OS: Windows is the exception and leaves distribution to the OS (`SCHED_NONE`). The policy is a global setting and is effectively frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
> Sources: cluster.md:90-105, cluster.md:879-892

### B-d244dd

> Answer: By default it uses round-robin (`SCHED_RR`): the primary process accepts connections and spreads them across workers, avoiding overloading any one worker. This is not the same on every OS. Windows is the exception, and it will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. The other policy, `SCHED_NONE`, leaves distribution to the OS. The setting is frozen once the first worker is spawned or `setupPrimary()` is called.
> Sources: cluster.md:879-892, cluster.md:90-105

## node-api na-10

**Question:** Does util.parseArgs fail when it sees an option I did not declare?

**Reference answer:** Yes by default: strict defaults to true, so unknown arguments or wrong types throw.

**Expected sources:** util.md

### B-7cfa44

> Answer: Yes, by default. `strict` defaults to `true`, and in that mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Set `strict: false` to stop this.
> Sources: util.md:1509-1512, errors.md:2418-2427

### B-2d9011

> Answer: Yes, by default. `strict` defaults to `true`, and then an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
> Sources: util.md:1508-1516, errors.md:2418-2429

### B-63c3b3

> Answer: Yes, by default, because `strict` defaults to `true`. With strict mode on, an option that isn't configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Setting `strict: false` turns this off.
> Sources: util.md:1503-1516, errors.md:2418-2429

### B-117ca4

> Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. It also throws when an argument does not match the configured `type`. If you set `strict: false`, it does not throw.
> Sources: util.md:1509-1512, errors.md:2418-2427

### B-70f11d

> Answer: Yes, by default. `strict` defaults to `true`, and then an option not declared in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` no error is thrown.
> Sources: util.md:1509-1516, errors.md:2418-2429

## node-api na-11

**Question:** Which file open flag appends but refuses to open an existing path?

**Reference answer:** 'ax' (append) and 'ax+' (read and append) fail if the path exists.

**Expected sources:** fs.md

### B-1744b0

> Answer: `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending.
> Sources: fs.md:8281-8295

### B-1cb521

> Answer: `'ax'`, which works like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending.
> Sources: fs.md:8281-8300

### B-ffd15c

> Answer: `'ax'`, which is like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending.
> Sources: fs.md:8281-8300

### B-4ba1bc

> Answer: `'ax'`: like `'a'` (append) but fails if the path exists. `'ax+'` does the same with reading and appending.
> Sources: fs.md:8281-8294

### B-9ee273

> Answer: `'ax'` works like `'a'` but fails if the path exists. `'ax+'` is the read-and-append version.
> Sources: fs.md:8281-8300

## node-api na-13

**Question:** Which dns convenience function returns certificate authority authorization records?

**Reference answer:** dns.resolveCaa() (rrtype CAA).

**Expected sources:** dns.md

### B-ede501

> Answer: `dns.resolveCaa()`, also available as `resolver.resolveCaa()`.
> Sources: dns.md:119-130, dns.md:1639-1649

### B-8ddc4b

> Answer: `dns.resolveCaa()`, which is the same as `dns.resolve()` with rrtype `'CAA'`. The promises version is `dnsPromises.resolveCaa()`.
> Sources: dns.md:432-437, dns.md:1194-1199

### B-9f197b

> Answer: `dns.resolveCaa(hostname, callback)` returns them. The promise version is `dnsPromises.resolveCaa(hostname)`. It is the shortcut for `rrtype` `'CAA'`.
> Sources: dns.md:611-615, dns.md:1293-1307, dns.md:432-437

### B-e2e1b8

> Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)`. It returns certification authority authorization records, for example `{critical: 0, iodef: ...}`. The equivalent long form is `dns.resolve()` with rrtype `'CAA'`.
> Sources: dns.md:611-615, dns.md:432-437, dns.md:1293-1307

### B-afaed4

> Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve `CAA` records, for example `[{critical: 0, iodef: 'mailto:pki@example.com'}, {critical: 128, issue: 'pki.example.com'}]`.
> Sources: dns.md:611-615, dns.md:1293-1307

## node-api na-17

**Question:** If I set the old-generation heap limit for a Worker and also pass --max-old-space-size, which one wins?

**Reference answer:** The command-line flag --max-old-space-size overrides resourceLimits.maxOldGenerationSizeMb.

**Expected sources:** worker_threads.md

### B-d228bc

> Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
> Sources: worker_threads.md:1177-1184

### B-5ec8e7

> Answer: `--max-old-space-size` wins: if that command-line argument is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`. V8 options such as `--max-old-space-size` are not supported in the Worker's own `execArgv`.
> Sources: worker_threads.md:1177-1182, worker_threads.md:1148-1150

### B-01cfd9

> Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides the Worker's `maxOldGenerationSizeMb`. These limits apply only to the JS engine. The process may still abort if the system as a whole runs out of memory.
> Sources: worker_threads.md:1177-1184

### B-debef0

> Answer: The command-line `--max-old-space-size` wins: it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
> Sources: worker_threads.md:1177-1184, worker_threads.md:1143-1150

### B-7a8d3b

> Answer: `--max-old-space-size` wins. If it is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
> Sources: worker_threads.md:1177-1182

## node-api na-18

**Question:** Why is checking with fs.exists before opening a file discouraged?

**Reference answer:** It introduces a race condition between check and use; open directly and handle the error. fs.access() is preferred for existence checks.

**Expected sources:** fs.md

### B-a5c5d1

> Answer: It creates a race condition, because other processes may change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it doesn't exist.
> Sources: fs.md:2754-2770

### B-96279a

> Answer: It creates a race condition, because another process can change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist.
> Sources: fs.md:2754-2758

### B-8b4d7b

> Answer: Checking first creates a race condition, because other processes can change the file's state between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it doesn't exist.
> Sources: fs.md:2754-2770

### B-02aa2d

> Answer: It creates a race condition, because another process may change the file between the check and the open. Open, read or write the file directly and handle the error if it does not exist.
> Sources: fs.md:2754-2758

### B-cce217

> Answer: It creates a race condition, because another process can change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist. The same advice applies to `fs.access()`.
> Sources: fs.md:2754-2770, fs.md:1984-1996

## mixed-notes mn-19

**Question:** What should I not put in the Digitraffic-User header?

**Reference answer:** No personal information such as a name or email address; use an application or nickname identifier.

**Expected sources:** pages/ohjeita-en.md

### B-bc17f2

> Answer: Do not put any personal information in it, such as a person's name or email address. It should identify the user party and/or application. The Finnish version adds that you can use a nickname, for example `Junamies/FoobarApp 1.0`.
> Sources: pages/ohjeita-en.md:44-64; pages/ohjeita.md:47-53

### B-597bc6

> Answer: Do not put personal information in the header, such as a person's name or email address. It should identify the user party and/or application. If you want several apps linked to you, use a nickname, for example `Junamies/FoobarApp 1.0`.
> Sources: pages/ohjeita-en.md:44-58; pages/ohjeita.md:37-52

### B-6d4107

> Answer: Do not put any personal information in the header, such as a person's name or email address. The Finnish guide adds that if you have several applications you want linked to you, use a nickname, for example `Junamies/FoobarApp 1.0`.
> Sources: pages/ohjeita-en.md:52-58; pages/ohjeita.md:45-52

### B-6c09a5

> Answer: Do not send any personal information, such as a person's name or email address. The header should identify the user party and/or the application, for example `Fintraffic/Liikennetilanne`.
> Sources: pages/ohjeita-en.md:44-58

### B-db9c4b

> Answer: Do not send any personal information (PII), such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, for example `Trainguy/FoobarApp 1.0`. If you want to be contacted (for example about excessive requests), sign up your application on the website instead.
> Sources: pages/ohjeita-en.md:34-57

## mixed-notes mn-24

**Question:** How are API users told about deprecations and sunset dates?

**Reference answer:** Via the status page (and API changes page), plus Deprecation and Sunset HTTP headers returned by deprecated APIs.

**Expected sources:** pages/ohjeita-en.md, pages/tukikanavat-en.md

### B-64a755

> Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi), where you can also subscribe to an ATOM feed. Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the website and in the road, marine and rail Google Groups.
> Sources: pages/ohjeita-en.md:87-98; pages/ohjeita.md:77-95; pages/tukikanavat-en.md:18-21

### B-ad3b66

> Answer: Deprecations are announced in three ways:
> - through the Digitraffic status service (status.digitraffic.fi);
> - deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`;
> - deprecated APIs and their sunset dates are listed on the Support → API changes page.
> 
> New beta APIs are announced on Google Groups and the website.
> Sources: pages/ohjeita-en.md:71-98; pages/ohjeita.md:82-95

### B-7d26b2

> Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are listed on the Support → API changes page. New API versions are announced on the website and in the road, marine and rail Google Groups.
> Sources: pages/ohjeita-en.md:82-98; pages/ohjeita.md:82-95; pages/tukikanavat.md:18-21

### B-25519a

> Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi, which also offers an ATOM feed) and on the Support → API changes page, which lists deprecated APIs and their sunset dates. Deprecated APIs also return the HTTP headers `Deprecation: true` and `Sunset: <date>`. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
> Sources: pages/ohjeita-en.md:82-98; pages/tukikanavat-en.md:18-21

### B-6522ea

> Answer: Users are told in three ways:
> - Deprecation notices go out through the Digitraffic status service (status.digitraffic.fi).
> - Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
> - Deprecated APIs and their sunset dates are listed on the page Support → API changes.
> 
> New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
> Sources: pages/ohjeita-en.md:82-98; pages/ohjeita.md:82-95

## fi-law fl-07

**Question:** Kuinka pitkä tauko työntekijälle pitää antaa, jos työpäivä on pitkä?

**Reference answer:** Yli kuuden tunnin työpäivänä vähintään tunnin tauko työvuoron aikana; sopimalla voi olla lyhyempi, vähintään puoli tuntia. Vuoro- ja jaksotyössä vähintään puoli tuntia tai ateriointitilaisuus.

**Expected sources:** lait/2019/872-tyoaikalaki.md

### B-2d574d

> Answer:
> - **Yli 6 tunnin yhtäjaksoinen työaika:** työntekijälle on annettava vähintään tunnin säännöllinen tauko, jonka aikana hän saa poistua työpaikalta. Tämä edellyttää, ettei hänen läsnäolonsa ole työn jatkumisen kannalta välttämätöntä.
>   - Taukoa ei saa sijoittaa työpäivän alkuun eikä loppuun.
>   - Työnantaja ja työntekijä voivat sopia lyhyemmästä tauosta, kuitenkin vähintään puoli tuntia.
> - **Yli 10 tunnin työaika:** työntekijällä on lisäksi oikeus enintään puolen tunnin taukoon 8 tunnin työskentelyn jälkeen.
> - **Vuoro- tai jaksotyö yli 6 tuntia:** tauko on vähintään puoli tuntia tai tilaisuus aterioida työn aikana.
> Sources: lait/2019/872-tyoaikalaki.md:295-301

### B-a64780

> Answer: Jos yhtäjaksoinen työaika on yli 6 tuntia eikä työntekijän tarvitse olla työpaikalla, hänelle on annettava vähintään tunnin tauko, jonka aikana hän saa poistua työpaikalta. Taukoa ei saa sijoittaa työpäivän alkuun tai loppuun.
> - Työnantaja ja työntekijä voivat sopia lyhyemmästä, mutta vähintään puolen tunnin tauosta.
> - Jos työaika on yli 10 tuntia, työntekijä saa lisäksi pitää enintään puolen tunnin tauon 8 työtunnin jälkeen.
> - Vuoro- ja jaksotyössä yli 6 tunnin työajasta annetaan vähintään puolen tunnin tauko tai mahdollisuus aterioida.
> Sources: lait/2019/872-tyoaikalaki.md:295-303

### B-76769b

> Answer: Jos vuorokautinen yhtäjaksoinen työaika on yli 6 tuntia eikä työpaikalla olo ole välttämätöntä, työntekijälle on annettava vähintään tunnin tauko. Tauon aikana hän saa poistua työpaikalta, eikä taukoa saa sijoittaa työpäivän alkuun tai loppuun. Työnantaja ja työntekijä voivat sopia lyhyemmästä tauosta, joka on kuitenkin vähintään puoli tuntia. Jos työaika ylittää 10 tuntia, työntekijällä on lisäksi oikeus enintään puolen tunnin taukoon 8 tunnin jälkeen. Vuoro- ja jaksotyössä yli 6 tunnin työajasta annetaan vähintään puolen tunnin tauko tai tilaisuus aterioida.
> Sources: lait/2019/872-tyoaikalaki.md:296-302

### B-bd4348

> Answer: Jos vuorokautinen yhtäjaksoinen työaika on yli kuusi tuntia, työntekijälle on annettava vähintään tunnin tauko, jonka aikana hän saa poistua työpaikalta. Tämä edellyttää, ettei hänen läsnäolonsa ole työn jatkumisen kannalta välttämätöntä. Taukoa ei saa sijoittaa työpäivän alkuun eikä loppuun.
> - Työnantaja ja työntekijä voivat sopia lyhyemmästä tauosta, joka on kuitenkin vähintään puoli tuntia.
> - Jos työaika ylittää 10 tuntia, työntekijä saa lisäksi pitää enintään puolen tunnin tauon kahdeksan työtunnin jälkeen.
> - Vuoro- ja jaksotyössä yli kuuden tunnin työajasta on annettava vähintään puolen tunnin tauko tai tilaisuus aterioida.
> - Alle 18-vuotiaalle on annettava vähintään 30 minuutin tauko, jos työaika on yli 4 tuntia 30 minuuttia.
> Sources: lait/2019/872-tyoaikalaki.md:295-301; lait/1993/998-laki-nuorista-tyontekijoista.md:83-89

### B-70e4db

> Answer: Jos vuorokautinen yhtäjaksoinen työaika on yli 6 tuntia eikä työpaikalla olo ole välttämätöntä, työntekijälle on annettava vähintään tunnin tauko, jonka aikana hän saa poistua työpaikalta. Taukoa ei saa sijoittaa työpäivän alkuun eikä loppuun.
> - Työnantaja ja työntekijä voivat sopia lyhyemmästä, kuitenkin vähintään puolen tunnin tauosta.
> - Jos työaika ylittää 10 tuntia, työntekijä saa lisäksi pitää enintään puolen tunnin tauon 8 tunnin työskentelyn jälkeen.
> - Vuoro- ja jaksotyössä yli 6 tunnin työajassa on annettava vähintään puolen tunnin tauko tai tilaisuus aterioida.
> - Moottoriajoneuvon kuljettajalle on annettava vähintään 30 minuutin tauko jokaista 5 tunnin 30 minuutin työjaksoa kohti.
> - Nuorelle työntekijälle on annettava yli 4,5 tunnin työpäivässä vähintään 30 minuutin lepoaika.
> Sources: lait/2019/872-tyoaikalaki.md:295-303; lait/1993/998-laki-nuorista-tyontekijoista.md:91

## fi-law fl-09

**Question:** Milloin vuokranantajan ilmoittama vuokran korotus voi astua voimaan?

**Reference answer:** Aikaisintaan kuukauden kuluttua ilmoituksesta lähinnä seuraavan vuokranmaksukauden alusta; korotusta ei saa periä takautuvasti, ja ilmoitus on tehtävä kirjallisesti.

**Expected sources:** lait/1995/481-laki-asuinhuoneiston-vuokrauksesta.md

### B-4537e3

> Answer: Korotus on ilmoitettava kirjallisesti: korotus, uusi vuokra ja voimaantuloajankohta. Korotettu vuokra tulee voimaan aikaisintaan sen vuokranmaksukauden alusta, joka lähinnä seuraa kuukauden kuluttua ilmoituksesta. Korotusta ei saa periä takautuvasti.
> Sources: lait/1995/481-laki-asuinhuoneiston-vuokrauksesta.md:261

### B-715f56

> Answer: Vuokranantajan on ilmoitettava korotuksesta, uudesta vuokrasta ja voimaantulopäivästä kirjallisesti. Korotettu vuokra tulee voimaan aikaisintaan sen vuokranmaksukauden alusta, joka lähinnä seuraa kuukauden kuluttua ilmoituksesta. Korotusta ei saa periä takautuvasti. Vanhoissa säännellyissä vuokrasuhteissa (99 §) korotus voi tulla voimaan aikaisintaan ilmoitusta seuraavan vuokranmaksukauden alusta.
> Sources: lait/1995/481-laki-asuinhuoneiston-vuokrauksesta.md:261; :848-850

### B-a6979c

> Answer: Vuokranantajan on ilmoitettava kirjallisesti korotus, uusi vuokra ja voimaantuloajankohta. Korotettu vuokra tulee voimaan aikaisintaan sen vuokranmaksukauden alusta, joka lähinnä seuraa kuukauden kuluttua ilmoituksesta. Korotusta ei saa periä takautuvasti.
> Sources: lait/1995/481-laki-asuinhuoneiston-vuokrauksesta.md:261

### B-f8405d

> Answer: Korotuksesta on ilmoitettava kirjallisesti. Korotettu vuokra tulee voimaan aikaisintaan kuukauden kuluttua ilmoituksesta, lähinnä seuraavan vuokranmaksukauden alusta. Sitä ei saa periä takautuvasti.
> Sources: lait/1995/481-laki-asuinhuoneiston-vuokrauksesta.md:261

### B-564faf

> Answer: Korotettu vuokra tulee voimaan aikaisintaan kuukauden kuluttua ilmoituksesta, sitä lähinnä seuraavan vuokranmaksukauden alusta. Korotusta ei saa periä takautuvasti. Vuokranantajan on ilmoitettava kirjallisesti korotus, uusi vuokra ja voimaantulon ajankohta.
> Sources: lait/1995/481-laki-asuinhuoneiston-vuokrauksesta.md:261

## fi-law fl-12

**Question:** Voiko lähestymiskieltoon määrätty saada Suomen kansalaisuuden, ja kuinka pitkäksi ajaksi tavallinen lähestymiskielto voidaan määrätä?

**Reference answer:** Ei yleensä: nuhteettomuusedellytys edellyttää, ettei ole määrätty lähestymiskieltoon. Tavallinen lähestymiskielto voidaan määrätä enintään yhdeksi vuodeksi.

**Expected sources:** lait/2003/359-kansalaisuuslaki.md, lait/1998/898-laki-lahestymiskiellosta.md

### B-abd4f0

> Answer: Ei pääsäännön mukaan: kansalaistamisen nuhteettomuusedellytys vaatii, ettei hakijaa ole määrätty lähestymiskieltoon. Jos nuhteettomuusedellytyksestä poiketaan, kansalaisuutta ei silti voi myöntää ennen kuin lähestymiskielto on päättynyt.
> 
> Tavallinen lähestymiskielto voidaan määrätä enintään yhdeksi vuodeksi. Perheen sisäinen kielto on enintään 3 kuukautta ja teknisesti valvottu kielto enintään 6 kuukautta.
> Sources: lait/2003/359-kansalaisuuslaki.md:139, 256-258; lait/1998/898-laki-lahestymiskiellosta.md:85-87

### B-b9eca5

> Answer: Kansalaisuutta ei myönnetä, koska lähestymiskieltoon määrääminen estää nuhteettomuusedellytyksen täyttymisen. Jos nuhteettomuusedellytyksestä poiketaan, kansalaisuutta ei silloinkaan voi saada ennen kuin lähestymiskielto on päättynyt. Tavallinen lähestymiskielto voidaan määrätä enintään yhdeksi vuodeksi. Perheen sisäinen kielto on enintään 3 kuukautta ja teknisesti valvottu enintään 6 kuukautta. Uudistettaessa kielto voidaan määrätä enintään kahdeksi vuodeksi.
> Sources: lait/2003/359-kansalaisuuslaki.md:137-139, 256-258; lait/1998/898-laki-lahestymiskiellosta.md:85-89

### B-bcd223

> Answer: Pääsääntöisesti ei voi, koska lähestymiskieltoon määrääminen rikkoo nuhteettomuusedellytyksen. Jos nuhteettomuusedellytyksestä poiketaan, kansalaisuutta ei voi myöntää ennen kuin lähestymiskielto on päättynyt.
> Tavallinen lähestymiskielto voidaan määrätä enintään yhdeksi vuodeksi ja uudistettaessa enintään kahdeksi vuodeksi. Perheen sisäinen kielto voidaan määrätä enintään kolmeksi kuukaudeksi ja teknisesti valvottu kielto enintään kuudeksi kuukaudeksi.
> Sources: lait/2003/359-kansalaisuuslaki.md:137; :256-258; lait/1998/898-laki-lahestymiskiellosta.md:85-89

### B-1cbe3a

> Answer: Kansalaisuuden saamisen edellytyksenä on, ettei hakijaa ole määrätty lähestymiskieltoon (nuhteettomuusedellytys). Jos edellytyksestä poiketaan, kansalaisuutta ei silti voida myöntää ennen kuin lähestymiskielto on päättynyt. Tavallinen lähestymiskielto voidaan määrätä enintään yhdeksi vuodeksi ja uudistettaessa enintään kahdeksi vuodeksi. Perheen sisäinen lähestymiskielto on enintään 3 kuukautta ja teknisesti valvottu enintään 6 kuukautta.
> Sources: lait/2003/359-kansalaisuuslaki.md:139, 256-258; lait/1998/898-laki-lahestymiskiellosta.md:85-89

### B-36645f

> Answer: Kansalaisuuden saamisen yleinen edellytys on, ettei hakijaa ole määrätty lähestymiskieltoon. Vaikka nuhteettomuusedellytyksestä poikettaisiin, kansalaisuutta ei voi saada ennen kuin lähestymiskielto on päättynyt.
> 
> Tavallinen lähestymiskielto voidaan määrätä enintään yhdeksi vuodeksi ja uudistettaessa enintään kahdeksi vuodeksi. Perheen sisäinen kielto on enintään 3 kuukautta ja teknisesti valvottu enintään 6 kuukautta.
> Sources: lait/2003/359-kansalaisuuslaki.md:139; lait/2003/359-kansalaisuuslaki.md:256-258; lait/1998/898-laki-lahestymiskiellosta.md:85-89

## fi-law fl-13

**Question:** Milloin kotikunnan vaihtumisesta pitää ilmoittaa Digi- ja väestötietovirastolle?

**Reference answer:** Aikaisintaan kuukautta ennen muuttopäivää ja viimeistään viikon kuluttua muuttopäivästä.

**Expected sources:** lait/1994/201-kotikuntalaki.md

### B-a1d223

> Answer: Ilmoitus tehdään aikaisintaan kuukautta ennen muuttopäivää ja viimeistään viikon kuluttua siitä. Mukana muuttava perheenjäsen voi tehdä ilmoituksen muuttajan puolesta. Tilapäinen asuinpaikka on ilmoitettava, jos asuminen kestää yli 3 kuukautta.
> Sources: lait/1994/201-kotikuntalaki.md:106-110

### B-2bb9d7

> Answer: Aikaisintaan kuukautta ennen muuttopäivää ja viimeistään viikon kuluttua siitä. Ilmoituksen voi tehdä myös mukana muuttava perheenjäsen.
> Sources: lait/1994/201-kotikuntalaki.md:102-106

### B-5ac3d4

> Answer: Aikaisintaan kuukautta ennen muuttopäivää ja viimeistään viikon kuluttua muuttopäivästä. Mukana muuttava perheenjäsen voi tehdä ilmoituksen.
> Sources: lait/1994/201-kotikuntalaki.md:104-106

### B-8a649f

> Answer: Ilmoitus on tehtävä aikaisintaan kuukautta ennen muuttopäivää ja viimeistään viikon kuluttua muuttopäivästä. Samalla mukana muuttava perheenjäsen voi tehdä ilmoituksen.
> Sources: lait/1994/201-kotikuntalaki.md:108-110

### B-06ce41

> Answer: Aikaisintaan kuukautta ennen muuttopäivää ja viimeistään viikon kuluttua muuttopäivästä. Ilmoituksen voi tehdä myös mukana muuttava perheenjäsen. Tilapäinen asuinpaikka on ilmoitettava, jos asuminen kestää yli kolme kuukautta.
> Sources: lait/1994/201-kotikuntalaki.md:106-112

## fi-law fl-15

**Question:** Voidaanko kunnalle tai valtion virastolle määrätä tietosuojan seuraamusmaksu?

**Reference answer:** Ei voida: seuraamusmaksua ei voida määrätä valtion viranomaisille, kunnallisille viranomaisille eikä muille laissa lueteltuille tahoille.

**Expected sources:** lait/2018/1050-tietosuojalaki.md

### B-2f2458

> Answer: Ei. Tietosuojalain mukaista seuraamusmaksua ei voida määrätä valtion viranomaisille, valtion liikelaitoksille, kunnallisille viranomaisille, itsenäisille julkisoikeudellisille laitoksille, eduskunnan virastoille, tasavallan presidentin kanslialle eikä evankelis-luterilaiselle tai ortodoksiselle kirkolle eikä niiden seurakunnille ja muille elimille.
> Sources: lait/2018/1050-tietosuojalaki.md:227

### B-666e2a

> Answer: Ei voida. Seuraamusmaksua ei voi määrätä valtion viranomaisille, valtion liikelaitoksille, kunnallisille viranomaisille, itsenäisille julkisoikeudellisille laitoksille, eduskunnan virastoille, tasavallan presidentin kanslialle eikä evankelis-luterilaiselle tai ortodoksiselle kirkolle ja niiden seurakunnille.
> Sources: lait/2018/1050-tietosuojalaki.md:227

### B-dfe7e9

> Answer: Ei voida. Seuraamusmaksua ei voida määrätä valtion viranomaisille, valtion liikelaitoksille, kunnallisille viranomaisille, itsenäisille julkisoikeudellisille laitoksille eikä eduskunnan virastoille. Sama koskee tasavallan presidentin kansliaa sekä evankelis-luterilaista ja ortodoksista kirkkoa seurakuntineen.
> Sources: lait/2018/1050-tietosuojalaki.md:227

### B-ac399a

> Answer: Ei voida. Seuraamusmaksua ei voida määrätä valtion viranomaisille, valtion liikelaitoksille, kunnallisille viranomaisille, itsenäisille julkisoikeudellisille laitoksille, eduskunnan virastoille, tasavallan presidentin kanslialle eikä evankelis-luterilaiselle tai ortodoksiselle kirkolle ja niiden seurakunnille tai muille elimille.
> Sources: lait/2018/1050-tietosuojalaki.md:219-227

### B-d685a4

> Answer: Ei voida. Seuraamusmaksua ei voi määrätä valtion viranomaisille, valtion liikelaitoksille, kunnallisille viranomaisille, itsenäisille julkisoikeudellisille laitoksille, eduskunnan virastoille, tasavallan presidentin kanslialle eikä evankelis-luterilaiselle tai ortodoksiselle kirkolle ja niiden seurakunnille ja muille elimille.
> Sources: lait/2018/1050-tietosuojalaki.md:227

## fi-law fl-17

**Question:** Milloin kirjeenä lähetetyn päätöksen katsotaan tulleen vastaanottajan tietoon?

**Reference answer:** Seitsemäntenä päivänä kirjeen lähettämisestä, jollei muuta näytetä; viranomaisen tietoon asia katsotaan tulleen kirjeen saapumispäivänä.

**Expected sources:** lait/2003/434-hallintolaki.md

### B-c02c8b

> Answer: Vastaanottajan katsotaan saaneen tiedon seitsemäntenä päivänä kirjeen lähettämisestä, jollei muuta näytetä. Viranomaisen tietoon asia tulee kirjeen saapumispäivänä.
> Sources: lait/2003/434-hallintolaki.md:565-571

### B-7d0d0e

> Answer: Seitsemäntenä päivänä kirjeen lähettämisestä, ellei muuta näytetä. Kun vastaanottaja on viranomainen, asia katsotaan tulleen sen tietoon kirjeen saapumispäivänä.
> Sources: lait/2003/434-hallintolaki.md:565-571

### B-fcc442

> Answer: Vastaanottajan katsotaan saaneen tiedon seitsemäntenä päivänä kirjeen lähettämisestä, jollei muuta näytetä. Viranomaisen tietoon asia katsotaan tulleen kirjeen saapumispäivänä.
> Sources: lait/2003/434-hallintolaki.md:565-571

### B-d1cbdb

> Answer: Vastaanottajan katsotaan saaneen tiedon seitsemäntenä päivänä kirjeen lähettämisestä, ellei muuta näytetä. Viranomaisen katsotaan saaneen tiedon kirjeen saapumispäivänä.
> Sources: lait/2003/434-hallintolaki.md:565-571

### B-777133

> Answer: Seitsemäntenä päivänä kirjeen lähettämisestä, ellei muuta näytetä. Viranomaisen katsotaan saaneen asian tietoonsa kirjeen saapumispäivänä.
> Sources: lait/2003/434-hallintolaki.md:565-571

## fi-law fl-22

**Question:** Can a hospital give treatment to an unconscious patient who has earlier clearly refused that treatment?

**Reference answer:** No: urgent care is given even without the patient's consent, but not treatment the patient has earlier firmly and validly refused.

**Expected sources:** lait/1992/785-laki-potilaan-asemasta-ja-oikeuksista.md

### B-8f0773

> Answer: No. Treatment needed to avert a danger to life or health must be given even if the patient's will cannot be found out, for example because they are unconscious. But if the patient has earlier firmly and validly expressed their will about the treatment, they must not be given treatment that goes against it.
> Sources: lait/1992/785-laki-potilaan-asemasta-ja-oikeuksista.md:93-95

### B-7c4e2e

> Answer: No. Necessary treatment to prevent a danger to life or health must be given even when the patient's wishes cannot be found out because they are unconscious. However, if the patient earlier firmly and validly expressed their will about the treatment, they must not be given treatment that goes against it.
> Sources: lait/1992/785-laki-potilaan-asemasta-ja-oikeuksista.md:93-95

### B-842ebd

> Answer: No. Treatment needed to avert a danger to life or health must normally be given even when the patient's wishes cannot be found out because they are unconscious. The exception is when the patient has earlier firmly and validly expressed their wishes about treatment: they must not be given treatment that goes against those wishes.
> Sources: lait/1992/785-laki-potilaan-asemasta-ja-oikeuksista.md:93-95

### B-132feb

> Answer: No. Emergency care needed to avert a threat to life or health is normally given even if the patient's wishes cannot be found out, for example because they are unconscious. But if the patient has earlier firmly and validly expressed their wishes about treatment, they must not be given treatment that goes against those wishes.
> Sources: lait/1992/785-laki-potilaan-asemasta-ja-oikeuksista.md:93-95

### B-1ef980

> Answer: No. Necessary treatment to avert a danger to life or health must normally be given even when the patient's will cannot be found out because they are unconscious. However, if the patient has earlier firmly and competently expressed their will about treatment, they may not be given treatment that goes against it.
> Sources: lait/1992/785-laki-potilaan-asemasta-ja-oikeuksista.md:93-95

## fi-law fl-20

**Question:** Paljonko veroa maksetaan oluesta, jonka alkoholipitoisuus on yli 3,5 tilavuusprosenttia?

**Reference answer:** 36,71 senttiä senttilitralta etyylialkoholia (tuoteryhmä 12).

**Expected sources:** lait/1994/1471-laki-alkoholi-ja-alkoholijuomaverosta.md

### B-91715d

> Answer: Vero on 38,05 senttiä senttilitralta etyylialkoholia (tuoteryhmä 12). Vertailuksi: yli 0,5 mutta enintään 3,5 tilavuusprosentin oluesta vero on 28,35 senttiä.
> Sources: lait/1994/1471-laki-alkoholi-ja-alkoholijuomaverosta.md:757-769

