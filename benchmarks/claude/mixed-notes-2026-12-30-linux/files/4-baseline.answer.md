## mn-01
Answer: 5 requests per minute, counted per IP address. Exceeding the limit returns error code `429`. More requests are allowed when the Digitraffic-User header is set.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Rajan ylittyessä palvelu palauttaa virhekoodin `429`. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: Error code `406`. Compression is mandatory on all interfaces except weather camera images; send `Accept-Encoding: gzip` to use it.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kuusi kuukautta uuden version julkaisun jälkeen, minkä jälkeen vanha versio poistetaan palvelusta. Tänä aikana vanhan version tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:67-75

## mn-05
Answer: 31 August 2017.
Sources: _posts/2017-08-31-old-api-eol.md:14-16

## mn-06
Answer: The system was shut down on 29 December 2017. These endpoints were affected:
- `/api/v1/data/fluency-current`: stopped updating
- `/api/v1/data/fluency-current/{id}`: stopped updating
- `/api/v1/data/fluency-history-previous-day`: stopped updating
- `/api/v1/data/fluency-history-previous-day/{id}`: stopped updating
- `/api/v1/data/fluency-history/{id}`: history ends on 29 December
- `/api/v1/data/free-flow-speeds`: also listed, but only its capital region free-flow speeds are not updated (they had not been since 2010). Its LAM (traffic measurement) station data continues to update.

Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-29

## mn-07
Answer: There were two changes:
- Road (TIE): DPO-188, LAM station data also made available in Datex II format.
- Marine (MERI): DPO-196, a separate Controller for the BETA APIs.

Sources: _posts/2017-10-03-release.md:14-24

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5:00 (englanninkielisen sivun mukaan se on valmis viimeistään klo 7:00). Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:595-596; pages/rautatieliikenne-en.md:162-163

## mn-09
Answer: Sijaintisyöte (`gtfs-rt-locations`) päivitetään 10 sekunnin välein ja muutostiedot (`gtfs-rt-updates`) minuutin välein. Englanninkielinen sivu sanoo vain yleisesti, että reaaliaikasyöte päivittyy 10 sekunnin välein.
Sources: pages/rautatieliikenne.md:598-604; pages/rautatieliikenne-en.md:176-177

## mn-10
Answer: Six subsectors per Sm5 unit.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Arvolle 80 (alkuperäiset arvot 80–89).
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, but this may change in the future. To get the whole dataset at once, fetch the snapshot, which is generated every minute, in one of two ways:
- Append `/all` to the URL, e.g. `/api/charging-network/v1/locations/statuses/all`. This is the recommended way.
- Set `?limit=ALL`, which returns an HTTP 302 redirect to the snapshot endpoint.

The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:87-110

## mn-14
Answer: `/api/port-call/v1/`-rajapinnat poistuvat käytöstä 1.7.2027. Uutta dataa niihin ei tule enää 1.1.2027 alkaen, mutta historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer: Dokumenteissa mainitaan seuraavat:
- **13.4.2027:** säätietojen v1-rajapinnat (paitsi ennusteiden v1-rajapinnat, joiden poistumispäivä oli jo 3.11.2026)
- **13.4.2027:** kaikki liikennetiedotteiden v1-rajapinnat
- **13.4.2027:** DATEX II 2.2.3 -rajapinnat
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`); uuden datan tulo päättyy jo 1.1.2027

Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27; _posts/2026-11-13-port-call-v1.md:15-22

## mn-16
Answer: 13.4.2027. Aiemmin ilmoitettu päivä oli 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Korvaavat rajapinnat ovat DATEX II 3.5- ja 3.7-muodossa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:23-24, 75-79; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-datan jakelu on päättynyt, eikä rajapinta `/api/sse/v1/measurements` enää vastaanota uutta dataa. Se merkitään poistuvaksi 27.10.2026.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: `KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1`, anturin tunniste 5122, yksikkö km/h.
Sources: pages/lam.md:44-50

## mn-19
Answer: Do not put any personal information (PII) in it, such as a person's name or email address. To be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-38, 54-57

## mn-20
Answer: NOT DOCUMENTED. Dokumenteissa kerrotaan vain, että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän"; taulukon lukuarvot (esim. yleisrajoitus 60/min) koskevat kyselyitä ilman otsikkoa.
Sources: pages/ohjeita.md:37-41, 136-155; pages/ohjeita-en.md:44-48, 137-156; _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer: Through these channels:
- Deprecation notices are given via the Digitraffic status service (https://status.digitraffic.fi), which can be followed as an ATOM feed.
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the Support → API changes page (`/en/support/api-changes/`).

Sources: pages/ohjeita-en.md:87-105; pages/tukikanavat-en.md:18-21

## mn-21
Answer: There is no price: using the data is free and requires no contract with Fintraffic. Commercial use is allowed under the Creative Commons 4.0 BY license, provided you credit the source and follow the licence terms.
Sources: pages/palvelun-esittely-en.md:46-52; pages/kayttoehdot-en.md:12-21

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei mainita OAuthia; niissä pyydetään vain tunnistautumaan vapaamuotoisella `Digitraffic-User`-otsikolla, ja API-avaimet mainitaan ainoastaan piilotetussa kehityskohteessa (Käyttäjähallinta) ilman hakuohjetta.
Sources: pages/ohjeita.md:24-60, 386-390; _developments/yleinen-digitraffic-user-management.md:10-15; pages/palvelun-esittely.md:46-51

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer token; they only ask callers to identify themselves with the `Digitraffic-User` header, and they warn that sending an `Authorization` header makes weather camera requests fail with code 400.
Sources: pages/ohjeita-en.md:26-65, 338-342; _developments/yleinen-digitraffic-user-management-en.md:10-14; pages/afir-en.md:190-195