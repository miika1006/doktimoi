## mn-01
Answer: Without the Digitraffic-User header you can make 5 MQTT requests per minute, counted per IP address. With the header set, you can make more requests.
Sources: pages/ohjeita-en.md:137-156; pages/ohjeita.md:145-157

## mn-02
Answer: Kelikamerakuviin saa tehdä 60 kyselyä minuutissa ilman Digitraffic-User-otsikkoa, ja raja lasketaan IP-osoitteen mukaan. Jos otsikko on mukana, kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-157; pages/ohjeita-en.md:149-155

## mn-03
Answer: You get error code `406`. Compression is mandatory on all interfaces except weather camera images. To allow it, send the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Vanha rajapintaversio on käytettävissä vielä kuusi kuukautta uuden version julkaisun jälkeen. Sen jälkeen se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:67-75; pages/ohjeita-en.md:73-80

## mn-05
Answer: Digitraffic's old SOAP interfaces reached end of life on 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years, and as open data since 2014.
Sources: _posts/2017-08-31-old-api-eol.md:1-16

## mn-06
Answer: The capital region (PKS) travel time system was shut down on 29.12.2017. After that:
- These endpoints stopped updating: `/api/v1/data/fluency-current`, `/api/v1/data/fluency-current/{id}`, `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`.
- The history in `/api/v1/data/fluency-history/{id}` ended on 29.12.
- In `/api/v1/data/free-flow-speeds`, the PKS free-flow speeds had not been updated since 2010 and would not be updated. The TMS (LAM) point data in that endpoint continued to update.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production update ran on 3.10.2017 from 10:24 to 11:02. It made two changes:
- Road: DPO-188, TMS (LAM) station data also made available in DATEX II format.
- Marine: DPO-196, BETA APIs got their own Controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Junien GTFS-paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: Sijaintisyöte `gtfs-rt-locations` päivitetään 10 sekunnin välein. Muutostiedot `gtfs-rt-updates` (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit takes up six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkerien alustyypit (alkuperäinen arvo 80–89) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus-en.md:26-38

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) suodatetaan pois AIS-viesteistä.
Sources: pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size is currently fixed at 500 and is shown in the `limit` field. It may change in the future as the amount of data grows.

Pagination is cursor-based: use `?cursor=<nextCursor>`, and when `nextCursor` is null or missing there are no more pages.

To get the whole dataset at once, use the snapshot, which is generated every minute. Either append `/all` to the URL (for example `/api/charging-network/v1/locations/statuses/all`) or set `?limit=ALL`. With `limit=ALL` the service returns an HTTP 302 redirect to the snapshot endpoint, so calling `/all` directly is recommended. The same applies to the DATEX II endpoints.
Sources: pages/afir-en.md:48-110; pages/afir.md:94-107

## mn-14
Answer: Port Call v1 -rajapintoihin (`/api/port-call/v1/`) ei tule enää uutta dataa 1.1.2027 alkaen, mutta historiatieto on vielä saatavissa. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat seuraavat rajapinnat:
- 13.4.2027: muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuvat jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat.
- 13.4.2027: DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:14-25; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: DATEX II 2.2.3 -rajapinnat poistuvat 13.4.2027. Aiemmin poistumispäiväksi ilmoitettiin 20.10.2026, mutta tiedotteessa 27.10.2026 poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-25; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä. Se merkittiin poistuvaksi 27.10.2026, koska SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten johdosta.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-18

## mn-18
Answer: Anturi on KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (anturin numero 5122, yksikkö km/h). Suunnan 2 vastaava anturi on KESKINOPEUS_5MIN_LIUKUVA_SUUNTA2 (5125).
Sources: pages/lam.md:50; pages/lam-en.md:49

## mn-19
Answer: Do not put any personal information (PII), such as a person's name or email address, in the header. If you want to be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:35-56

## mn-20
Answer: NOT DOCUMENTED. Ohjeissa sanotaan vain, että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän"; minuuttikohtaista rajaa ei anneta, vaan taulukon rajat (esim. yleisraja 60/min, MQTT 5/min) koskevat kyselyitä ilman otsikkoa.
Sources: pages/ohjeita.md:136-157; pages/ohjeita.md:39-45

## mn-24
Answer: Deprecations are announced in three ways:
- Notices of API deprecations are given via the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.

New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they say using the data is free and needs no contract with Fintraffic, and the CC 4.0 BY licence allows commercial use as long as the source is credited.
Sources: pages/palvelun-esittely-en.md:46-52; pages/kayttoehdot-en.md:11-13

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnuksen hakemista; ne kertovat, että tiedon käyttö ei vaadi sopimusta, sovellus tunnistetaan Digitraffic-User-otsikolla, MQTT:tä voi kuunnella anonyymisti (tai tunnuksella digitraffic / digitrafficPassword), ja käyttäjähallinta ja API-avaimet ovat vasta kehityskohteena.
Sources: pages/ohjeita.md:39-45; pages/afir.md:194-197; _developments/yleinen-digitraffic-user-management-en.md:1-14; pages/palvelun-esittely-en.md:46-52

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; they say using the API needs no contract, applications identify themselves with the Digitraffic-User header, "User Management and API keys" is only listed as a development item, and an Authorization header makes weathercam requests fail with code 400.
Sources: pages/ohjeita-en.md:44-52; pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14; pages/palvelun-esittely-en.md:46-52