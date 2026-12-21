## mn-01
Answer: 5 requests per minute, counted per IP address. This limit applies only to requests that don't send the Digitraffic-User header. With the header set you can make more requests.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa Digitraffic-User-otsikkoa ei ole. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa koodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: HTTP `406`. Compression (`Accept-Encoding: gzip`) is required on every interface except weather camera images.
Sources: pages/ohjeita-en.md:117-125; pages/ohjeita.md:116-124

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi ja poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana vanhan version tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75; pages/ohjeita-en.md:67-80

## mn-05
Answer: 31 August 2017. The old SOAP interfaces had served road traffic data for almost 10 years and were replaced by REST interfaces.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The capital region (PKS) travel time system was shut down on 29.12.2017. After that:
- These stopped updating: `/api/v1/data/fluency-current`, `/api/v1/data/fluency-current/{id}`, `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`.
- The history in `/api/v1/data/fluency-history/{id}` ends on 29.12.
- `/api/v1/data/free-flow-speeds` keeps the PKS free-flow speeds, but they have not been updated since 2010 and will not be. The LAM points in this endpoint continue to update.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-29

## mn-07
Answer: The update ran from 10:24 to 11:02. Two changes:
- Road: DPO-188, LAM station data also in DATEX II format.
- Marine: DPO-196, a separate controller for the BETA APIs.
Sources: _posts/2017-10-03-release.md:1-26

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5.00. Se sisältää kaikki tulevat junat sekä menneet junat viimeisiltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: Six subsectors per Sm5 unit.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Tankkerit (alkuperäiset arvot 80–89) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size (`limit`) is currently fixed at 500, but it may change as the amount of data grows. To get the whole dataset, either set `limit=ALL` or append `/all` to the URL; this returns a snapshot file that is generated every minute. A `?limit=ALL` request gets an HTTP 302 redirect to the snapshot endpoint (for example `/api/charging-network/v1/locations/statuses/all`), so using the snapshot endpoint directly is recommended. The same works for the DATEX II endpoints.
Sources: pages/afir-en.md:87-101

## mn-14
Answer: /api/port-call/v1/ -rajapinnoista ei tule uutta dataa 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavilla. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: muut säätietojen v1-rajapinnat, kaikki liikennetiedotteiden v1-rajapinnat ja DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa 1.1.2027 alkaen.

Ennusteiden v1-rajapinnat poistuivat jo 3.11.2026.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettu päivä oli 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Korvaavat rajapinnat ovat DATEX II 3.5- ja 3.7-muodossa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:23-24,75-79; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkittiin poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (anturi-id 5122), yksikkö km/h.
Sources: pages/lam.md:50

## mn-19
Answer: No personal or personally identifiable information, such as a person's name or email address. To be identified as the owner of several apps, use a nickname, for example `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän kuin otsikottomilla kyselyillä (esimerkiksi yleisraja 60/min), mutta tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:143-155; pages/ohjeita-en.md:144-156; _posts/2024-12-03-api-throttles-turned-on-en.md:16-21

## mn-24
Answer: Through four channels:
- **Status service:** deprecations are announced on status.digitraffic.fi.
- **HTTP headers:** deprecated APIs return `Deprecation` and `Sunset` headers, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- **API changes page:** deprecated APIs and their sunset dates are listed under Support → API changes.
- **Website and Google Groups:** new API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98; pages/ohjeita.md:77-95

## mn-21
Answer: NOT DOCUMENTED. No per-call price is given. The documents say the data is free to use without a contract with Fintraffic, and the CC 4.0 BY license allows commercial use as long as the source is credited.
Sources: pages/palvelun-esittely.md:45-51; pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. Dokumentit eivät mainitse OAuthia. Käyttäjähallinta ja API-avaimet on vain piilotettu kehityskohde, ja kelikamerakuvien haussa Authorization-otsikkoa ei tueta (sen käyttö johtaa koodiin 400). Sovellus tunnistetaan Digitraffic-User-otsikolla.
Sources: _developments/yleinen-digitraffic-user-management.md:1-15; pages/ohjeita.md:386-390

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication. Applications identify themselves with the Digitraffic-User header, an Authorization header makes weathercam requests fail with 400, and user management with API keys appears only as a planned item.
Sources: pages/ohjeita-en.md:44-48,338-342; _developments/yleinen-digitraffic-user-management-en.md:14