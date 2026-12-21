## mn-01
Answer: 5 requests per minute per IP address. This limit applies to requests without the Digitraffic-User header; you can make more requests when the header is set. When the limit is exceeded, the service returns error code 429.
Sources: pages/ohjeita-en.md:137-155; pages/ohjeita.md:138-155

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Kun raja ylittyy, palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:138-155; pages/ohjeita-en.md:144-155

## mn-03
Answer: Error code `406`. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha rajapinta merkitään vanhentuneeksi ja poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:64-77

## mn-05
Answer: On 31.8.2017 (31 August 2017). The old interfaces had provided road traffic data for almost 10 years, and the data had also been available as open data since 2014.
Sources: _posts/2017-08-31-old-api-eol.md:12-22

## mn-06
Answer: The capital region (PKS) travel time system stopped on 29.12.2017. Affected endpoints:
- These stopped updating: `/api/v1/data/fluency-current`, `/api/v1/data/fluency-current/{id}`, `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`.
- The history in `/api/v1/data/fluency-history/{id}` ends on 29.12.
- `/api/v1/data/free-flow-speeds` still contains PKS free-flow speeds, but they have not been updated since 2010 and will not be. The TMS (LAM) point data in this endpoint continues to update.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02.
- Road: DPO-188, TMS (LAM) station data is now also available in Datex II format.
- Marine: DPO-196, a separate controller for the BETA APIs.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneet junat viimeiseltä seitsemältä päivältä. Paketteja on kolme:
- gtfs-all.zip sisältää kaikki junat.
- gtfs-passenger.zip sisältää matkustajajunat.
- gtfs-passenger-stops.zip sisältää matkustajajunat ja vain ne pysähdykset, joissa juna oikeasti pysähtyy.
Sources: pages/rautatieliikenne.md:578-604

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein. Molemmat ovat protobuf-muodossa.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: Six subsectors per Sm5 unit.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Arvolle 80. Alkuperäiset arvot 80–89 muunnetaan arvoksi 80 (Tankkeri).
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, shown in the `limit` field. It may change as the amount of data grows. Paging uses a cursor: pass the `nextCursor` value as `?cursor=...`. To get the whole dataset at once, use the snapshot file, which is generated every minute, in one of two ways:
- Append `/all` to the URL, for example `/api/charging-network/v1/locations/statuses/all`. This is the recommended way.
- Set `limit=ALL`. This returns an HTTP 302 redirect to the snapshot endpoint.

The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:46-101; pages/afir.md:104-105

## mn-14
Answer: Port Call v1 -rajapinnoista (/api/port-call/v1/) ei tule enää uutta dataa 1.1.2027 alkaen. Rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on edelleen saatavilla. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer:
- 13.4.2027 poistuvat säätietojen muut v1-rajapinnat (ennusteiden v1 poistuu jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- 1.7.2027 poistuvat Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa 1.1.2027 jälkeen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:1-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettu poistumispäivä oli 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17; _posts/2026-08-18-road-datex2-3-7.md:25-33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: `KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1`, joka on liukuva viiden minuutin keskinopeus suunnassa 1.
Sources: _posts/2025-01-14-new-api-tms-datex2.md:14-27; pages/lam.md:50

## mn-19
Answer: No personal information, such as a person's name or email address. If you want several applications linked to you, use a nickname, for example `Digitraffic-User: Junamies/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:52-58; pages/ohjeita.md:47-52

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat raja-arvot vain kyselyille ilman otsikkoa (esim. yleisraja 60/min, MQTT 5/min) ja toteavat, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän, mutta tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:138-155; pages/ohjeita-en.md:144-155; _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer: Users are told in three ways:
- Deprecation notices are given through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.

New API versions are also announced on the site and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:67-98; pages/ohjeita.md:64-95

## mn-21
Answer: NOT DOCUMENTED. The terms of service say the open data is licensed under Creative Commons 4.0 BY and may be used even commercially as long as the source is credited; no per-call price is mentioned.
Sources: pages/kayttoehdot-en.md:1-14

## mn-22
Answer: NOT DOCUMENTED. OAuth-tunnusta ei mainita. Dokumenteissa sovellus tunnistetaan Digitraffic-User-otsikolla, MQTT:tä voi kuunnella anonyymisti (tai tunnuksella digitraffic / digitrafficPassword), ja käyttäjähallinta ja API-avaimet on vain kehityslistan piilotettu kohde.
Sources: pages/ohjeita.md:37-52; pages/afir.md:192-197; _developments/yleinen-digitraffic-user-management-en.md:1-14

## mn-23
Answer: NOT DOCUMENTED. Bearer tokens are not mentioned; the documents identify applications with the Digitraffic-User header, say that using an Authorization header makes weathercam requests fail with code 400, and list user management and API keys only as a hidden development item.
Sources: pages/ohjeita-en.md:44-58; pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14