## mn-01
Answer: Without the Digitraffic-User header, MQTT allows 5 requests per minute, limited per IP address. If you go over the limit, the service returns error code 429.
Sources: pages/ohjeita-en.md:137-153

## mn-02
Answer: Kelikamerakuviin saa tehdä ilman Digitraffic-User-otsikkoa 60 kyselyä minuutissa, ja raja lasketaan IP-osoitteen mukaan. Kun raja ylittyy, palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:137-155

## mn-03
Answer: You get error code `406`. Compression is mandatory on all interfaces except weather camera images, and you enable it with the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Vanha rajapintaversio on saatavilla vielä kuusi kuukautta uuden version julkaisun jälkeen, ja sitten se poistetaan palvelusta. Uuden version julkaisu merkitsee vanhan vanhentuneeksi. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-77

## mn-05
Answer: They reached end of life on 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:1-16

## mn-06
Answer: The system was shut down on 29.12.2017. These endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}`: its history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: its capital region free-flow speeds have not been updated since 2010 and will not be. The LAM station data in this endpoint continues to update.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02.
- Road (TIE): DPO-188, LAM station data was also made available in Datex II format.
- Marine (MERI): DPO-196, BETA interfaces got their own Controller.
Separately, the rail page lists train data in GTFS format as a feature added on 03.10.2017.
Sources: _posts/2017-10-03-release.md:1-31; pages/rautatieliikenne.md:219-222

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: Sijaintisyöte gtfs-rt-locations päivitetään 10 sekunnin välein. Muutostiedot (gtfs-rt-updates: muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit takes up six subsectors.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Tankkeri-arvot 80–89 muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, shown in the response's `limit` field, but it may change as the amount of data grows. Paging is cursor-based: you pass `?cursor=<nextCursor>` for the next page. To get the whole dataset at once, use the aggregates, which are rebuilt every minute: add `/all` to the URL (for example `/api/charging-network/v1/locations/statuses/all`) or give the parameter `limit=ALL`. `?limit=ALL` returns an HTTP 302 redirect to the `/all` snapshot endpoint, so using the snapshot URL directly is recommended. The same applies to the Datex II APIs.
Sources: pages/afir-en.md:48-90; pages/afir.md:46-107

## mn-14
Answer: Port Call v1 -rajapintoihin (/api/port-call/v1/) ei tule enää uutta dataa 1.1.2027 alkaen, ja ne poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuvat jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat.
- 13.4.2027: DATEX II 2.2.3 -rajapinnat (alun perin ilmoitettu poistuvaksi 20.10.2026).
- 1.7.2027: Port Call v1 -rajapinnat. Niihin ei tule uutta dataa 1.1.2027 jälkeen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: Ne poistuvat 13.4.2027. Alun perin poistumispäiväksi ilmoitettiin 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17; _posts/2026-08-18-road-datex2-3-7.md:27-33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi on 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (yksikkö km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:41-50

## mn-19
Answer: Do not put any personal information (PII) in the header, such as a person's name or email address. If you want several apps linked to you, use a nickname, for example `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:31-48

## mn-20
Answer: NOT DOCUMENTED. Ohjeissa annetaan rajat vain kyselyille ilman otsikkoa (esim. yleisrajoitus 60/min) ja todetaan, että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", mutta tarkkaa lukua ei kerrota.
Sources: pages/ohjeita.md:37-45, 137-155; pages/ohjeita-en.md:137-153

## mn-24
Answer: Users are told in three ways:
- Deprecation notices are given via the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.

New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:67-98

## mn-21
Answer: NOT DOCUMENTED. The terms of service say the data is licensed under Creative Commons 4.0 BY, which allows use even commercially if the source is credited; no per-call price is given.
Sources: pages/kayttoehdot-en.md:1-40

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnuksia. Rajapinnoissa käytetään Digitraffic-User-otsikkoa, MQTT:tä voi kuunnella anonyymisti (tarvittaessa tunnuksella digitraffic / digitrafficPassword), ja käyttäjähallinta API-avaimineen on vain piilotettu kehityskohde.
Sources: pages/ohjeita.md:22-60; pages/afir.md:192-197; _developments/yleinen-digitraffic-user-management-en.md:1-14

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication: they recommend the Digitraffic-User header, and they warn that sending an Authorization header to weathercam requests makes them fail with code 400. User management and API keys appear only as a hidden development item.
Sources: pages/ohjeita-en.md:22-52, 338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14