## mn-01
Answer: 5 requests per minute per IP address. That is the MQTT limit for connections that do not send the Digitraffic-User header. With the header you can make considerably more requests. If you go over the limit, the service returns error code 429.
Sources: pages/ohjeita-en.md:137-156; pages/ohjeita.md:136-155

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden, kun Digitraffic-User-otsikkoa ei ole mukana. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa koodin 429.
Sources: pages/ohjeita.md:136-155; _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-03
Answer: The service returns error code 406. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125; pages/ohjeita.md:116-124

## mn-04
Answer: Vanha versio on saatavilla vielä kuusi kuukautta uuden version julkaisun jälkeen, ja sitten se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75; pages/ohjeita-en.md:67-80

## mn-05
Answer: 31 August 2017 (31.8.2017). The old SOAP interfaces had provided road traffic data for almost 10 years and were replaced by REST interfaces.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The capital region (PKS) travel time system stopped on 29.12.2017. These endpoints stopped updating:
- `/api/v1/data/fluency-current`
- `/api/v1/data/fluency-current/{id}`
- `/api/v1/data/fluency-history-previous-day`
- `/api/v1/data/fluency-history-previous-day/{id}`
- `/api/v1/data/fluency-history/{id}` (its history ends on 29.12.)

`/api/v1/data/free-flow-speeds` still contains PKS free-flow speeds, but those have not been updated since 2010 and will not be. The LAM point data in that endpoint keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: Production was updated on 3.10.2017 from 10:24 to 11:02.
- Road: DPO-188, LAM station data also in Datex II format.
- Marine: DPO-196, a separate controller for the BETA APIs.
Sources: _posts/2017-10-03-release.md:1-26

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneet junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:588-596

## mn-09
Answer: Sijaintisyöte gtfs-rt-locations päivittyy 10 sekunnin välein. Muutostietosyöte gtfs-rt-updates (muutostiedot, ennusteet, toteumat ja perumiset) päivittyy minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit takes up six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31; pages/pysahdyssektorit.md:28-31

## mn-11
Answer: Tankkerin alkuperäiset arvot 80–89 muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size (`limit`) is currently fixed at 500, but it may change as the amount of data grows. Paging is cursor-based: you add `?cursor=<nextCursor>` to get the next page.

To get the whole dataset at once, use the snapshot file, which is generated every minute. Either set `limit=ALL` or append `/all` to the URL, for example `/api/charging-network/v1/locations/statuses/all`. This also works for the Datex II endpoints. A `?limit=ALL` request returns an HTTP 302 redirect to the `/all` snapshot endpoint, so calling that endpoint directly is recommended.
Sources: pages/afir-en.md:46-110

## mn-14
Answer: /api/port-call/v1/ -rajapinnoista ei tule uutta dataa 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavilla. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer:
- **13.4.2027:** tiepuolen säätietojen muut v1-rajapinnat (ennusteiden v1-rajapinnat poistuvat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat ja DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa enää 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-24; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettiin, että tuki loppuu 20.10.2026, mutta poisto siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15-17; _posts/2026-10-27-road-deprecated-apis.md:23-24

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa. Syynä ovat Väyläviraston järjestelmämuutokset.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:44-50

## mn-19
Answer: Do not put any personal information in it, such as a person's name or email address. If you want several apps to be identified as yours, use a nickname, for example `Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän; numerot (esim. yleisraja 60/min) koskevat kyselyitä ilman otsikkoa.
Sources: pages/ohjeita.md:37-41,143-155; _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer:
- Deprecations are announced on the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` (e.g. `true`) and `Sunset` (the planned removal date).
- Deprecated APIs and their sunset dates are also listed on the Support → API changes page.
- New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98; pages/ohjeita.md:77-95

## mn-21
Answer: NOT DOCUMENTED. There is no per-call price in the documents: use of the data is free and needs no contract with Fintraffic, and it may be used commercially under the CC 4.0 BY license as long as the source is credited.
Sources: pages/palvelun-esittely.md:45-51; pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. OAuth-tunnuksista ei ole ohjetta; käyttäjähallinta ja API-avaimet mainitaan vain piilotettuna kehityskohteena, kelikamerakuvissa Authorization-otsikkoa ei tueta (ja se aiheuttaa virheen 400), ja AFIR-MQTT:tä voi kuunnella anonyymisti.
Sources: _developments/yleinen-digitraffic-user-management.md:1-15; pages/ohjeita.md:386-390; pages/afir.md

## mn-23
Answer: NOT DOCUMENTED. There are no bearer-token instructions: user management and API keys appear only as a hidden planned item, weather camera requests fail with code 400 if you send an Authorization header, and the APIs are used without authentication (identification is through the Digitraffic-User header).
Sources: _developments/yleinen-digitraffic-user-management-en.md:14; pages/ohjeita-en.md:338-342; pages/afir-en.md:190-195