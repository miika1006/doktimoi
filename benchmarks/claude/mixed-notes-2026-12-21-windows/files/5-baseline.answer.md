## mn-01
Answer: 5 requests per minute per IP. The table's limits apply to requests without the Digitraffic-User header; with the header you can make more.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Taulukon rajat koskevat kyselyitä, joissa Digitraffic-User-otsikkoa ei ole mukana. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: HTTP `406`. Compression is mandatory on all interfaces except weather camera images. Send `Accept-Encoding: gzip` to allow it.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi ja poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virhekorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:66-76; pages/ohjeita-en.md:71-80

## mn-05
Answer: 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years and replaced by REST APIs.
Sources: _posts/2017-08-31-old-api-eol.md:14-22

## mn-06
Answer: The system shut down on 29.12.2017. These endpoints stopped updating:
- `/api/v1/data/fluency-current`
- `/api/v1/data/fluency-current/{id}`
- `/api/v1/data/fluency-history-previous-day`
- `/api/v1/data/fluency-history-previous-day/{id}`
- `/api/v1/data/fluency-history/{id}`: history ends on 29.12.

`/api/v1/data/free-flow-speeds` still contains the capital region free-flow speeds, which have not updated since 2010 and will not update. Its TMS (LAM) station data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The update ran 3.10.2017, 10:24–11:02.
- Road: DPO-188, TMS (LAM) station data also in Datex II format.
- Marine: DPO-196, a separate controller for the BETA APIs.
Sources: _posts/2017-10-03-release.md:1-26

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:588-596

## mn-09
Answer: `gtfs-rt-locations` (junien sijainnit) päivitetään 10 sekunnin välein. `gtfs-rt-updates` (muutostiedot, ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604; pages/rautatieliikenne-en.md:171-177

## mn-10
Answer: Six subsectors per Sm5 unit. For comparison, Sm1/Sm2/Sm4 take four and IC/P/S carriages take one.
Sources: pages/pysahdyssektorit-en.md:26-31; pages/pysahdyssektorit.md:31

## mn-11
Answer: Tankkerin alkuperäiset arvot 80–89 muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size (`limit`) is currently fixed at 500 and may change as data grows. Pagination uses cursors: pass `?cursor=<nextCursor>` until `nextCursor` is null or missing.

To get the whole dataset, fetch the snapshot file, which is generated every minute. Either append `/all` to the URL (e.g. `/api/charging-network/v1/locations/statuses/all`) or set `limit=ALL`. `limit=ALL` returns an HTTP 302 redirect to the `/all` snapshot endpoint, so calling the snapshot endpoint directly is recommended. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:46-110

## mn-14
Answer: 1.1.2027 alkaen `/api/port-call/v1/`-rajapintoihin ei tule enää uutta dataa, mutta historiatieto on vielä saatavissa. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen. Vuonna 2026 v2:ssa on vain pilottiorganisaatioiden dataa.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer:
- **13.4.2027:** muut säätietojen v1-rajapinnat (ei ennusteiden v1-rajapinnat, jotka poistuivat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin tuen ilmoitettiin loppuvan 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15; _posts/2026-10-27-road-deprecated-apis.md:23-24

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: Anturi 5122, `KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1` (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:45-50

## mn-19
Answer: No personally identifiable information, such as a person's name or email address. To be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain, että taulukon rajat (esim. yleisraja 60/min) koskevat kyselyitä ilman otsikkoa ja että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", mutta tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:143-155; pages/ohjeita-en.md:144-156; _posts/2024-12-03-api-throttles-turned-on-en.md:16-21

## mn-24
Answer:
- **Deprecation notices** go out through the Digitraffic status service (status.digitraffic.fi).
- **HTTP headers:** deprecated APIs return `Deprecation` and `Sunset` headers, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- **API changes page:** deprecated APIs and their sunset dates are kept updated under Support → API changes.
- **New API versions** are announced on the Digitraffic website and the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98

## mn-21
Answer: NOT DOCUMENTED. No per-call price is given: using the data is free of charge and needs no agreement with Fintraffic, and the CC 4.0 BY license allows commercial use with attribution.
Sources: pages/palvelun-esittely.md:45-51; pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. Dokumentit eivät kuvaa OAuth-tunnuksia. Ne kertovat vain, että Authorization-otsikko aiheuttaa kelikamerakuvien hauissa virheen 400 ja että käyttäjähallinta ja API-avaimet ovat piilotettu kehityskohde. AFIR-MQTT:tä voi kuunnella anonyymisti tai julkisella tunnuksella digitraffic/digitrafficPassword.
Sources: pages/ohjeita.md:386-390; _developments/yleinen-digitraffic-user-management.md:1-15; pages/afir.md:190-197

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication: users identify themselves with the Digitraffic-User header, an Authorization header makes weathercam requests fail with 400, and user management with API keys is only a hidden development item.
Sources: pages/ohjeita-en.md:24-65, 338-342; _developments/yleinen-digitraffic-user-management.md:1-15