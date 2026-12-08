I have the evidence for all 24 questions. Two of them (mn-15 and mn-16) depend on a newer notice that changes an earlier date. Three are not in the documents: mn-20, mn-21 and the OAuth/token pair, mn-22 and mn-23.

## mn-01
Answer: 5 requests per minute, counted per IP address, without the Digitraffic-User header. Over the limit, the service returns `429`. Using the header allows more requests.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden, kun Digitraffic-User-otsikkoa ei käytetä. Rajan ylittyessä palvelu palauttaa virhekoodin `429`. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: HTTP `406`. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-135

## mn-04
Answer: Kuusi kuukautta uuden version julkaisusta. Sen jälkeen vanha versio poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virhekorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita-en.md:67-98

## mn-05
Answer: 31 August 2017 (31.8.2017).
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The capital region travel time system shut down on 29.12.2017. Five endpoints stopped updating:
- `/api/v1/data/fluency-current`
- `/api/v1/data/fluency-current/{id}`
- `/api/v1/data/fluency-history-previous-day`
- `/api/v1/data/fluency-history-previous-day/{id}`
- `/api/v1/data/fluency-history/{id}`, whose history ends on 29.12.

In `/api/v1/data/free-flow-speeds`, the capital region free-flow speeds have not updated since 2010 and will not update. The TMS (LAM) points in that endpoint keep updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The update ran 10:24–11:02 and had two changes:
- **Road:** DPO-188, TMS (LAM) station data also offered in DATEX II format.
- **Marine:** DPO-196, a separate controller for BETA APIs.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan päivittäin noin klo 5:00. Se sisältää kaikki tulevat junat ja menneet junat viimeisen seitsemän päivän ajalta. Englanninkielisen sivun mukaan paketin pitäisi olla valmis viimeistään klo 7:00.
Sources: pages/rautatieliikenne.md:578-611; pages/rautatieliikenne-en.md:160-180

## mn-09
Answer: Sijaintisyöte gtfs-rt-locations päivittyy 10 sekunnin välein. Muutostiedot gtfs-rt-updates päivittyvät minuutin välein. Englanninkielinen sivu sanoo yleisesti, että reaaliaikasyöte päivittyy 10 sekunnin välein.
Sources: pages/rautatieliikenne.md:578-611; pages/rautatieliikenne-en.md:160-180

## mn-10
Answer: One Sm5 unit takes six subsectors.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Arvoon 80. Alkuperäiset arvot 80–89 (tankkeri) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40; pages/ais-kuvaus-en.md:1-38

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) suodatetaan pois AIS-viesteistä.
Sources: pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size is fixed at 500 for now and may change as the data grows. Paging uses a cursor: `?cursor=<nextCursor>`.

To get the whole dataset at once, either:
- set `limit=ALL`, which returns an HTTP 302 redirect to the snapshot, or
- add `/all` to the URL, for example `/api/charging-network/v1/locations/statuses/all`.

The snapshot file is generated every minute. The same works for the DATEX II endpoints. Using the `/all` endpoint directly is recommended.
Sources: pages/afir-en.md:46-90; pages/afir-en.md:92-110

## mn-14
Answer: 1.1.2027 alkaen `/api/port-call/v1/`-rajapinnoista ei tule enää uutta dataa, mutta historiatieto on yhä saatavissa. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:14-22

## mn-15
Answer:
- **13.4.2027:** muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuvat jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat.
- **13.4.2027:** DATEX II 2.2.3 -rajapinnat. Poisto siirtyi aiemmin ilmoitetusta 20.10.2026:sta.
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:1-30; _posts/2026-11-13-port-call-v1.md:14-22

## mn-16
Answer: 13.4.2027. Alun perin poistoksi ilmoitettiin 20.10.2026, mutta 27.10.2026 tiedote siirsi sen samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:19-25; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` poistuu käytöstä 27.10.2026, eikä siihen tule enää uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life-en.md:1-23

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastine on 5125.
Sources: pages/lam.md:48-58

## mn-19
Answer: No personal information, such as a person's name or email address. The header should identify the user party and/or application.
Sources: pages/ohjeita-en.md:44-57

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän, eivätkä anna lukuarvoa. Taulukon rajat koskevat kyselyitä ilman otsikkoa.
Sources: pages/ohjeita.md:136-155; pages/ohjeita-en.md:137-156; _posts/2024-12-03-api-throttles-turned-on-en.md:1-21

## mn-24
Answer: Users are told in three ways:
- Deprecation notices go out through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` (e.g. `Deprecation: true`) and `Sunset` (the date).
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.

New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:67-98

## mn-21
Answer: NOT DOCUMENTED. There is no per-call price: the data is free to use, needs no contract, and is licensed under CC BY 4.0, which allows commercial use when the source is credited.
Sources: pages/kayttoehdot-en.md:1-14; pages/palvelun-esittely-en.md:1-52; pages/rautatieliikenne.md:2796-2805

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei ole OAuth-tunnistautumista: rajapintoja käytetään ilman tunnusta, ja käyttäjä tunnistetaan Digitraffic-User-otsikolla. Käyttäjähallinta ja API-avaimet mainitaan vain piilotettuna kehityskohteena, ja Authorization-otsikko saa kelikamerapyynnöt epäonnistumaan koodilla 400.
Sources: pages/ohjeita-en.md:44-57; pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication: the APIs are used without credentials, with a Digitraffic-User header to identify the user. An `Authorization` header makes weathercam requests fail with 400. API keys appear only as a hidden planned item, and anonymous MQTT can use the public account digitraffic / digitrafficPassword.
Sources: pages/ohjeita-en.md:44-57; pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14; pages/afir.md:192-238