## mn-01
Answer: 5 requests per minute per IP address. The limit applies to requests sent without the Digitraffic-User header, and you can make more requests when the header is set. If you go over the limit, the service returns error code 429.
Sources: pages/ohjeita-en.md:137-157

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:137-155

## mn-03
Answer: Error code 406. Compression is mandatory on all interfaces except weather camera images. Enable it with the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha rajapinta merkitään vanhentuneeksi, ja kuuden kuukauden jälkeen se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75

## mn-05
Answer: On 31 August 2017 (31.8.2017). The old interfaces had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:1-16

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29.12.2017. These endpoints stopped providing current travel time data:
- Stopped updating: `/api/v1/data/fluency-current`, `/api/v1/data/fluency-current/{id}`, `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`.
- History ended on 29.12: `/api/v1/data/fluency-history/{id}`.
- `/api/v1/data/free-flow-speeds`: its PKS free-flow speeds had not been updated since 2010 and will not be updated, but its LAM station data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The update ran on 3.10.2017 from 10:24 to 11:02.
- Road (TIE): DPO-188, LAM station data was also made available in DATEX II format.
- Marine (MERI): DPO-196, BETA interfaces got their own controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä. Paketteja on kolme: gtfs-all.zip (kaikki junat), gtfs-passenger.zip (matkustajajunat) ja gtfs-passenger-stops.zip (matkustajajunat ja vain ne pysähdykset, joissa juna oikeasti pysähtyy).
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: Sijaintisyöte gtfs-rt-locations päivitetään 10 sekunnin välein. Muutostiedot gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:601-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors. For comparison, Sm1, Sm2 and Sm4 units take four subsectors, and IC, P and S carriages take one each.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkerin alkuperäiset tyyppiarvot 80–89 muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, as shown in the response's `limit` field, but it may change as the amount of data grows. Paging is cursor-based: add `?cursor=<nextCursor>` to get the next page; when `nextCursor` is null or missing there are no more pages.

To get the whole dataset at once, use the snapshot generated every minute. Either append `/all` to the URL (e.g. `/api/charging-network/v1/locations/statuses/all`) or set `limit=ALL`. `?limit=ALL` returns an HTTP 302 redirect to the snapshot endpoint, so using the `/all` address directly is recommended. The same applies to the DATEX II endpoints.
Sources: pages/afir-en.md:48-108; pages/afir.md:45-107

## mn-14
Answer: Port Call v1 -rajapintoihin (/api/port-call/v1/) ei tule enää uutta dataa 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuvat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä tiepuolen DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:1-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettiin, että ne poistuvat 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Elokuun 2026 tiedotteessa mainitaan vielä vanha päivä 20.10.2026.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-25; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17; _posts/2026-08-18-road-datex2-3-7.md:27-33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-28-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:43-50

## mn-19
Answer: Do not put any personal information, such as a person's name or email address, in the header. To link several applications to yourself, use a nickname instead, e.g. `Junamies/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:55-58; pages/ohjeita.md:49-52

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän; minuuttikohtaiset rajat (esim. yleisraja 60/min) on annettu vain kyselyille ilman otsikkoa.
Sources: pages/ohjeita.md:137-155; pages/ohjeita-en.md:146-157

## mn-24
Answer: Deprecation notices are given through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:69-98

## mn-21
Answer: NOT DOCUMENTED. The documents give no price per API call; they say the data is free to use without a contract with Fintraffic and is licensed under CC 4.0 BY, which allows commercial use as long as the source is credited.
Sources: pages/kayttoehdot-en.md:1-14; pages/palvelun-esittely-en.md:46-52

## mn-22
Answer: NOT DOCUMENTED. Dokumentit eivät kuvaa OAuth-tunnusten hakua; käyttäjä tunnistetaan suositeltavalla Digitraffic-User-otsikolla, ja AFIR-sivun mukaan MQTT-viestejä voi kuunnella anonyymisti (tarvittaessa tunnuksella digitraffic / digitrafficPassword).
Sources: pages/ohjeita.md:37-52; pages/afir.md:192-197

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; they only say that using an Authorization header makes weathercam requests fail with code 400, and they recommend the Digitraffic-User header to identify the client.
Sources: pages/ohjeita-en.md:44-58, 338-342