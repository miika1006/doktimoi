## mn-01
Answer: 5 requests per minute, counted per IP address. The table lists limits for requests sent without the Digitraffic-User header, and you can make more requests if you send it. Going over the limit returns error code 429.
Sources: pages/ohjeita-en.md:139-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Taulukon rajat koskevat kyselyitä, joissa Digitraffic-User-otsikkoa ei ole mukana. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita-en.md:139-156; pages/ohjeita.md:145-147

## mn-03
Answer: Error code 406. Compression is mandatory on all interfaces except weather camera images. Send the `Accept-Encoding: gzip` header to allow it.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Vanha rajapintaversio on vielä saatavilla kuusi kuukautta, minkä jälkeen se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:67-75

## mn-05
Answer: On 31 August 2017. The old SOAP interfaces had provided road traffic data for almost 10 years. They were replaced by the REST APIs.
Sources: _posts/2017-08-31-old-api-eol.md:12-22

## mn-06
Answer: The system was shut down on 29 December 2017.
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- The history in `/api/v1/data/fluency-history/{id}` ended on 29 December.
- `/api/v1/data/free-flow-speeds` contains the capital region (PKS) free-flow speeds, which had not been updated since 2010 and would not be updated in future. The LAM points in this endpoint kept updating.

Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: Production applications were updated on 3 October 2017 between 10:24 and 11:02:
- Road (TIE): DPO-188, LAM station data was also made available in Datex II format.
- Marine (MERI): DPO-196, BETA APIs got their own controller.

Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä. Paketit ovat gtfs-all.zip, gtfs-passenger.zip ja gtfs-passenger-stops.zip.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-603

## mn-10
Answer: One Sm5 unit takes up six subsectors. For comparison, Sm1, Sm2 and Sm4 take four, and IC, P and S carriages take one.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkerin alkuperäiset arvot 80–89 muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500 and may change as the amount of data grows. Paging is cursor-based: pass `?cursor=<nextCursor>` until `nextCursor` is null or missing. To get the whole dataset at once, set `limit=ALL` or add `/all` to the URL, which returns a snapshot file generated every minute. The same works for the Datex II endpoints. A `?limit=ALL` request returns an HTTP 302 redirect to the snapshot endpoint (e.g. `/api/charging-network/v1/locations/statuses/all`). The documents recommend calling the snapshot endpoint directly.
Sources: pages/afir-en.md:46-100

## mn-14
Answer: Port Call v1 -rajapintoihin (`/api/port-call/v1/`) ei tule enää uutta dataa 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on edelleen saatavilla. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen. Vuoden 2026 aikana v2:een tulee vain pilottiorganisaatioiden dataa, ja varsinainen tuotantokäyttö alkaa 1.1.2027.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: säätietojen loput v1-rajapinnat (ennusteiden v1-rajapinnat poistuvat jo 3.11.2026).
- 13.4.2027: kaikki liikennetiedotteiden v1-rajapinnat.
- 13.4.2027: DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat. Niihin ei tule uutta dataa 1.1.2027 alkaen.

Sources: _posts/2026-10-27-road-deprecated-apis.md:1-26; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin poistumispäiväksi ilmoitettiin 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17

## mn-17
Answer: Ei ole. SSE-datan jakelu on päättynyt, ja rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026. Se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Don't put any personal or personally identifiable information in the header, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, e.g. `Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:35-60

## mn-20
Answer: NOT DOCUMENTED. Dokumenteissa on rajat vain kyselyille ilman Digitraffic-User-otsikkoa (esim. yleinen raja 60/min, MQTT 5/min). Otsikon kanssa kerrotaan vain, että kyselyitä voi tehdä huomattavasti enemmän ja palvelua voi käyttää kuten ennen, ilman numeerista rajaa.
Sources: pages/ohjeita.md:39-45; pages/ohjeita.md:145-147; pages/ohjeita-en.md:139-156; _posts/2024-12-03-api-throttles-turned-on-en.md:1-21

## mn-24
Answer: Deprecation notices are given through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` (e.g. `true`) and `Sunset` (the date). Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:76-98

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price: using the data is free and needs no contract with Fintraffic, and the CC 4.0 BY license allows commercial use as long as you credit the source.
Sources: pages/palvelun-esittely-en.md:46-52; pages/kayttoehdot-en.md:12-14; pages/palvelun-esittely.md:45-51

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnuksia. Ne kertovat, että tietojen käyttö on maksutonta ilman sopimusta ja että MQTT-viestejä voi kuunnella anonyymisti (tarvittaessa tunnuksella digitraffic / digitrafficPassword). Lisäksi Authorization-otsikkoa ei tueta kelikamerakuvien haussa, vaan se johtaa koodiin 400.
Sources: pages/ohjeita.md:386-390; pages/afir.md:194-197; pages/palvelun-esittely.md:45-51

## mn-23
Answer: NOT DOCUMENTED. The documents don't describe bearer tokens or any API authentication. They say using the Authorization header makes weathercam requests fail with code 400, and that applications should identify themselves with the Digitraffic-User header instead.
Sources: pages/ohjeita-en.md:338-342; pages/ohjeita-en.md:22-60