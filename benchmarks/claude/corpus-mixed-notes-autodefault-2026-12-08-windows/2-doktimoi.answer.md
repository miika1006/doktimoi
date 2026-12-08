## mn-01
Answer: 5 requests per minute, limited per IP address. This limit applies only to requests without the Digitraffic-User header, and you can make more requests when the header is set. Over the limit, the service returns `429`.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa, rajattuna IP-osoitteen mukaan. Raja koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin `429`.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: `406`. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi, ja se poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti. Vanhentunut rajapinta palauttaa `Deprecation`- ja `Sunset`-otsakkeet.
Sources: pages/ohjeita.md:62-95

## mn-05
Answer: On 31 August 2017 (31.8.2017). The interfaces had provided road traffic data for almost 10 years, and the data had been open data since 2014. The new REST interfaces replaced them.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29.12.2017. These endpoints stopped updating:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`
- `/api/v1/data/fluency-history/{id}`: its history ends on 29.12.

In addition, the PKS free-flow speeds in `/api/v1/data/free-flow-speeds` have not updated since 2010 and will not update. The endpoint's TMS (LAM) point data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The update ran from 10:24 to 11:02 and had two changes:
- Road (TIE): DPO-188, TMS (LAM) station data also in DATEX II format.
- Marine (MERI): DPO-196, a separate controller for the BETA interfaces.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5.00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:578-611

## mn-09
Answer: `gtfs-rt-locations` (sijainnit) päivittyy 10 sekunnin välein. `gtfs-rt-updates` (muutostiedot, ennusteet, toteumat ja perumiset) päivittyy minuutin välein.
Sources: pages/rautatieliikenne.md:578-611

## mn-10
Answer: Six subsectors per Sm5 unit. For comparison, Sm1, Sm2 and Sm4 units take four subsectors, and IC, P and S carriages take one.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Arvoon 80. Alkuperäiset arvot 80–89 muunnetaan arvoon 80 (Tankkeri).
Sources: pages/ais-kuvaus.md:1-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size (the `limit` field) is currently fixed at 500, but it may change as the amount of data grows. Paging uses a cursor: pass `?cursor=<nextCursor>` to get the next page. To get the whole dataset at once, use the snapshot, which is generated every minute: append `/all` to the URL (for example `/api/charging-network/v1/locations/statuses/all`) or set `limit=ALL`. `?limit=ALL` returns an HTTP 302 redirect to the `/all` endpoint, so calling `/all` directly is recommended. The same applies to the DATEX II endpoints.
Sources: pages/afir-en.md:46-110

## mn-14
Answer: `/api/port-call/v1/` -rajapinnoista ei tule uutta dataa 1.1.2027 alkaen, mutta historiatieto on vielä saatavissa. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer:
- 13.4.2027: muut tiepuolen säätietojen v1-rajapinnat, kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.

Ennusteiden v1-rajapinnat poistuivat jo 3.11.2026, eli ne eivät kuulu vuoden 2027 poistoihin.
Sources: _posts/2026-10-27-road-deprecated-apis.md:1-27; _posts/2026-11-13-port-call-v1.md:1-22

## mn-16
Answer: 13.4.2027. Poiston piti alun perin tapahtua 20.10.2026, mutta 27.10.2026 julkaistun tiedotteen mukaan se siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Tilalle suunnitellaan tukea versioille 3.7 ja 4.0.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17; _posts/2026-08-18-road-datex2-3-7.md:25-33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: `KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1`. Lähde on LAM-asemien DATEX II 3.5 -rajapintojen julkaisutiedote.
Sources: _posts/2025-01-14-new-api-tms-datex2.md:1-32

## mn-19
Answer: No personal information, such as a person's name or email address. To be identified as the owner of several apps, use a nickname instead, for example `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Ohjeet antavat lukuarvot vain kyselyille ilman otsikkoa ja kertovat ainoastaan, että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän".
Sources: pages/ohjeita.md:37-45, 136-155; pages/ohjeita-en.md:137-156

## mn-24
Answer: Notices of API deprecations are given via the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are listed on the page Support → API changes. New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:67-98

## mn-21
Answer: NOT DOCUMENTED. The terms of service say only that the data is licensed under Creative Commons 4.0 BY, which allows commercial use when the source is credited; no per-call price is mentioned.
Sources: pages/kayttoehdot-en.md:1-14

## mn-22
Answer: NOT DOCUMENTED. Dokumentaatiossa ei kuvata OAuth-tunnuksia. Siinä kerrotaan, että kelikamerakuvien haussa ei tueta Authorization-otsikkoa, että MQTT:tä voi kuunnella anonyymisti (tarvittaessa tunnuksella digitraffic / digitrafficPassword), ja että käyttäjähallinta ja API-avaimet ovat kehityslistalla piilotettuna kohteena.
Sources: pages/ohjeita.md:386-390; pages/afir.md:192-198; _developments/yleinen-digitraffic-user-management.md:1-15

## mn-23
Answer: NOT DOCUMENTED. The docs describe no bearer token. They say the Authorization header makes weathercam requests fail with code 400, that applications identify themselves with the Digitraffic-User header, and that user management with API keys is only a hidden development item.
Sources: pages/ohjeita-en.md:34-57, 338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14