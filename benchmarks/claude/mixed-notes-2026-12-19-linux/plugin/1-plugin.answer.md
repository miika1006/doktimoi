## mn-01
Answer: 5 requests per minute, limited per IP address. This limit applies only to requests sent without the Digitraffic-User header. With the header you can make more requests. Over the limit, the service returns error 429.
Sources: pages/ohjeita-en.md:138-157; pages/ohjeita.md:136-157

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa Digitraffic-User-otsikkoa ei ole. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-157

## mn-03
Answer: Error code `406`. Compression (`Accept-Encoding: gzip`) is required on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-126; pages/ohjeita.md:118-125

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi ja poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-77

## mn-05
Answer: 31 August 2017 (31.8.2017). The old SOAP interfaces had provided road traffic data for almost 10 years, and the data had also been open data since 2014.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29.12.2017. These endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}`: the history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: its PKS free-flow speeds had not been updated since 2010 and will not be updated. The LAM station data in this endpoint continues to update.
An extra production deployment was made on 28.12.2017, 12:00–13:00.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production applications were updated on 3.10.2017 from 10:24 to 11:02. Changes:
- Road: DPO-188, LAM station data is also available in Datex II format.
- Marine: DPO-196, BETA interfaces got their own Controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja viimeisen seitsemän päivän menneet junat.
- gtfs-all.zip sisältää kaikki junat.
- gtfs-passenger.zip sisältää vain matkustajajunat.
- gtfs-passenger-stops.zip sisältää matkustajajunat ja vain ne pysähdykset, joissa juna oikeasti pysähtyy.
Sources: pages/rautatieliikenne.md:578-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein. Molemmat ovat protobuf-muodossa, ja niitä vastaava GTFS-paketti on gtfs-passenger-stops.zip.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: Six subsectors per Sm5 unit. For comparison, Sm1, Sm2 and Sm4 units take four, and IC, P and S carriages take one.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Alkuperäiset arvot 80–89 (tankkeri) muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500 (the `limit` field) but may change as the amount of data grows. Paging is cursor-based: add `?cursor=<nextCursor>` to get the next page. When `nextCursor` is null or missing, there are no more pages.

To get the whole dataset at once, use the snapshot file, which is generated every minute. Either set `limit=ALL` or append `/all` to the URL; the same works for the Datex II endpoints. A request with `?limit=ALL` returns an HTTP 302 redirect to the snapshot endpoint (for example `/api/charging-network/v1/locations/statuses/all`). The documents recommend calling the snapshot endpoint directly.
Sources: pages/afir-en.md:46-100

## mn-14
Answer: Port Call v1 -rajapintoihin (/api/port-call/v1/) ei tule uutta dataa 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen, ja niiden varsinainen tuotantokäyttö alkaa 1.1.2027.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- **13.4.2027:** muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuvat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat ja DATEX II 2.2.3 -rajapinnat.
- **Port Call v1 (/api/port-call/v1/):** uutta dataa ei tule 1.1.2027 alkaen, ja rajapinnat poistuvat 1.7.2027.
Korvaavat v2-rajapinnat ovat jo käytössä.
Sources: _posts/2026-10-27-road-deprecated-apis.md:1-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin poistumispäiväksi ilmoitettiin 20.10.2026, mutta poisto siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17; _posts/2026-08-18-road-datex2-3-7.md:27-33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä rajapinta enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:41-51

## mn-19
Answer: Do not put any personal information (PII) in it, such as a person's name or email address. If you want several apps to be linked to you, use a nickname, for example `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:22-55

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain otsikottomien kyselyjen rajat (esim. yleisraja 60/min) ja toteavat, että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", ilman tarkkaa lukua.
Sources: pages/ohjeita.md:37-42, 136-157

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the site and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:67-98; pages/ohjeita.md:62-95

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they say using the data is free of charge and needs no agreement with Fintraffic, but users must follow the open data terms of use (CC 4.0 BY attribution).
Sources: pages/palvelun-esittely.md:45-51; pages/kayttoehdot.md:53-59

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei mainita OAuth-tunnusta; ne ohjeistavat käyttämään Digitraffic-User-otsikkoa, ja MQTT-viestejä voi kuunnella anonyymisti (tarvittaessa tunnus digitraffic / salasana digitrafficPassword).
Sources: pages/ohjeita.md:22-60; pages/afir.md:192-197

## mn-23
Answer: NOT DOCUMENTED. The documents do not mention bearer tokens; using the APIs is free with no agreement needed, clients are asked to send the Digitraffic-User header, and MQTT can be used anonymously.
Sources: pages/ohjeita-en.md:22-55; pages/palvelun-esittely.md:45-51; pages/afir.md:192-197