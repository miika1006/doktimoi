## mn-01
Answer: 5 requests per minute, limited per IP address. This limit applies only to requests sent without the Digitraffic-User header. With the header, you can make considerably more requests. Requests over the limit get error code 429.
Sources: pages/ohjeita.md:136-155

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee vain kyselyitä, joissa Digitraffic-User-otsikkoa ei ole mukana. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: You get error code `406`. Compression is mandatory on all interfaces except weather camera images. To allow it, send the `Accept-Encoding: gzip` header; most libraries add it automatically.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi ja se on saatavilla vielä kuusi kuukautta, minkä jälkeen se poistetaan palvelusta. Tänä aikana vanhan rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-77

## mn-05
Answer: They reached end of life on 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years, and the data had been open data since 2014. The new REST APIs replaced them.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The capital region (PKS) travel time system stopped on 29 December 2017. These endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}`: its history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: its PKS free-flow speeds have not updated since 2010 and will not update. The LAM point data in this endpoint keeps updating.

An extra production installation was done on 28.12.2017 at 12:00–13:00.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production applications were updated on 3.10.2017 at 10:24–11:02.
- **Road (TIE):** DPO-188 – LAM station data also in Datex II format.
- **Marine (MERI):** DPO-196 – a separate Controller for the BETA APIs.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5.00. Se sisältää kaikki tulevaisuuden junat ja viimeisen seitsemän päivän menneet junat. Paketteja on kolme:
- `gtfs-all.zip`: kaikki junat.
- `gtfs-passenger.zip`: vain matkustajajunat.
- `gtfs-passenger-stops.zip`: matkustajajunat ja vain ne pysähdykset, joissa juna oikeasti pysähtyy.
Sources: pages/rautatieliikenne.md:578-596

## mn-09
Answer: `gtfs-rt-locations` (junien sijainnit) päivitetään 10 sekunnin välein. `gtfs-rt-updates` (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein. Reaaliaikasyötettä vastaava GTFS-paketti on `gtfs-passenger-stops.zip`.
Sources: pages/rautatieliikenne.md:601-604

## mn-10
Answer: One Sm5 unit takes up six subsectors. For comparison, Sm1, Sm2 and Sm4 units take four, and IC, P and S carriages take one each.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Alkuperäiset arvot 80–89 (tankkeri) muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size (`limit`) is currently fixed at 500, but it may change as the amount of data grows. Pagination is cursor-based: pass `?cursor=<nextCursor>`, and when `nextCursor` is null or missing there are no more pages.

To get the whole dataset at once, use the snapshot file, which is generated every minute. Either set `limit=ALL` or append `/all` to the URL (e.g. `/api/charging-network/v1/locations/statuses/all`). `?limit=ALL` returns an HTTP 302 redirect to the snapshot endpoint, so calling the snapshot endpoint directly is recommended. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:46-100; pages/afir.md:104

## mn-14
Answer: Rajapintoihin `/api/port-call/v1/` ei tule enää uutta dataa 1.1.2027 alkaen, mutta historiatieto on vielä saatavilla. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen. Vuoden 2026 aikana v2:een tulee vain pilottiorganisaatioiden dataa, ja varsinainen tuotantokäyttö alkaa 1.1.2027.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- **13.4.2027:** säätietojen v1-rajapinnat (muut kuin ennusteiden, jotka poistuivat jo 3.11.2026).
- **13.4.2027:** kaikki liikennetiedotteiden v1-rajapinnat.
- **13.4.2027:** DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:1-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin poistopäiväksi ilmoitettiin 20.10.2026, mutta 27.10.2026 tiedotteen mukaan poisto siirtyy samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17; _posts/2026-08-18-road-datex2-3-7.md:25-33; _posts/2026-10-27-road-deprecated-apis.md:18-27

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Laskennallinen anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (yksikkö km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:41-50

## mn-19
Answer: Do not put any personal information, such as a person's name or email address, in the header. If you want several applications linked to you, use a nickname, e.g. `Digitraffic-User: Junamies/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:54-57; pages/ohjeita.md:47-52

## mn-20
Answer: NOT DOCUMENTED. Dokumentit sanovat vain, että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän" kuin ilman sitä (ilman otsikkoa esim. yleisraja on 60/min ja MQTT 5/min IP-osoitetta kohden), mutta tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:39-45; pages/ohjeita.md:136-155; _posts/2024-12-03-api-throttles-turned-on.md:1-20

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the page "Support → API changes". New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:69-98; pages/ohjeita.md:62-95

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they only say the open data is licensed under Creative Commons 4.0 BY, which allows use even commercially as long as you credit the source.
Sources: pages/kayttoehdot-en.md:1-14; pages/rautatieliikenne.md:2796-2805

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei mainita OAuthia; ne kertovat vain, että MQTT-viestejä voi kuunnella anonyymisti (tarvittaessa tunnuksella digitraffic / digitrafficPassword), että sovellus tunnistetaan Digitraffic-User-otsikolla ja että Authorization-otsikko saa kelikamerapyynnöt epäonnistumaan koodilla 400.
Sources: pages/afir.md:192-197; pages/ohjeita.md:39-52; pages/ohjeita-en.md:338-342

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; they only say requests are identified with the Digitraffic-User header, MQTT can be used anonymously, and sending an Authorization header makes weathercam requests fail with code 400.
Sources: pages/ohjeita-en.md:338-342; pages/ohjeita.md:39-52; pages/afir.md:192-197