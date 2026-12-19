## mn-01
Answer: 5 requests per minute, counted per IP address. This limit applies to requests sent without the Digitraffic-User header. If you go over it, the service returns error code 429.
Sources: pages/ohjeita-en.md:150-153; pages/ohjeita.md:136-155

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Kun raja ylittyy, palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: HTTP 406. Compression is mandatory on all interfaces except weather camera images. To allow it, send the header `Accept-Encoding: gzip`; most libraries add this automatically.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kun uusi versio julkaistaan, vanha versio katsotaan vanhentuneeksi (deprecated). Se on käytettävissä vielä kuusi kuukautta, minkä jälkeen se poistetaan palvelusta. Tänä aikana vanhan rajapinnan tietoturva- ja virhekorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita-en.md:69-81; pages/ohjeita.md:62-95

## mn-05
Answer: 31 August 2017 (31.8.2017). By then they had provided road traffic data for almost 10 years, and the data had also been available as open data since 2014.
Sources: _posts/2017-08-31-old-api-eol.md:12-22

## mn-06
Answer: The system shut down on 29.12.2017. These endpoints stopped updating: `/api/v1/data/fluency-current`, `/api/v1/data/fluency-current/{id}`, `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`. The history in `/api/v1/data/fluency-history/{id}` ends on 29.12. In `/api/v1/data/free-flow-speeds`, the capital region (PKS) free-flow speeds had not been updated since 2010 and will not be updated in future, but the LAM point data in that endpoint keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:12-32

## mn-07
Answer: The update ran from 10:24 to 11:02. Road (TIE): DPO-188, LAM station data also made available in Datex II format. Marine (MERI): DPO-196, BETA APIs got their own Controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5.00. Se sisältää kaikki tulevat junat sekä menneet junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Alkuperäiset arvot 80–89 (tankkeri) muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois AIS-aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size is currently fixed at 500 (the `limit` field), but it may change as the amount of data grows. Paging uses a cursor: pass `?cursor=<nextCursor>`, and when `nextCursor` is null or missing there are no more pages. To get the whole dataset at once, set `limit=ALL` or append `/all` to the URL; the same works for the Datex II endpoints. This returns a snapshot that is generated every minute. A `?limit=ALL` request gets an HTTP 302 redirect to the snapshot endpoint (e.g. `/api/charging-network/v1/locations/statuses/all`). Calling the snapshot endpoint directly is recommended.
Sources: pages/afir-en.md:46-100; pages/afir.md:104-106

## mn-14
Answer: Uutta dataa ei tule enää 1.1.2027 alkaen, mutta historiatieto on vielä saatavilla. Rajapinnat (/api/port-call/v1/) poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat seuraavat:
- 13.4.2027: ennusteita lukuun ottamatta muut säätietojen v1-rajapinnat, kaikki liikennetiedotteiden v1-rajapinnat sekä tiepuolen DATEX II 2.2.3 -rajapinnat.
- Port Call v1 (/api/port-call/v1/): uutta dataa ei tule 1.1.2027 alkaen, ja rajapinnat poistuvat 1.7.2027.

Ennusteiden v1-rajapinnat poistuvat jo 3.11.2026.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin poistumispäiväksi ilmoitettiin 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:23-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17

## mn-17
Answer: Ei ole. SSE-datan jakelu on päättynyt, ja `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026. Rajapinta ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1. Se antaa keskinopeuden (km/h) viimeiseltä viideltä minuutilta.
Sources: pages/lam.md:41-51

## mn-19
Answer: Do not put any personal data, such as your name or email address, in the header. If you want several applications to be linked to you, use a nickname instead, e.g. `Digitraffic-User: Junamies/FoobarApp 1.0`.
Sources: pages/ohjeita.md:47-52

## mn-20
Answer: NOT DOCUMENTED. Ohjeiden mukaan taulukon rajat (esim. yleisraja 60/min, MQTT 5/min) koskevat vain kyselyitä ilman otsikkoa, ja otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", mutta lukuarvoa ei anneta.
Sources: pages/ohjeita.md:39-45; pages/ohjeita.md:136-155; _posts/2024-12-03-api-throttles-turned-on.md:1-20

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true`, `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:69-98

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they say Fintraffic's open data is licensed under Creative Commons 4.0 BY, which allows use even commercially as long as you credit the source.
Sources: pages/kayttoehdot-en.md:1-14; pages/rautatieliikenne.md:2798-2805

## mn-22
Answer: NOT DOCUMENTED. Dokumentaatio ei kuvaa OAuth-tunnusta; siinä ohjeistetaan käyttämään Digitraffic-User-otsikkoa, MQTT-viestejä voi kuunnella anonyymisti, ja kelikamerapyynnöt epäonnistuvat koodilla 400, jos niissä on Authorization-otsikko.
Sources: pages/ohjeita.md:39-60; pages/afir.md:194-197; pages/ohjeita-en.md:338-342

## mn-23
Answer: NOT DOCUMENTED. No bearer token procedure is described; the documents say an Authorization header makes weathercam requests fail with code 400, and that clients should identify themselves with the Digitraffic-User header.
Sources: pages/ohjeita-en.md:338-342; pages/ohjeita.md:39-60