## mn-01
Answer: 5 requests per minute, limited per IP address. If you exceed the limit, the service returns error 429. Setting the Digitraffic-User header lets you make more requests.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Rajan ylittyessä palvelu palauttaa virhekoodin 429. Digitraffic-User-otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: Error code 406. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi ja se poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-95

## mn-05
Answer: 31 August 2017 (31.8.2017). The old interfaces had provided road traffic data for almost 10 years. They were replaced by REST interfaces.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The system was shut down on 29.12.2017.
- These stopped updating: `/api/v1/data/fluency-current`, `/api/v1/data/fluency-current/{id}`, `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`.
- The history in `/api/v1/data/fluency-history/{id}` ended on 29.12.
- `/api/v1/data/free-flow-speeds` contains capital region free-flow speeds that have not been updated since 2010 and will not be updated. Its LAM point data continues to update.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production applications were updated on 3.10.2017 from 10:24 to 11:02.
- Road: DPO-188, LAM station data also in Datex II format.
- Marine: DPO-196, a separate Controller for the BETA interfaces.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:578-611

## mn-09
Answer: Sijaintisyöte gtfs-rt-locations päivitetään 10 sekunnin välein. Muutostiedot gtfs-rt-updates (muutokset, ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:578-611

## mn-10
Answer: One Sm5 unit takes up six subsectors.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Tankkerit (alkuperäiset arvot 80–89) muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:1-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size (`limit`) is currently fixed at 500, but it may change as the amount of data grows. Pagination is cursor-based: pass `?cursor=<nextCursor>` until `nextCursor` is null or missing.

To get the whole dataset at once, use a snapshot file, which is generated every minute. Either append `/all` to the URL or set `limit=ALL`. With `?limit=ALL` the service returns an HTTP 302 redirect to the snapshot endpoint, so calling the `/all` endpoint directly is recommended. Example: `/api/charging-network/v1/locations/statuses/all`. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:46-110

## mn-14
Answer: 1.1.2027 alkaen /api/port-call/v1/ -rajapinnoista ei tule enää uutta dataa, mutta historiatieto on vielä saatavissa. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat ja tiepuolen DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:1-27; _posts/2026-11-13-port-call-v1.md:1-22

## mn-16
Answer: 13.4.2027. Alun perin poistumispäiväksi ilmoitettiin 20.10.2026, mutta poisto siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkittiin poistuvaksi 27.10.2026. Se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h).
Sources: pages/lam.md:48-58

## mn-19
Answer: Do not send any personal information, such as a person's name or email address. The header should identify the user party and/or application. The Finnish guide suggests using a nickname to link several apps to yourself, for example `Junamies/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:44-57; pages/ohjeita.md:37-60

## mn-20
Answer: NOT DOCUMENTED. Dokumentaatio kertoo vain, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän; minuuttirajat (esim. yleisrajoitus 60/min) on annettu vain kyselyille ilman otsikkoa.
Sources: pages/ohjeita.md:136-155; pages/ohjeita-en.md:137-156

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:67-98

## mn-21
Answer: NOT DOCUMENTED. The documents only say that using the data is free of charge and needs no agreement with Fintraffic, but users must follow the open data terms of use; they mention no per-call price.
Sources: pages/palvelun-esittely.md:1-51

## mn-22
Answer: NOT DOCUMENTED. Dokumentaatiossa ei kuvata OAuth-tunnusta: sovellus tunnistetaan Digitraffic-User-otsikolla, kelikamerakuvien haku ei tue Authorization-otsikkoa (palauttaa 400), ja käyttäjähallinta ja API-avaimet ovat vain piilotettu kehityskohde.
Sources: pages/ohjeita.md:37-60; pages/ohjeita.md:386-390; _developments/yleinen-digitraffic-user-management.md:1-15

## mn-23
Answer: NOT DOCUMENTED. No bearer-token process is described: applications identify themselves with the Digitraffic-User header, an Authorization header makes weathercam requests fail with code 400, and user management and API keys are only a hidden development item.
Sources: pages/ohjeita-en.md:44-52; pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14