## mn-01
Answer: 5 requests per minute per IP address. The table applies to requests sent without the Digitraffic-User header.
Sources: pages/ohjeita.md:145-155

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Pakkaus ei ole pakollinen kelikamerakuville.
Sources: pages/ohjeita.md:145-155, pages/ohjeita.md:121-128

## mn-03
Answer: HTTP `406`. Compression is mandatory on all interfaces except weather camera images. To allow it, send `Accept-Encoding: gzip`.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi ja poistetaan palvelusta kuuden kuukauden jälkeen. Sen tietoturva- ja virheenkorjauksia harkitaan tänä aikana tapauskohtaisesti.
Sources: pages/ohjeita.md:62-77

## mn-05
Answer: 31 August 2017 (31.8.2017). The old SOAP interfaces had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:13-22

## mn-06
Answer: The capital region travel time system was shut down on 29.12.2017. These endpoints were affected:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}` history ended on 29.12.
- `/api/v1/data/free-flow-speeds`: its capital region free-flow speeds had not updated since 2010 and will not update. Its TMS (LAM) point data continues to update.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The update ran on 3.10.2017 from 10:24 to 11:02.
- Road: DPO-188, TMS (LAM) station data also in Datex II format.
- Marine: DPO-196, a separate controller for BETA APIs.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä. Paketit ovat gtfs-all.zip, gtfs-passenger.zip ja gtfs-passenger-stops.zip.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: Six subsectors per Sm5 unit. For comparison, Sm1, Sm2 and Sm4 take four, and IC, P and S carriages take one.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Alkuperäiset arvot 80–89 (Tankkeri) muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24, pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: Page size is currently fixed at 500, shown in the `limit` field. It may change as the data grows. Pagination is cursor-based: pass `?cursor=<nextCursor>` until `nextCursor` is null or missing.

To get the whole dataset at once, use the snapshot file, which is generated every minute:
- Append `/all`, e.g. `/api/charging-network/v1/locations/statuses/all`, or
- Set `limit=ALL`. This returns an HTTP 302 redirect to the snapshot endpoint, so calling `/all` directly is recommended.

The same works for the Datex II endpoints (`.../datex2-3.6/all`).
Sources: pages/afir-en.md:46-110

## mn-14
Answer: Rajapintoihin ei tule uutta dataa 1.1.2027 alkaen, ja ne poistuvat käytöstä 1.7.2027. Historiatieto on saatavissa siihen asti. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen. Varsinainen tuotantokäyttö v2:ssa alkaa 1.1.2027.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer:
- 13.4.2027: muut säätietojen v1-rajapinnat (ennusteiden v1 poistuu jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat ja tiepuolen DATEX II 2.2.3 -rajapinnat.
- 1.1.2027: Port Call v1 -rajapintoihin ei tule enää uutta dataa.
- 1.7.2027: Port Call v1 (`/api/port-call/v1/`) poistuu.
Sources: _posts/2026-10-27-road-deprecated-apis.md:16-27, _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Aiemmin ilmoitettu päivä oli 20.10.2026, mutta poisto siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:23-24, _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-16

## mn-17
Answer: Ei ole. SSE-datan jakelu on päättynyt, ja `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026. Rajapinta ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-18

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not send personal data, such as a name or email address. If you want several applications linked to you, use a nickname, e.g. `Digitraffic-User: Junamies/FoobarApp 1.0`.
Sources: pages/ohjeita.md:47-52

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain, että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän". Numeeriset rajat (esim. yleisraja 60/min, MQTT 5/min) koskevat vain kyselyitä ilman otsikkoa.
Sources: pages/ohjeita.md:39-45, pages/ohjeita.md:138-155, _posts/2024-12-03-api-throttles-turned-on.md:1-20

## mn-24
Answer: Deprecations are announced via the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset` (e.g. `Deprecation: true`, `Sunset: Tue,1 Nov 2022 00:00:00 GMT`). Deprecated APIs and their sunset dates are also listed on the Support → API changes page.
Sources: pages/ohjeita-en.md:87-98, pages/ohjeita.md:82-95

## mn-21
Answer: NOT DOCUMENTED. The documents state no per-call price; they say only that the data is licensed under Creative Commons Attribution 4.0.
Sources: pages/rautatieliikenne.md:2798-2805, pages/ilmoita-oma-sovellus-en.md:18-28

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei ole OAuth-ohjetta. Ne mainitsevat vain, että Authorization-otsikko saa kelikamerapyynnöt epäonnistumaan koodilla 400, ja että käyttäjänhallinta ja API-avaimet ovat kehitteillä. MQTT:tä voi kuunnella anonyymisti.
Sources: pages/ohjeita-en.md:338-342, _developments/yleinen-digitraffic-user-management-en.md:1-14, pages/afir.md:192-197

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token flow. They say only that an Authorization header makes weathercam requests fail with 400, and that user management and API keys are a hidden development item. Clients identify themselves with the Digitraffic-User header instead.
Sources: pages/ohjeita-en.md:338-342, _developments/yleinen-digitraffic-user-management-en.md:1-14, pages/ohjeita.md:24-45