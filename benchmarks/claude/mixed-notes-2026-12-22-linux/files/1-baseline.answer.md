## mn-01
Answer: 5 requests per minute, limited per IP address. This limit applies to requests without the Digitraffic-User header. If you exceed it, the service returns `429`.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Rajoitus koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Rajan ylittyessä palvelu palauttaa virhekoodin `429`.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: HTTP `406`. Compression is mandatory on all interfaces except weather camera images. Send `Accept-Encoding: gzip` (for example `curl --compressed`).
Sources: pages/ohjeita-en.md:117-135

## mn-04
Answer: Kuusi kuukautta uuden version julkaisusta. Sen jälkeen vanha versio poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75

## mn-05
Answer: 31 August 2017. The old SOAP interfaces had provided road traffic data for almost 10 years. The new REST interfaces replaced them.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The capital region (PKS) system was shut down on 29.12.2017, and these endpoints were affected:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}`: the history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: its capital region free-flow speeds had not been updated since 2010 and will not be updated in future. Its TMS (LAM) point data continues to update.

Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02, with two changes:
- Road: DPO-188, TMS (LAM) station data also made available in DATEX II format.
- Marine: DPO-196, a separate Controller for the BETA APIs.

Sources: _posts/2017-10-03-release.md:1-26

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat sekä menneet junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:588-604

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivittyy 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivittyy minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: Six subsectors per Sm5 unit. For comparison, Sm1, Sm2 and Sm4 units take four, and IC, P and S carriages take one.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkerin alkuperäiset arvot 80–89 muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size (`limit`) is currently fixed at 500, but it may change as the amount of data grows. Paging uses `nextCursor` until it is null or missing.

To get the whole dataset at once, fetch the snapshot file, which is generated every minute. Either append `/all` to the URL (e.g. `/api/charging-network/v1/locations/statuses/all`) or set `?limit=ALL`. The `limit=ALL` request returns an HTTP 302 redirect to the snapshot endpoint, so calling `/all` directly is recommended. The same applies to the DATEX II endpoints.
Sources: pages/afir-en.md:60-110

## mn-14
Answer: `/api/port-call/v1/`-rajapinnoista ei tule uutta dataa 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen. V2:een tulee vuonna 2026 vain pilottiorganisaatioiden dataa, ja tuotantokäyttö alkaa 1.1.2027.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- **13.4.2027:** muut säätietojen v1-rajapinnat (eli kaikki paitsi ennusteiden v1-rajapinnat, jotka poistuivat jo 3.11.2026).
- **13.4.2027:** kaikki liikennetiedotteiden v1-rajapinnat.
- **13.4.2027:** DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.

Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettiin, että tuki loppuu 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Tilalle on suunnitteilla tuki versioille 3.7 ja 4.0.
Sources: _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15-17; _posts/2026-10-27-road-deprecated-apis.md:22-24

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (anturi-id 5122, yksikkö km/h).
Sources: pages/lam.md:50

## mn-19
Answer: Do not put any personally identifiable information in it, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Dokumenteissa on numeeriset rajat vain kyselyille ilman otsikkoa, ja otsikon kanssa todetaan vain, että kyselyitä voi tehdä "huomattavasti enemmän".
Sources: pages/ohjeita.md:136-155; _posts/2024-12-03-api-throttles-turned-on.md:14-20; _posts/2021-03-30-digitraffic-user-header.md:14-20

## mn-24
Answer: Users are told in four ways:
- Deprecation notices are posted on the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.
- New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.

Sources: pages/ohjeita-en.md:82-98

## mn-21
Answer: NOT DOCUMENTED. The documents state no per-call price; they say using the data is free and needs no contract with Fintraffic, and the CC 4.0 BY licence allows commercial use if the source is credited.
Sources: pages/palvelun-esittely-en.md:49-50; pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei ole OAuth-ohjetta; käyttäjä tunnistetaan Digitraffic-User-otsikolla, ja käyttäjähallinta/API-avaimet mainitaan vain piilotettuna kehityskohteena.
Sources: pages/ohjeita.md:37-60; _developments/yleinen-digitraffic-user-management-en.md:1-14

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token flow: users are identified with the Digitraffic-User header, user management/API keys appear only as a hidden planned item, and sending an Authorization header to weathercam requests makes them fail with code 400.
Sources: pages/ohjeita-en.md:44-65, 338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14