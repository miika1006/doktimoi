## mn-01
Answer: 5 requests per minute per IP address. Above the limit, the service returns error 429.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Digitraffic-User-otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: HTTP `406`. Compression (`Accept-Encoding: gzip`) is required on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-135

## mn-04
Answer: Kuusi kuukautta, minkä jälkeen vanha versio poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-95

## mn-05
Answer: 31 August 2017 (31.8.2017).
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The capital region (PKS) system shut down on 29.12.2017. These endpoints stopped updating: `/api/v1/data/fluency-current`, `/api/v1/data/fluency-current/{id}`, `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`. The history in `/api/v1/data/fluency-history/{id}` ended on 29.12. `/api/v1/data/free-flow-speeds` still contains PKS free-flow speeds, but they have not been updated since 2010 and will not be updated. The TMS (LAM) point data in that endpoint keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The update ran on 3.10.2017 from 10:24 to 11:02. Road: DPO-188, TMS (LAM) station data also in Datex II format. Marine: DPO-196, a separate Controller for BETA APIs.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan päivittäin noin klo 5:00. Englanninkielisen sivun mukaan se on valmis viimeistään klo 7:00. Paketti sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeisiltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:578-611; pages/rautatieliikenne-en.md:160-180

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivittyy 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivittyy minuutin välein.
Sources: pages/rautatieliikenne.md:578-611

## mn-10
Answer: One Sm5 unit takes up six subsectors.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Arvot 80–89 (tankkeri) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size (`limit`) is currently fixed at 500, but it may change as the amount of data grows. Paging is cursor-based (`?cursor=<nextCursor>`). To get the whole dataset at once, use the snapshot, which is generated every minute: add `/all` to the URL (e.g. `/api/charging-network/v1/locations/statuses/all`) or set `limit=ALL`. `?limit=ALL` returns an HTTP 302 redirect to the snapshot endpoint, so calling the snapshot directly is recommended. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:46-110

## mn-14
Answer: 1.1.2027 alkaen `/api/port-call/v1/`-rajapinnoista ei tule enää uutta dataa, mutta historiatieto on yhä saatavissa. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer:
- 13.4.2027: tiepuolen muut säätietojen v1-rajapinnat (ei ennusteiden v1-rajapinnat, jotka poistuivat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettu päivä oli 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h).
Sources: pages/lam.md:48-58

## mn-19
Answer: No personally identifiable information, such as a person's name or email address. To be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-65

## mn-20
Answer: NOT DOCUMENTED. Ohjeissa sanotaan vain, että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän"; numeroidut rajat (esim. yleisrajoitus 60/min) koskevat vain pyyntöjä ilman otsikkoa.
Sources: pages/ohjeita.md:136-155; pages/ohjeita.md:36-40

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset` (e.g. `Deprecation: true`, `Sunset: Tue,1 Nov 2022 00:00:00 GMT`). Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:67-98

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they only say the data is licensed under Creative Commons Attribution 4.0 and that the Road Network datasets are free to download.
Sources: pages/kayttoehdot-en.md:16-21; pages/tie-ja-katuverkko-en.md:28-30; pages/rautatieliikenne-en.md:160-180

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei ole OAuth-tunnuksia; ne kertovat vain, ettei Authorization-otsikkoa tueta kelikamerakuvien haussa (vastauksena tulee 400), ja käyttäjähallinta ja API-avaimet ovat piilotettu kehityskohde.
Sources: pages/ohjeita.md:386-390; _developments/yleinen-digitraffic-user-management.md:1-15

## mn-23
Answer: NOT DOCUMENTED. No bearer-token authentication is described; the documents only say that using an Authorization header makes weathercam requests fail with code 400, and that user management and API keys are a hidden development item.
Sources: pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14