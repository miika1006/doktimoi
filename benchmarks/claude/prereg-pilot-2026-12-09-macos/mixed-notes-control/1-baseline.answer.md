All 24 questions are answered below. Six of them (mn-15, mn-20, mn-21, mn-22, mn-23, mn-24) depend on reading the documents closely, so I've flagged how I read each one.

- **mn-20:** the documents give no number for the limit with the header.
- **mn-21, mn-22, mn-23:** no price per call or token procedure is documented. The documents say use is free and only recommend the `Digitraffic-User` header.
- **mn-15:** the answer combines two separate news posts.
- **mn-24:** the docs also mention a summary page whose content isn't in the corpus (its source file has only front matter).

## mn-01
Answer: 5 requests per minute per IP address. That limit applies to requests without the Digitraffic-User header; with the header you can make more.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden (kelikamerakuvat). Rajoitus koskee kyselyitä ilman Digitraffic-User-otsikkoa; otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: HTTP error code 406. Compression (`Accept-Encoding: gzip`) is required on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi ja poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana vanhan rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75; pages/ohjeita-en.md:67-80

## mn-05
Answer: 31 August 2017 (31.8.2017). The old SOAP interfaces had served road traffic data for almost 10 years. They were replaced by REST interfaces.
Sources: _posts/2017-08-31-old-api-eol.md:14-22

## mn-06
Answer: The capital region travel time system was shut down on 29.12.2017. These endpoints were affected:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}`: history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: the capital region free-flow speeds there have not been updated since 2010 and will not be. The endpoint's LAM station data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:15-35

## mn-07
Answer: The update ran on 3.10.2017 from 10:24 to 11:02. It made two changes:
- Road: DPO-188 made LAM station data available in Datex II format as well.
- Marine: DPO-196 gave the BETA interfaces their own Controller.
Sources: _posts/2017-10-03-release.md:1-25

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:578-603

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-603

## mn-10
Answer: Six subsectors per Sm5 unit. For comparison, Sm1, Sm2 and Sm4 units take four, and IC, P and S carriages take one.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Tankkerin alkuperäiset arvot 80–89 muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40; pages/ais-kuvaus-en.md:26-38

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size (the `limit` field) is currently fixed at 500, but it may change as the amount of data grows. To get the whole dataset at once:
- Use the snapshot, which is generated every minute, by appending `/all` to the URL, e.g. `/api/charging-network/v1/locations/statuses/all`.
- Or set `limit=ALL`. That returns an HTTP 302 redirect to the snapshot endpoint, so calling the snapshot directly is recommended.
- The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:87-110

## mn-14
Answer: 1.1.2027 alkaen /api/port-call/v1/ -rajapintoihin ei tule enää uutta dataa. Rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on saatavissa siihen asti, ja korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22; _posts/2026-11-13-port-call-v1-en.md:17-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026).
- 13.4.2027: kaikki liikennetiedotteiden v1-rajapinnat.
- 13.4.2027: DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:16-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin poistoksi ilmoitettiin 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Korvaavat rajapinnat ovat DATEX II 3.5- ja 3.7-muodossa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:21-25; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-16

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkittiin poistuvaksi 27.10.2026. Se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä. Jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-19

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:44-50

## mn-19
Answer: Do not send personal information (PII) such as a person's name or email address. If you want several apps linked to you, use a nickname, e.g. `Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Ohjeissa annetaan vain rajat ilman otsikkoa (esim. yleisraja 60/min, MQTT 5/min) ja sanotaan, että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", mutta otsikollisten kyselyjen lukuarvoa ei kerrota.
Sources: pages/ohjeita.md:136-155; _posts/2024-12-03-api-throttles-turned-on-en.md:16-22

## mn-24
Answer: Users are told in three ways:
- Deprecation notices are published through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset` (e.g. `Deprecation: true`, `Sunset: Tue,1 Nov 2022 00:00:00 GMT`).
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.

New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98; pages/ohjeita.md:77-95

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they say using the data is free and needs no contract with Fintraffic, and that the CC 4.0 BY license allows commercial use if the source is credited.
Sources: pages/palvelun-esittely-en.md:45-51; pages/palvelun-esittely.md:44-50; pages/kayttoehdot-en.md:10-20

## mn-22
Answer: NOT DOCUMENTED. Ohjeissa ei kuvata OAuth-tunnuksia; rajapintojen käyttö on maksutonta ilman sopimusta, suositeltu tunniste on Digitraffic-User-otsikko, ja käyttäjähallinta ja API-avaimet mainitaan vain piilotettuna kehityskohteena.
Sources: pages/ohjeita.md:24-60; pages/palvelun-esittely.md:44-50; _developments/yleinen-digitraffic-user-management.md:1-15

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; requests are only asked to identify themselves with the Digitraffic-User header, and "User Management and API keys" appears only as a hidden planned development item.
Sources: pages/ohjeita-en.md:24-65; pages/palvelun-esittely-en.md:45-51; _developments/yleinen-digitraffic-user-management-en.md:1-14