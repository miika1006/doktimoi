## mn-01
Answer: 5 requests per minute, counted per IP address. This limit applies to requests without the Digitraffic-User header. The general limit is 60 per minute, and you can make more requests if you set the header.
Sources: pages/ohjeita-en.md:137-158

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyjä, joissa ei ole Digitraffic-User-otsikkoa. Otsikon kanssa kyselyjä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: HTTP error code 406. Compression is mandatory on all interfaces except weather camera images. You enable it with the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Vanha versio merkitään vanhentuneeksi ja on saatavilla vielä kuusi kuukautta, minkä jälkeen se poistetaan palvelusta. Tänä aikana sen tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-76; pages/ohjeita-en.md:69-80

## mn-05
Answer: They reached end of life on 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:1-16

## mn-06
Answer: The system shut down on 29.12.2017. These endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}` history ends on 29.12.
- `/api/v1/data/free-flow-speeds` contains capital region free-flow speeds that have not been updated since 2010 and will not be updated. The LAM station data in this endpoint keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The update ran on 3.10.2017 from 10:24 to 11:02 and made two changes:
- ROAD: DPO-188, LAM station data also in Datex II format.
- MARINE: DPO-196, a separate Controller for BETA interfaces.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:595-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein. Englanninkielinen sivu sanoo yleisesti, että reaaliaikasyöte päivittyy 10 sekunnin välein.
Sources: pages/rautatieliikenne.md:598-604; pages/rautatieliikenne-en.md:172-180

## mn-10
Answer: One Sm5 unit takes up six subsectors.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Tankkerityypit, eli alkuperäiset arvot 80–89, muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, shown in the response's `limit` field, but it may change as the data grows. Paging is cursor-based: you pass `?cursor=<nextCursor>`, and there are no more pages when `nextCursor` is null or missing.

To get the whole dataset at once, use the snapshot (kooste), which is built every minute:
- Use the `/all` endpoint, for example `/api/charging-network/v1/locations/statuses/all`. This is the recommended way.
- Alternatively, use `?limit=ALL`. It returns an HTTP 302 redirect to the snapshot endpoint.
- The same applies to the Datex II endpoints.
Sources: pages/afir.md:46-106; pages/afir-en.md:75-110

## mn-14
Answer: Port Call v1 -rajapintoihin ei tule uutta dataa 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa, ja korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- **13.4.2027:** muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat.
- **13.4.2027:** DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat `/api/port-call/v1/`. Niihin ei tule uutta dataa 1.1.2027 alkaen.

Korvaavat v2-rajapinnat ovat käytössä. Useimmissa riittää vaihtaa polun `v1` muotoon `v2`.
Sources: _posts/2026-10-27-road-deprecated-apis.md:14-30; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin poistoksi ilmoitettiin 20.10.2026, mutta poisto siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17; _posts/2026-08-18-road-datex2-3-7.md:27-33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi 5122 KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:41-50

## mn-19
Answer: Do not put any personal information (PII) in it, such as a person's name or email address. If you want several apps linked to you, use a nickname, for example `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Ohjeiden mukaan taulukon rajat koskevat vain kyselyjä ilman Digitraffic-User-otsikkoa, ja otsikon kanssa kyselyjä voi tehdä "huomattavasti enemmän", mutta tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:136-155; pages/ohjeita-en.md:137-158

## mn-24
Answer: There are three channels:
- Deprecation notices are given through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are also listed on the Support → API changes page.

New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:69-98; pages/ohjeita.md:62-95; pages/tukikanavat-en.md:18-21

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price: using the data is free, needs no contract, and the data is licensed under CC 4.0 BY, which allows commercial use as long as you credit the source.
Sources: pages/palvelun-esittely-en.md:46-52; pages/kayttoehdot-en.md:1-14

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnusta. Ohjeet neuvovat tunnistautumaan Digitraffic-User-otsikolla, MQTT:tä voi kuunnella anonyymisti (tarvittaessa tunnus digitraffic / digitrafficPassword), eikä datan käyttö vaadi sopimusta.
Sources: pages/ohjeita.md:37-60; pages/afir.md:192-197; pages/palvelun-esittely-en.md:46-52

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; they only say that sending an Authorization header makes weather camera requests fail with code 400, and that apps identify themselves with the Digitraffic-User header.
Sources: pages/ohjeita-en.md:338-342; pages/ohjeita-en.md:44-52