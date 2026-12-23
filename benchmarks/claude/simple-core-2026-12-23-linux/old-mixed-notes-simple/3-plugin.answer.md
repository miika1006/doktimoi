## mn-01
Answer: 5 requests per minute, counted per IP address. This limit applies to requests sent without the Digitraffic-User header. Going over it returns error code 429. You can make more requests if you set the header.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-156

## mn-03
Answer: 406. Compression is mandatory on all interfaces except weather camera images. To allow it, send the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Vielä kuusi kuukautta, minkä jälkeen se poistetaan palvelusta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi. Tänä aikana vanhentuneen version tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:67-77; pages/ohjeita-en.md:71-80

## mn-05
Answer: On 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years. The new REST interfaces replaced them.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The capital region (PKS) travel time system stopped operating on 29.12.2017. These endpoints stopped updating:
- `/api/v1/data/fluency-current`
- `/api/v1/data/fluency-current/{id}`
- `/api/v1/data/fluency-history-previous-day`
- `/api/v1/data/fluency-history-previous-day/{id}`

The history in `/api/v1/data/fluency-history/{id}` ended on 29.12.

`/api/v1/data/free-flow-speeds` holds PKS free-flow speeds, which had not been updated since 2010 and would not be updated after this either. The TMS (LAM) point data in that endpoint would still keep updating.

An extra production installation was scheduled for 28.12.2017, 12:00–13:00.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production applications were updated on 3.10.2017 from 10:24 to 11:02. There were two changes:
- Road (TIE): DPO-188 – TMS (LAM) station data also became available in Datex II format.
- Marine (MERI): DPO-196 – BETA interfaces got their own Controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat sekä menneet junat viimeiseltä seitsemältä päivältä. Paketteja on kolme:
- gtfs-all.zip: kaikki junat
- gtfs-passenger.zip: matkustajajunat
- gtfs-passenger-stops.zip: matkustajajunat ja vain ne pysähdykset, joissa juna oikeasti pysähtyy
Sources: pages/rautatieliikenne.md:590-599

## mn-09
Answer: Sijaintisyöte gtfs-rt-locations päivitetään 10 sekunnin välein. Muutostiedot gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:596-604

## mn-10
Answer: One Sm5 unit takes up six subsectors. For comparison, Sm1, Sm2 and Sm4 units take four, and one IC, P or S carriage takes one.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Arvoon 80. Tankkerien alkuperäiset arvot 80–89 muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500. This may change as the amount of data grows. Pagination works with a cursor: add `?cursor=<nextCursor>` to get the next page, and when `nextCursor` is null or missing there are no more pages.

To get the whole dataset at once, use the snapshot file, which is generated every minute. Either append `/all` to the URL (for example `/api/charging-network/v1/locations/statuses/all`) or set `limit=ALL`. With `?limit=ALL` the service returns an HTTP 302 redirect to the snapshot endpoint, so calling the endpoint directly is recommended. The same works for the Datex II endpoints.
Sources: pages/afir-en.md:46-110

## mn-14
Answer: Uutta dataa ei tule enää 1.1.2027 alkaen, ja rajapinnat `/api/port-call/v1/` poistuvat käytöstä 1.7.2027. Historiatieto on edelleen saatavilla. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuvat jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat.
- 13.4.2027: DATEX II 2.2.3 -rajapinnat (aiemmin ilmoitettu 20.10.2026).
- 1.7.2027: Port Call v1 -rajapinnat `/api/port-call/v1/`. Niihin ei tule uutta dataa 1.1.2027 alkaen.

Korvaavat v2-rajapinnat ovat jo käytössä.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027, samana päivänä kuin liikennetiedotteiden v1-rajapinnat. Alun perin poistumispäiväksi ilmoitettiin 20.10.2026, mutta 27.10.2026 julkaistu tiedote siirsi poiston myöhemmäksi.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-datan jakelu on päättynyt Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-18

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (yksikkö km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:50

## mn-19
Answer: Do not put any personal information in it, such as a person's name or email address. The header should identify the user party and/or the application, for example `Fintraffic/Liikennetilanne`.
Sources: pages/ohjeita-en.md:44-58

## mn-20
Answer: NOT DOCUMENTED. Ohjeissa sanotaan vain, että kyselyitä voi tehdä huomattavasti enemmän, kun otsikko on mukana; taulukon rajat (esim. yleisraja 60/min, MQTT 5/min) koskevat kyselyitä ilman otsikkoa.
Sources: pages/ohjeita.md:37-45, 136-156; pages/ohjeita-en.md:137-156

## mn-24
Answer: In three ways:
- Deprecation notices are published through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset` (for example `Deprecation: true`, `Sunset: Tue,1 Nov 2022 00:00:00 GMT`).
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.

New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98; pages/ohjeita.md:82-95; pages/tukikanavat.md:18-21

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they say the data is free to use without a contract and is licensed under CC 4.0 BY, which allows commercial use as long as you credit the source.
Sources: pages/kayttoehdot-en.md:1-14; pages/palvelun-esittely-en.md:46-52

## mn-22
Answer: NOT DOCUMENTED. Ohjeissa ei kuvata OAuth-tunnuksia; data on ilmaista ilman sopimusta, ja Authorization-otsikko jopa saa kelikamerapyynnöt epäonnistumaan (koodi 400).
Sources: pages/ohjeita-en.md:338-342; pages/palvelun-esittely-en.md:46-52

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer token; using an Authorization header makes weathercam requests fail with code 400, and MQTT can be used anonymously (or with the public username `digitraffic` and password `digitrafficPassword`).
Sources: pages/ohjeita-en.md:338-342; pages/afir-en.md:190-195