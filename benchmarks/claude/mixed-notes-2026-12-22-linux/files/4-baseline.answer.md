I found answers for 20 of the 24 questions. Four are not documented: the request limit when the Digitraffic-User header is set (mn-20), MQTT without the header (mn-01) aside from the 5-per-minute table entry, and both OAuth/bearer-token questions (mn-22, mn-23). Correction on mn-01: it is documented (5 per minute); the four not documented are mn-20, mn-22, mn-23, and mn-21 is answered as "no price, the data is free".

## mn-01
Answer: 5 requests per minute per IP address (MQTT, without the Digitraffic-User header). You can make more requests if you set the header.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: Kelikamerakuviin saa tehdä 60 kyselyä minuutissa IP-osoitetta kohden ilman Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:137-156

## mn-03
Answer: HTTP `406`. Compression is mandatory on all interfaces except weather camera images; send `Accept-Encoding: gzip` (or use `curl --compressed`).
Sources: pages/ohjeita-en.md:117-135

## mn-04
Answer: Kuusi kuukautta uuden version julkaisusta, minkä jälkeen vanha versio poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75

## mn-05
Answer: On 31 August 2017 (31.8.2017). The old SOAP interfaces had provided road traffic data for almost 10 years. The new REST interfaces replaced them.
Sources: _posts/2017-08-31-old-api-eol.md:14-22

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29.12.2017. After that:
- These stopped updating: `/api/v1/data/fluency-current`, `/api/v1/data/fluency-current/{id}`, `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`.
- History in `/api/v1/data/fluency-history/{id}` ends on 29.12.
- In `/api/v1/data/free-flow-speeds`, the PKS free-flow speeds have not updated since 2010 and will not update. The LAM points in that endpoint keep updating.

An extra production deployment was made on 28.12.2017 between 12:00 and 13:00.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The applications were updated on 3.10.2017 between 10:24 and 11:02.
- Road: DPO-188, LAM station data is also available in Datex II format.
- Marine: DPO-196, BETA interfaces got their own Controller.
Sources: _posts/2017-10-03-release.md:1-26

## mn-08
Answer: GTFS-paketti generoidaan uudelleen päivittäin noin klo 5.00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:588-596

## mn-09
Answer: `gtfs-rt-locations` (junien sijainnit) päivittyy 10 sekunnin välein. `gtfs-rt-updates` (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivittyy minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit takes up six subsectors. For comparison, Sm1, Sm2 and Sm4 units take four, and IC, P and S carriages take one each.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Alkuperäiset arvot 80–89 (tankkeri) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, but it may change in the future as the amount of data grows. To get the whole dataset at once, set `limit=ALL` or append `/all` to the URL. This returns a snapshot file that is generated every minute, and the same works for the Datex II endpoints. `?limit=ALL` answers with an HTTP 302 redirect to the snapshot endpoint, for example `/api/charging-network/v1/locations/statuses/all`. When paging normally, use `?cursor=<nextCursor>`; a missing or `null` `nextCursor` means there are no more pages.
Sources: pages/afir-en.md:49-51, 86-99

## mn-14
Answer:
- 1.1.2027 alkaen `/api/port-call/v1/`-rajapintoihin ei tule enää uutta dataa. Historiatieto on edelleen saatavilla.
- 1.7.2027 rajapinnat poistuvat käytöstä.

Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen. Vuonna 2026 v2:ssa on vain pilottiorganisaatioiden dataa.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer:
- 13.4.2027: muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat ja DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettiin, että tuki päättyy 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Korvaavat rajapinnat ovat DATEX II 3.5- ja 3.7-muodossa.
Sources: _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15-17; _posts/2026-10-27-road-deprecated-apis.md:22-24, 75-79

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi, ja `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026. Rajapinta ei enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: Anturi 5122 `KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1` (km/h). Suunnan 2 vastine on 5125.
Sources: pages/lam.md:50

## mn-19
Answer: Do not put any personal information (PII), such as a person's name or email address, in the header. If you want to be identified as the owner of several apps, use a nickname, for example `Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Ohjeet antavat raja-arvot (esim. yleisrajoitus 60/min, MQTT 5/min, infra- ja jeti-api 30/min) vain kyselyille ilman otsikkoa ja sanovat vain, että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän".
Sources: pages/ohjeita.md:137-156; _posts/2024-12-03-api-throttles-turned-on-en.md:16-21

## mn-24
Answer:
- Deprecations are announced through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation: true` and `Sunset: <date>`.
- Deprecated APIs and their sunset dates are also listed on the Support → API changes page.
- New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98

## mn-21
Answer: There is no per-call price. Using the data is free and needs no contract with Fintraffic. Commercial use is allowed under the Creative Commons 4.0 BY licence, as long as you credit the source and follow the attribution terms.
Sources: pages/palvelun-esittely.md:46-50; pages/palvelun-esittely-en.md:50; pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. Dokumentit eivät kuvaa OAuth-tunnistautumista: käyttäjä tunnistetaan Digitraffic-User-otsikolla, käyttäjähallinta ja API-avaimet ovat vain piilotettu kehitysajatus, ja Authorization-otsikko saa kelikamerapyynnöt epäonnistumaan koodilla 400.
Sources: pages/ohjeita.md; pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management.md:14

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication: users identify themselves with the Digitraffic-User header, and an `Authorization` header makes weathercam requests fail with code 400. User management and API keys appear only as a hidden development item.
Sources: pages/ohjeita-en.md:44-57, 338-342; _developments/yleinen-digitraffic-user-management-en.md:14