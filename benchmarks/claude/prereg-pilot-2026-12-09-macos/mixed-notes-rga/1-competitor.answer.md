## mn-01
Answer: Without the Digitraffic-User header, the MQTT limit is 5 requests per minute per IP address. Over the limit, the service returns 429. You can make more requests if you send the header.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: Ilman Digitraffic-User-otsikkoa kelikamerakuviin saa tehdä 60 kyselyä minuutissa IP-osoitetta kohden. Rajan ylittyessä palvelu palauttaa virhekoodin 429. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:150-171 (Pyyntöjen rajoittaminen); pages/ohjeita-en.md:146-154

## mn-03
Answer: You get HTTP error code `406`. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kun uusi versio julkaistaan, vanha versio merkitään vanhentuneeksi ja se on saatavilla vielä kuusi kuukautta. Sen jälkeen se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md (Rajapintojen versiointi ja elinkaari, n. rivit 60-75); pages/ohjeita-en.md:71-80

## mn-05
Answer: Their life cycle ended on 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years, and since 2014 the data was also available as open data.
Sources: _posts/2017-08-31-old-api-eol.md:14-16

## mn-06
Answer: The capital region (PKS) system shut down on 29 December 2017. These endpoints stopped updating: `/api/v1/data/fluency-current`, `/api/v1/data/fluency-current/{id}`, `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`. The history in `/api/v1/data/fluency-history/{id}` ends on 29.12. `/api/v1/data/free-flow-speeds` also contains PKS free-flow speeds, which had not updated since 2010 and would not update; the LAM point data in that endpoint keeps updating. An extra production deployment was made on 28.12.2017, 12:00–13:00.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The production applications were updated on 3.10.2017, 10:24–11:02, with two changes:
- Road: DPO-188, LAM station data also in DATEX II format.
- Marine: DPO-196, a separate Controller for the BETA APIs.
Sources: _posts/2017-10-03-release.md:1-24

## mn-08
Answer: GTFS-paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:27-31; pages/pysahdyssektorit.md:31

## mn-11
Answer: Tankkerit (alkuperäiset arvot 80–89) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-41; pages/ais-kuvaus-en.md:37

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size (`limit`) is currently fixed at 500, but it may change in the future. To get the whole dataset at once, either:
- append `/all` to the URL, e.g. `/api/charging-network/v1/locations/statuses/all`, or
- set `limit=ALL`. This returns an HTTP 302 redirect to the `/all` snapshot endpoint, so calling the snapshot endpoint directly is recommended.

The snapshot is generated every minute, and the same applies to the DATEX II endpoints (e.g. `.../datex2-3.6/all`). For normal paging, follow `nextCursor` until it is null or missing.
Sources: pages/afir-en.md:75-110

## mn-14
Answer: Port Call v1 -rajapinnoista (/api/port-call/v1/) ei tule enää uutta dataa 1.1.2027 alkaen. Rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen. Vuoden 2026 aikana v2:ssa on vain pilottiorganisaatioiden dataa, ja varsinainen tuotantokäyttö alkaa 1.1.2027.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- **13.4.2027:** muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat.
- **13.4.2027:** DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa enää 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: DATEX II 2.2.3 -rajapinnat poistuvat 13.4.2027. Aiemmin ilmoitettu poistumispäivä oli 20.10.2026, mutta poisto siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Korvaavat rajapinnat ovat DATEX II 3.5- ja 3.7-muodossa, esim. `/api/traffic-message/v2/roadworks/datex2-3.7.xml`.
Sources: _posts/2026-10-27-road-deprecated-apis.md:23-24, 75-79

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: Anturi KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (anturi-id 5122) antaa keskinopeuden viimeiseltä viideltä minuutilta yksikössä km/h. Suunnan 2 vastine on KESKINOPEUS_5MIN_LIUKUVA_SUUNTA2 (5125).
Sources: pages/lam.md:50; pages/lam-en.md:49

## mn-19
Answer: Do not send any personally identifiable information, such as a person's name or email address. If you want several apps linked to you, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Ohjeissa annetaan rajat vain kyselyille ilman Digitraffic-User-otsikkoa (esim. yleisrajoitus 60/min, MQTT 5/min) ja todetaan, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän, mutta tarkkaa lukua ei kerrota.
Sources: pages/ohjeita.md:150-171; pages/ohjeita-en.md:137-156; _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer: Users are told in three ways:
- Deprecation notices are published through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the page Support → API changes.

New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98

## mn-21
Answer: NOT DOCUMENTED. The documents give no price per API call; the terms of service say the open data is licensed under CC BY 4.0, which allows commercial use as long as you credit the source.
Sources: pages/kayttoehdot-en.md:12-14; pages/ilmoita-oma-sovellus-en.md:28

## mn-22
Answer: NOT DOCUMENTED. Dokumentaatiossa ei kuvata OAuth-tunnusten hakemista; rajapintojen käyttäjät tunnistetaan Digitraffic-User-otsikolla, ja Authorization-otsikkoa ei tueta kelikamerakuvien haussa.
Sources: pages/ohjeita.md:36-50, 386-390; pages/ohjeita-en.md:338-342

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; users identify themselves with the Digitraffic-User header, and an Authorization header makes weathercam requests fail with code 400.
Sources: pages/ohjeita-en.md:44-52, 338-342