## mn-01
Answer: 5 requests per minute per IP. You can make more requests when the Digitraffic-User header is set. Exceeding the limit returns error code 429.
Sources: pages/ohjeita-en.md:137-153

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: Error code `406`. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Vielä kuusi kuukautta, minkä jälkeen vanha versio poistetaan palvelusta. Tänä aikana sen tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75

## mn-05
Answer: 31 August 2017.
Sources: _posts/2017-08-31-old-api-eol.md:14-16

## mn-06
Answer: The system stopped on 29 December 2017. The notice lists these endpoints as no longer providing current travel time data:
- `/api/v1/data/fluency-current` (no longer updated)
- `/api/v1/data/fluency-current/{id}` (no longer updated)
- `/api/v1/data/fluency-history-previous-day` (no longer updated)
- `/api/v1/data/fluency-history-previous-day/{id}` (no longer updated)
- `/api/v1/data/fluency-history/{id}` (history ends 29 December)
- `/api/v1/data/free-flow-speeds` (only the capital region free-flow speeds, which had not been updated since 2010; its TMS/LAM station data continues to update)

Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: There were two changes, deployed 10:24–11:02:
- Road: TMS (LAM) station data also became available in Datex II format (DPO-188).
- Marine: the BETA APIs got their own Controller (DPO-196).

Sources: _posts/2017-10-03-release.md:1-26

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: Sijaintisyöte (`gtfs-rt-locations`) päivitetään 10 sekunnin välein ja muutostiedot (`gtfs-rt-updates`: muutostiedot, ennusteet, toteumatiedot ja perumiset) minuutin välein.
Sources: pages/rautatieliikenne.md:598-603

## mn-10
Answer: Six subsectors per Sm5 unit.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Arvolle 80 (alkuperäiset arvot 80–89 muunnetaan arvoksi 80, Tankkeri).
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, but it may change as the amount of data increases. To get the full dataset at once, fetch the snapshot, which is generated every minute. Either append `/all` to the URL (recommended), e.g. `/api/charging-network/v1/locations/statuses/all`, or use `?limit=ALL`, which returns an HTTP 302 redirect to the snapshot. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:45-110

## mn-14
Answer: Uutta dataa ei tule enää 1.1.2027 alkaen, ja `/api/port-call/v1/`-rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on saatavissa vielä datan päivityksen loputtua. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer: Tiedotteiden mukaan vuonna 2027 poistuvat:
- **13.4.2027**: säätietojen v1-rajapinnat (paitsi ennusteiden v1-rajapinnat, joiden poistumispäivä oli jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat
- **13.4.2027**: DATEX II 2.2.3 -rajapinnat
- **1.7.2027**: Port Call v1 -rajapinnat (`/api/port-call/v1/`); uutta dataa ei tule enää 1.1.2027 alkaen

Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27, _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Aiemmin ilmoitettu päivä oli 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24, _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15

## mn-17
Answer: Ei ole. SSE-datan jakelu on päättynyt Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkittiin poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: Anturi 5122, `KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1` (yksikkö km/h).
Sources: pages/lam.md:43-50

## mn-19
Answer: Do not put any personal information (PII) in it, such as a person's name or email address. To be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:35-39, pages/ohjeita-en.md:54-57

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain, että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän"; taulukon rajat (esim. yleisrajoitus 60/min/IP) koskevat kyselyitä ilman otsikkoa.
Sources: pages/ohjeita.md:37-45, pages/ohjeita.md:136-155, _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer: Through these channels:
- Deprecation notices are given via the Digitraffic status service (https://status.digitraffic.fi), which offers an ATOM feed.
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the page Support → API changes (`/en/support/api-changes/`).

Sources: pages/ohjeita-en.md:87-105, pages/tukikanavat-en.md:18-21

## mn-21
Answer: There is no per-call price: using the data is free and does not require a contract with Fintraffic. Commercial use is allowed under the Creative Commons 4.0 By license, provided you credit the source and follow the licensing terms.
Sources: pages/palvelun-esittely-en.md:46-52, pages/kayttoehdot-en.md:12-22

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei mainita OAuthia; ne ohjeistavat vain tunnistautumaan vapaamuotoisella `Digitraffic-User`-otsikolla ja kertovat, ettei Authorization-otsikkoa tueta kelikamerakuvien haussa.
Sources: pages/ohjeita.md:37-60, pages/ohjeita.md:386-390

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer tokens; they only ask you to identify your application with the `Digitraffic-User` header, warn that an Authorization header makes weathercam requests fail with code 400, and give a shared username and password for AFIR MQTT clients that require one (anonymous use also works).
Sources: pages/ohjeita-en.md:24-57, pages/ohjeita-en.md:338-342, pages/afir-en.md:190-195