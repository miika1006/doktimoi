I've answered 22 of the 24 questions from the documents. Two are not documented: the request limit when the Digitraffic-User header is used (mn-20) and the price per call for commercial use (mn-21). Questions mn-22 and mn-23 are answered with what the documents say: neither OAuth nor bearer tokens are described.

## mn-01
Answer: 5 requests per minute, counted per IP address, for MQTT requests without the Digitraffic-User header. Exceeding the limit returns HTTP 429.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: Error code 406. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Vanha versio on saatavilla vielä kuusi kuukautta uuden version julkaisun jälkeen, ja sen jälkeen se poistetaan. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75; pages/ohjeita-en.md:67-80

## mn-05
Answer: The old SOAP interfaces reached end of life on 31 August 2017 (31.8.2017). The new REST APIs replaced them.
Sources: _posts/2017-08-31-old-api-eol.md:14-22

## mn-06
Answer: The capital region (PKS) travel time system was shut down on 29 December 2017.
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`: data stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`: data stopped updating.
- `/api/v1/data/fluency-history/{id}`: history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: the PKS free-flow speeds had not updated since 2010 and will not update. The LAM points in this endpoint keep updating.

An extra production installation was done on 28.12.2017 at 12:00–13:00.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-35

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02.
- Road: DPO-188, LAM station data also in Datex II format.
- Marine: DPO-196, a separate Controller for the BETA APIs.
Sources: _posts/2017-10-03-release.md:1-23

## mn-08
Answer: GTFS-paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:578-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit takes up six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkerit (alkuperäiset arvot 80–89) muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size (`limit`) is currently fixed at 500, but it may change as the amount of data grows. Paging is cursor-based: add `?cursor=<nextCursor>` to get the next page, and a missing or `null` `nextCursor` means there are no more pages. To get the whole dataset at once, use the snapshot, which is generated every minute:
- append `/all` to the URL, for example `/api/charging-network/v1/locations/statuses/all`, or
- set `limit=ALL`, which gives an HTTP 302 redirect to the `/all` snapshot.

Using the `/all` endpoint directly is recommended. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:45-110

## mn-14
Answer: 1.1.2027 alkaen /api/port-call/v1/ -rajapinnoista ei tule enää uutta dataa, mutta historiatieto on vielä saatavissa. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer:
- 1.1.2027: Port Call v1 -rajapinnoista (/api/port-call/v1/) ei tule enää uutta dataa.
- 13.4.2027: tiepuolen muut säätietojen v1-rajapinnat (eli muut kuin ennusteiden v1, jotka poistuivat 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat poistuvat.
- 13.4.2027: DATEX II 2.2.3 -rajapinnat poistuvat.
- 1.7.2027: Port Call v1 -rajapinnat poistuvat käytöstä.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-24; _posts/2026-11-13-port-call-v1.md:15-22

## mn-16
Answer: 13.4.2027. Alun perin poiston ilmoitettiin tapahtuvan 20.10.2026, mutta se siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Korvaavat rajapinnat ovat DATEX II 3.5 ja 3.7 -muodossa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:22-24,75-79; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-22

## mn-18
Answer: Anturi 5122 KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:50

## mn-19
Answer: Do not put any personal information (PII), such as a person's name or email address, in the header. To be identified as the owner of several apps, use a nickname, for example `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain, että taulukon rajat koskevat kyselyitä ilman otsikkoa ja että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", mutta lukua ei anneta.
Sources: pages/ohjeita.md:136-155; pages/ohjeita-en.md:137-156; _posts/2024-12-03-api-throttles-turned-on.md

## mn-24
Answer:
- Deprecations are announced through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are also listed on the Support → API changes page.
- New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98

## mn-21
Answer: NOT DOCUMENTED. The documents say using the data is free and needs no contract with Fintraffic, and that the CC 4.0 BY license allows commercial use with attribution; no per-call price is given.
Sources: pages/palvelun-esittely-en.md:44-53; pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. OAuth-tunnuksia ei mainita. Dokumenttien mukaan käyttäjä tunnistetaan Digitraffic-User-otsikolla, ja käyttäjähallinta ja API-avaimet ovat piilotettu kehityskohde. Ohjeissa todetaan myös, että Authorization-otsikko aiheuttaa kelikamerapyyntöjen epäonnistumisen (400).
Sources: pages/ohjeita.md:24-60; pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management.md

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer tokens or authentication: the data is free without a contract, users identify themselves with the Digitraffic-User header, and an Authorization header makes weathercam requests fail with 400. User management and API keys appear only as a hidden development item.
Sources: pages/ohjeita-en.md:24-65,338-342; _developments/yleinen-digitraffic-user-management-en.md; pages/palvelun-esittely-en.md:48-51