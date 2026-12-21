I found answers for 21 of the 24 questions. mn-21, mn-22 and mn-23 are not documented.

## mn-01
Answer: 5 requests per minute, counted per IP address. This is the limit without the Digitraffic-User header; with the header you can make more requests. If you exceed the limit, the API returns error 429.
Sources: pages/ohjeita-en.md:137-156; pages/ohjeita.md:149-155

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee pyyntöjä ilman Digitraffic-User-otsikkoa. Otsikon kanssa pyyntöjä voi tehdä enemmän, ja rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:149-155; pages/ohjeita-en.md:137-156

## mn-03
Answer: Error code 406. Compression (`Accept-Encoding: gzip`) is required on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125; pages/ohjeita.md:124

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi ja poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virhekorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:70-75; pages/ohjeita-en.md:71-80

## mn-05
Answer: On 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years. The new REST APIs replaced them.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The system stopped on 29 December 2017. These endpoints stopped updating: `/api/v1/data/fluency-current`, `/api/v1/data/fluency-current/{id}`, `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`. The history in `/api/v1/data/fluency-history/{id}` ends on 29.12. `/api/v1/data/free-flow-speeds` contains the capital-region (PKS) free-flow speeds, which have not been updated since 2010 and will not be updated; its LAM station data keeps updating. An extra production installation was done on 28.12.2017 at 12:00–13:00.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02. Road: DPO-188, LAM station data is also available in DATEX II format. Marine: DPO-196, BETA APIs got their own controller.
Sources: _posts/2017-10-03-release.md:1-26

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneet junat viimeiseltä seitsemältä päivältä. gtfs-all.zip sisältää kaikki junat, gtfs-passenger.zip vain matkustajajunat ja gtfs-passenger-stops.zip matkustajajunat vain niillä pysähdyksillä, joissa juna oikeasti pysähtyy.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivittyy 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumat ja perumiset) päivittyy minuutin välein. Reaaliaikafeediä vastaava paketti on gtfs-passenger-stops.zip.
Sources: pages/rautatieliikenne.md:598-604; pages/rautatieliikenne-en.md:176-177

## mn-10
Answer: Six subsectors per Sm5 unit. For comparison, Sm1, Sm2 and Sm4 take four, and IC, P and S carriages take one each.
Sources: pages/pysahdyssektorit-en.md:28-31; pages/pysahdyssektorit.md:31

## mn-11
Answer: Arvoon 80. Alkuperäiset arvot 80–89 (tankkeri) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40; pages/ais-kuvaus-en.md:37

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois AIS-aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size (`limit`) is currently fixed at 500, but it may change as the amount of data grows. Pages are followed with `nextCursor`; if it is null or missing, there are no more pages. To get the whole dataset, append `/all` to the URL (a snapshot generated every minute), e.g. `/api/charging-network/v1/locations/statuses/all`. You can also set `?limit=ALL`, which returns an HTTP 302 redirect to the snapshot endpoint. Calling the snapshot endpoint directly is recommended. The same works for the DATEX II endpoints, e.g. `.../statuses/datex2-3.6/all`.
Sources: pages/afir-en.md:84-110

## mn-14
Answer: Uutta dataa ei tule enää 1.1.2027 alkaen, ja rajapinnat `/api/port-call/v1/` poistuvat käytöstä 1.7.2027. Historiatieto on yhä saatavilla. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen. V2:ssa on vuonna 2026 vain pilottiorganisaatioiden dataa, ja tuotantokäyttö alkaa 1.1.2027.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer:
- 13.4.2027: muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-24; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettiin, että tuki loppuu 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Korvaavat rajapinnat ovat DATEX II 3.5- ja 3.7-muodossa, esim. `/api/traffic-message/v2/roadworks/datex2-3.7.xml`.
Sources: _posts/2026-10-27-road-deprecated-apis.md:22-24, 75-79; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (anturi-ID 5122), yksikkö km/h. Suunnan 2 vastine on KESKINOPEUS_5MIN_LIUKUVA_SUUNTA2 (5125).
Sources: pages/lam.md:50; pages/lam-en.md:49

## mn-19
Answer: No personally identifiable information, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57; pages/ohjeita.md:49

## mn-20
Answer: NOT DOCUMENTED. Ohjeissa kerrotaan vain, että Digitraffic-User-otsikon kanssa pyyntöjä voi tehdä enemmän kuin ilman sitä; taulukossa on vain otsikottomien pyyntöjen rajat (esim. yleisrajoitus 60/min, MQTT 5/min).
Sources: pages/ohjeita.md:149-155; pages/ohjeita-en.md:44-48, 137-156; _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer: Deprecations are announced on the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. The page Support → API changes lists deprecated APIs and their sunset dates. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups. You can also subscribe to status updates via ATOM.
Sources: pages/ohjeita-en.md:82-105

## mn-21
Answer: NOT DOCUMENTED. The documents say use is free of charge, needs no agreement with Fintraffic, and is allowed commercially under CC 4.0 BY as long as you credit the source; there is no per-call price.
Sources: pages/kayttoehdot-en.md:12-14; pages/palvelun-esittely.md:45-51

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnuksia. Ainoa maininta on, että Digitraffic ei tue Authorization-otsikkoa kelikamerakuvien haussa (pyyntö palauttaa koodin 400). Lisäksi käyttäjähallinta ja API-avaimet on piilotettu kehityskohde.
Sources: pages/ohjeita.md:386-390; _developments/yleinen-digitraffic-user-management.md:1-15

## mn-23
Answer: NOT DOCUMENTED. The docs describe no bearer token; they only say that using the Authorization header makes weathercam requests fail with 400, and clients identify themselves with the Digitraffic-User header instead.
Sources: pages/ohjeita-en.md:44-57, 338-342; _developments/yleinen-digitraffic-user-management.md:1-15