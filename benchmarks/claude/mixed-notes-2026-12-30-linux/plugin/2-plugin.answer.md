## mn-01
Answer: 5 requests per minute, counted per IP address. You can make more requests when the Digitraffic-User header is set. Exceeding the limit returns error code 429.
Sources: pages/ohjeita-en.md:137-153

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Rajan ylittyessä palvelu palauttaa virhekoodin 429. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: Error code `406`. Compression is mandatory on all interfaces except weather camera images, so send the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Vielä kuusi kuukautta, minkä jälkeen se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-76

## mn-05
Answer: 31 August 2017.
Sources: _posts/2017-08-31-old-api-eol.md:1-16

## mn-06
Answer: The system was shut down on 29 December 2017. These endpoints were listed as ceasing to provide current travel time data:
- `/api/v1/data/fluency-current` (no longer updated)
- `/api/v1/data/fluency-current/{id}` (no longer updated)
- `/api/v1/data/fluency-history-previous-day` (no longer updated)
- `/api/v1/data/fluency-history-previous-day/{id}` (no longer updated)
- `/api/v1/data/fluency-history/{id}` (history ends on 29 December)
- `/api/v1/data/free-flow-speeds` (also listed, but only its capital region free-flow speeds are not updated, and they had not been since 2010; its TMS/LAM station data continues to update)

Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The update ran from 10:24 to 11:02 and made two changes:
- Road: TMS (LAM) station data became available also in Datex II format (DPO-188).
- Marine: beta APIs got their own Controller (DPO-196).

Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: Sijaintisyöte `gtfs-rt-locations` päivitetään 10 sekunnin välein. Muutostiedot `gtfs-rt-updates` (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein. Englanninkielinen sivu sanoo reaaliaikasyötteestä yleisesti vain, että se päivittyy 10 sekunnin välein.
Sources: pages/rautatieliikenne.md:598-604, pages/rautatieliikenne-en.md:172-177

## mn-10
Answer: Six subsectors per Sm5 unit.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Arvolle 80 (alkuperäiset arvot 80–89).
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, but it may change in the future. It is shown in the `limit` field, and further pages are fetched with `?cursor=<nextCursor>`. To get the whole dataset at once, use the snapshot, which is generated every minute. Either append `/all` to the URL (recommended, e.g. `/api/charging-network/v1/locations/statuses/all`) or set `limit=ALL`, which returns an HTTP 302 redirect to the snapshot. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:48-110, pages/afir.md:46-107

## mn-14
Answer: Uutta dataa ei tule enää 1.1.2027 alkaen, ja `/api/port-call/v1/`-rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa datan päivityksen loputtua. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer:
- **13.4.2027:** säätietojen v1-rajapinnat (paitsi ennusteiden v1-rajapinnat, joiden poistumispäivä oli jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat ja DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa enää 1.1.2027 alkaen.

Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27, _posts/2026-11-13-port-call-v1.md:15-22

## mn-16
Answer: 13.4.2027. Aiemmin ilmoitettu poistumispäivä 20.10.2026 siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27, _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15-17

## mn-17
Answer: Ei ole. SSE-datan jakelu on päättynyt Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` ei enää vastaanota uutta dataa, ja se ilmoitettiin merkittäväksi poistuvaksi 27.10.2026.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: Anturi 5122, `KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1` (yksikkö km/h).
Sources: pages/lam.md:48-50

## mn-19
Answer: Any personally identifiable information, such as a person's name or email address. Use a nickname instead if you want to be identified as the owner of several apps, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain, että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän"; taulukon luvut (esim. yleisrajoitus 60/min) koskevat kyselyitä ilman otsikkoa.
Sources: pages/ohjeita.md:37-45, pages/ohjeita.md:136-155, _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer: Users are told in three ways:
- Deprecation notices are given via the Digitraffic status service (status.digitraffic.fi), which has an ATOM feed you can subscribe to.
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the page Support → API changes (`/en/support/api-changes/`).

Sources: pages/ohjeita-en.md:87-106, pages/tukikanavat-en.md:18-21

## mn-21
Answer: There is no price per call: using the data is free of charge and needs no contract with Fintraffic. Commercial use is allowed under the Creative Commons 4.0 By licence, as long as you credit the source and follow the terms of service.
Sources: pages/palvelun-esittely.md:45-51, pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei mainita OAuthia; niiden mukaan tiedot ovat avointa dataa, jonka käyttö ei edellytä sopimusta, ja sovelluksen tunnisteeksi suositellaan Digitraffic-User-otsikkoa.
Sources: pages/palvelun-esittely.md:26-51, pages/ohjeita.md:37-60, _posts/2021-03-30-digitraffic-user-header.md:17-20

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer token; they only recommend the Digitraffic-User header for identifying your application, and warn that weathercam requests fail (code 400) if you send an Authorization header.
Sources: pages/ohjeita-en.md:24-65, pages/ohjeita-en.md:338-342, _posts/2021-03-30-digitraffic-user-header-en.md:17-19