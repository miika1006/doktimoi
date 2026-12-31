## mn-01
Answer: 5 requests per minute per IP address.
Sources: pages/ohjeita-en.md:139-156

## mn-02
Answer: Enintään 60 kyselyä minuutissa IP-osoitetta kohden.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: HTTP 406. Compression is mandatory for all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Vanha rajapintaversio on käytettävissä vielä kuusi kuukautta uuden version julkaisun jälkeen.
Sources: pages/ohjeita.md:67-75

## mn-05
Answer: 31 August 2017.
Sources: _posts/2017-08-31-old-api-eol.md:1-16

## mn-06
Answer: On 29 December 2017, the following endpoints stopped receiving updates: `/api/v1/data/fluency-current`, `/api/v1/data/fluency-current/{id}`, `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`. History ended that day for `/api/v1/data/fluency-history/{id}`. Capital region data in `/api/v1/data/free-flow-speeds` had already stopped updating in 2010, while LAM station data continued updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: Road traffic LAM station data became available in DATEX II format (DPO-188), and marine traffic beta APIs received their own controller (DPO-196).
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: GTFS-paketti generoidaan päivittäin noin klo 5.00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-606

## mn-09
Answer: Sijaintisyöte `gtfs-rt-locations` päivittyy 10 sekunnin välein ja muutostietosyöte `gtfs-rt-updates` minuutin välein.
Sources: pages/rautatieliikenne.md:601-603

## mn-10
Answer: One Sm5 unit occupies six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkerien alustyypit 80–89 muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:28-39

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) suodatetaan pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500. To retrieve the entire dataset, append `/all` to the URL (recommended) or use `?limit=ALL`, which returns an HTTP 302 redirect to the snapshot endpoint. Snapshots are generated every minute. This also applies to DATEX II endpoints.
Sources: pages/afir-en.md:46-85, pages/afir-en.md:86-114

## mn-14
Answer: Uuden datan saanti loppuu 1.1.2027, mutta historiatiedot ovat edelleen saatavilla. Port Call v1 -rajapinnat poistuvat käytöstä 1.7.2027.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: 13.4.2027 poistuvat jäljellä olevat säätietojen v1-rajapinnat, kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat. Port Call v1 -rajapinnat poistuvat 1.7.2027.
Sources: _posts/2026-10-27-road-deprecated-apis.md:20-27, _posts/2026-11-13-port-call-v1.md:21-22

## mn-16
Answer: DATEX II 2.2.3 -rajapinnat poistuvat 13.4.2027. Poistoa siirrettiin aiemmin ilmoitetusta päivämäärästä 20.10.2026.
Sources: _posts/2026-10-27-road-deprecated-apis.md:20-27

## mn-17
Answer: Ei. SSE-rajapinta `/api/sse/v1/measurements` ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi 5122, `KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1` (km/h).
Sources: pages/lam.md:50-50

## mn-19
Answer: Do not include any personally identifiable information, such as your name or email address. Use a nickname if you want to associate multiple applications with yourself.
Sources: pages/ohjeita-en.md:22-52, pages/ohjeita.md:49-52

## mn-20
Answer: NOT DOCUMENTED. Digitraffic-User-otsikon avulla voi tehdä huomattavasti enemmän kyselyitä, mutta tarkkaa minuuttirajaa ei ilmoiteta.
Sources: pages/ohjeita.md:39-45, pages/ohjeita.md:136-155, _posts/2021-03-30-digitraffic-user-header.md:1-20

## mn-24
Answer: Deprecations are announced through the Digitraffic status service. Deprecated APIs return `Deprecation` and `Sunset` HTTP headers, and their removal dates are listed on the Support → API changes page.
Sources: pages/ohjeita-en.md:69-98

## mn-21
Answer: NOT DOCUMENTED. The CC BY 4.0 licence permits commercial use with appropriate attribution, but the documentation specifies no per-call price.
Sources: pages/kayttoehdot-en.md:1-40, pages/tie-ja-katuverkko-en.md:30-30

## mn-22
Answer: NOT DOCUMENTED. Ohjeissa suositellaan käyttäjätahon tai sovelluksen yksilöivää Digitraffic-User-otsikkoa, mutta OAuth-tunnuksen hakemista ei kuvata.
Sources: pages/ohjeita.md:39-45, _posts/2021-03-30-digitraffic-user-header.md:1-20

## mn-23
Answer: NOT DOCUMENTED. The documentation recommends the `Digitraffic-User` identification header and warns that using an `Authorization` header causes weather camera requests to fail with HTTP 400.
Sources: pages/ohjeita-en.md:22-52, pages/ohjeita-en.md:340-342