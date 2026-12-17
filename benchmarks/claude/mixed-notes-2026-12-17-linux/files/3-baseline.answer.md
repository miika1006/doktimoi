I answered 21 of the 24 questions from the documents. The other three (mn-20, mn-22 and mn-23) are not documented: there is no request limit for users who send the header, and no OAuth or bearer token procedure.

## mn-01
Answer: 5 requests per minute, limited per IP address. This limit applies to requests without the Digitraffic-User header; you can make more requests when the header is set.
Sources: pages/ohjeita-en.md:137-156; pages/ohjeita.md:136-155

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden (kelikamerakuvat). Raja koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-155; pages/ohjeita-en.md:146-156

## mn-03
Answer: HTTP error code 406. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125; pages/ohjeita.md:121-124

## mn-04
Answer: Vanha versio on saatavilla vielä kuusi kuukautta sen jälkeen, kun uusi versio on julkaistu ja vanha merkitty vanhentuneeksi. Sen jälkeen se poistetaan palvelusta. Tänä aikana vanhan rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-76; pages/ohjeita-en.md:67-80

## mn-05
Answer: 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years, and the replacement is the REST APIs.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The capital region (PKS) system was shut down on 29.12.2017. These endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`: data stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`: data stopped updating.
- `/api/v1/data/fluency-history/{id}`: history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: the PKS free-flow speeds have not updated since 2010 and will not update. The endpoint's LAM station data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production update ran on 3.10.2017 from 10:24 to 11:02.
- Road: DPO-188, LAM station data also available in DATEX II format.
- Marine: DPO-196, a separate controller for BETA APIs.
Sources: _posts/2017-10-03-release.md:1-30

## mn-08
Answer: Paketti generoidaan päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat sekä menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:578-597

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumat ja perumiset) päivitetään minuutin välein. Vastaava staattinen paketti on gtfs-passenger-stops.zip.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors. For comparison, Sm1, Sm2 and Sm4 units take four, and IC, P and S carriages take one.
Sources: pages/pysahdyssektorit-en.md:26-31; pages/pysahdyssektorit.md:31

## mn-11
Answer: Tankkerit (alkuperäinen arvo 80–89) muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size (`limit`) is currently fixed at 500, but it may change in the future. Paging is cursor-based: you pass `?cursor=<nextCursor>`, and there are no more pages when `nextCursor` is null or missing.

To get the whole dataset at once, use the snapshot file, which is generated every minute. Either append `/all` to the URL (e.g. `/api/charging-network/v1/locations/statuses/all`) or set `limit=ALL`. `?limit=ALL` returns an HTTP 302 redirect to the `/all` snapshot endpoint, so using `/all` directly is recommended. The same applies to the DATEX II endpoints.
Sources: pages/afir-en.md:46-110

## mn-14
Answer: 1.1.2027 alkaen /api/port-call/v1/ -rajapinnoista ei tule enää uutta dataa, mutta historiatieto on vielä saatavissa. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- **13.4.2027:** muut säätietojen v1-rajapinnat (v1-ennusterajapinnat poistuvat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa 1.1.2027 jälkeen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-25; _posts/2026-10-27-road-deprecated-apis-en.md:15-28; _posts/2026-11-13-port-call-v1.md:15-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettiin, että tuki loppuu 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Korvaavat rajapinnat käyttävät DATEX II 3.5- ja 3.7-versioita.
Sources: _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-16; _posts/2026-10-27-road-deprecated-apis-en.md:18-25, 78-82

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-21

## mn-18
Answer: KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (anturi 5122, yksikkö km/h). Suunnan 2 vastaava anturi on KESKINOPEUS_5MIN_LIUKUVA_SUUNTA2 (5125).
Sources: pages/lam.md:50; pages/lam-en.md:49

## mn-19
Answer: Do not put any personal information (PII) in it, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57; pages/ohjeita.md:46-51

## mn-20
Answer: NOT DOCUMENTED. Ohjeissa annetaan rajat vain kyselyille ilman otsikkoa (esim. yleisraja 60/min) ja todetaan, että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", mutta tarkkaa lukua ei kerrota.
Sources: pages/ohjeita.md:136-155; pages/ohjeita-en.md:137-156

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` (e.g. `Deprecation: true`) and `Sunset` (the planned removal date). Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98; pages/ohjeita.md:83-90

## mn-21
Answer: There is no per-call price. Using the data is free and needs no contract with Fintraffic. The data is licensed under Creative Commons 4.0 BY, which allows commercial use as long as you credit the source and follow the attribution and licensing terms.
Sources: pages/palvelun-esittely-en.md:46-52; pages/palvelun-esittely.md:44-51; pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnusten hakua. Sovellus tunnistetaan Digitraffic-User-otsikolla, ja Authorization-otsikkoa ei tueta kelikamerakuvien haussa (se aiheuttaa virheen 400). Käyttäjähallinta ja API-avaimet mainitaan vain piilotettuna kehityskohteena.
Sources: pages/ohjeita.md:36-51, 386-390; _developments/yleinen-digitraffic-user-management.md:1-15

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer token or authentication flow. Clients identify themselves with the Digitraffic-User header, and using an Authorization header makes weathercam requests fail with code 400. User management and API keys appear only as a hidden planned development item.
Sources: pages/ohjeita-en.md:44-57, 338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14