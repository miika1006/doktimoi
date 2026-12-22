## mn-01
Answer: 5 requests per minute, counted per IP address. The limits in that table apply to requests sent without the Digitraffic-User header. With the header set you can make more requests. Going over the limit returns error 429.
Sources: pages/ohjeita-en.md:137-157

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Rajoitus koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:138-155

## mn-03
Answer: Error code `406`. Compression (`Accept-Encoding: gzip`) is required on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi ja poistetaan palvelusta kuuden kuukauden kuluttua. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75; pages/ohjeita-en.md:69-80

## mn-05
Answer: On 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years, and as open data since 2014.
Sources: _posts/2017-08-31-old-api-eol.md:1-16

## mn-06
Answer: The capital region (PKS) travel time system stopped on 29.12.2017. Affected endpoints:
- These stopped updating: `/api/v1/data/fluency-current`, `/api/v1/data/fluency-current/{id}`, `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`.
- `/api/v1/data/fluency-history/{id}`: its history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: the PKS free-flow speeds had not updated since 2010 and will not update. The LAM point data in this endpoint keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-30

## mn-07
Answer: The update ran from 10:24 to 11:02. Road: DPO-188 made LAM station data available in DATEX II format as well. Marine: DPO-196 gave the BETA interfaces their own controller.
Sources: _posts/2017-10-03-release.md:1-26

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5.00. Se sisältää kaikki tulevat junat sekä menneet junat viimeisen seitsemän päivän ajalta.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivittyy 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumat ja perumiset) päivittyy minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: Six subsectors per Sm5 unit.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Alkuperäiset arvot 80–89 (tankkeri) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, but it may change as the amount of data grows. Paging is cursor-based: add `?cursor=<nextCursor>` to get the next page.

To get the whole dataset at once, use the snapshot file, which is generated every minute. Either append `/all` to the URL (e.g. `/api/charging-network/v1/locations/statuses/all`) or set `limit=ALL`. A `?limit=ALL` request returns an HTTP 302 redirect to the `/all` snapshot endpoint, so calling the snapshot endpoint directly is recommended. The same works for the DATEX II endpoints.
Sources: pages/afir-en.md:46-110

## mn-14
Answer: 1.1.2027 alkaen `/api/port-call/v1/` -rajapintoihin ei tule enää uutta dataa, mutta historiatieto on yhä saatavilla. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: 
- 13.4.2027: tieliikenteen säätietojen v1-rajapinnat (paitsi ennusteiden v1-rajapinnat, jotka poistuvat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- Port Call v1 (`/api/port-call/v1/`): uutta dataa ei tule 1.1.2027 jälkeen, ja rajapinnat poistuvat 1.7.2027.
Sources: _posts/2026-10-27-road-deprecated-apis.md:16-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin poistumispäiväksi ilmoitettiin 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-18

## mn-18
Answer: Anturi KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (tunniste 5122, yksikkö km/h).
Sources: pages/lam.md:50; pages/lam-en.md:49

## mn-19
Answer: No personal data such as your name or email address. If you want several apps linked to you, use a nickname, e.g. `Digitraffic-User: Junamies/FoobarApp 1.0`. The header should identify the user organisation and/or the application.
Sources: pages/ohjeita.md:39-52

## mn-20
Answer: NOT DOCUMENTED. Dokumenteissa ei anneta lukuarvoa otsikon kanssa. Niissä sanotaan vain, että otsikon kanssa kyselyjä voi tehdä huomattavasti enemmän kuin taulukon rajat ilman otsikkoa (yleisraja 60/min, MQTT 5/min), ja että otsikon lisäämällä käyttöä voi jatkaa entiseen tapaan.
Sources: pages/ohjeita.md:39-45, 138-155; _posts/2024-12-03-api-throttles-turned-on.md:15-20

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset` (e.g. `Deprecation: true`, `Sunset: Tue,1 Nov 2022 00:00:00 GMT`). Deprecated APIs and their sunset dates are listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:69-98

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price for commercial use. "Price" appears only as one of the fields to fill in when submitting your own application.
Sources: pages/ilmoita-oma-sovellus-en.md:18-30; pages/ohjeita-en.md:69-98

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnuksen hakemista. Niissä käyttäjä tunnistetaan Digitraffic-User-otsikolla, ja MQTT-viestejä voi kuunnella anonyymisti; jos ohjelmisto vaatii tunnuksen, voi käyttää tunnusta digitraffic ja salasanaa digitrafficPassword.
Sources: pages/ohjeita.md:39-52; pages/afir.md:192-197; pages/ohjeita-en.md:338-342

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer token authentication. They only say that sending an Authorization header with weathercam requests makes them fail with code 400; users are identified with the Digitraffic-User header instead.
Sources: pages/ohjeita-en.md:338-342; pages/ohjeita.md:39-52