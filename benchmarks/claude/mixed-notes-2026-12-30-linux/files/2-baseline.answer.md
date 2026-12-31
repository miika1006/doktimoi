## mn-01
Answer: 5 requests per minute, counted per IP address. This limit applies to requests without the Digitraffic-User header. You can make more requests when the header is set. Exceeding a limit returns error code `429`.
Sources: pages/ohjeita-en.md:137-156, pages/ohjeita.md:136-155

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Rajan ylittyessä palvelu palauttaa virhekoodin `429`. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: Error code `406`. Compression is mandatory on all interfaces except weather camera images. To allow it, send the header `Accept-Encoding: gzip`.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kuusi kuukautta, minkä jälkeen vanha versio poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:70-75

## mn-05
Answer: 31 August 2017.
Sources: _posts/2017-08-31-old-api-eol.md:14-16

## mn-06
Answer: The system was shut down on 29 December 2017. The notice lists these endpoints as ceasing to provide current travel time data:
- `/api/v1/data/fluency-current` (stops updating)
- `/api/v1/data/fluency-current/{id}` (stops updating)
- `/api/v1/data/fluency-history-previous-day` (stops updating)
- `/api/v1/data/fluency-history-previous-day/{id}` (stops updating)
- `/api/v1/data/fluency-history/{id}` (history ends on 29 December)
- `/api/v1/data/free-flow-speeds` (the capital region free-flow speeds had not been updated since 2010 and will not be updated, but the endpoint's LAM station data continues to update)

Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-29

## mn-07
Answer: The update ran from 10:24 to 11:02 and made two changes:
- Road: LAM (traffic measurement) station data also became available in Datex II format (DPO-188).
- Marine: BETA interfaces got their own Controller (DPO-196).

Sources: _posts/2017-10-03-release.md:2, _posts/2017-10-03-release.md:14-24

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneet junat viimeiseltä seitsemältä päivältä. Englanninkielisen sivun mukaan pakettien pitäisi olla valmiina viimeistään klo 7:00. Se mainitsee sisällöksi vain nykyiset ja tulevat junat.
Sources: pages/rautatieliikenne.md:590-596, pages/rautatieliikenne-en.md:162-163

## mn-09
Answer: Sijaintisyöte (`gtfs-rt-locations`) päivitetään 10 sekunnin välein ja muutostiedot (`gtfs-rt-updates`) minuutin välein. Englanninkielinen sivu sanoo syötteitä erottelematta, että reaaliaikasyöte päivittyy 10 sekunnin välein.
Sources: pages/rautatieliikenne.md:598-604, pages/rautatieliikenne-en.md:176-177

## mn-10
Answer: Six subsectors per Sm5 unit.
Sources: pages/pysahdyssektorit-en.md:28-31, pages/pysahdyssektorit.md:31

## mn-11
Answer: Arvolle 80. Alkuperäiset arvot 80–89 muunnetaan arvoksi 80 (Tankkeri).
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, but this may change as the amount of data grows. There are two ways to get the full dataset at once, both based on a snapshot file generated every minute:
- Append `/all` to the URL (recommended), e.g. `/api/charging-network/v1/locations/statuses/all`.
- Set `?limit=ALL`, which returns an HTTP 302 redirect to the snapshot endpoint.

The same applies to the Datex II endpoints. To page through the data instead, use `?cursor=<nextCursor-value>` until `nextCursor` is `null` or missing.
Sources: pages/afir-en.md:46-110

## mn-14
Answer: Uutta dataa ei tule enää 1.1.2027 alkaen, ja `/api/port-call/v1/`-rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on saatavilla vielä datan päivityksen loputtua. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer:
- **13.4.2027:** säätietojen v1-rajapinnat, lukuun ottamatta ennusteiden v1-rajapintoja, joiden poistumispäivä oli jo 3.11.2026
- **13.4.2027:** kaikki liikennetiedotteiden v1-rajapinnat
- **13.4.2027:** DATEX II 2.2.3 -rajapinnat
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`), joihin ei tule uutta dataa enää 1.1.2027 alkaen

Dokumentit viittaavat myös Rajapintojen muutokset -sivuun, mutta sen varsinainen luettelo ei sisälly aineistoon.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27, _posts/2026-11-13-port-call-v1.md:15-22, pages/rajapintojen-muutokset.md:1-11

## mn-16
Answer: 13.4.2027. Aiemmin ilmoitettu poistumispäivä 20.10.2026 siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen poiston kanssa. Korvaavat rajapinnat ovat DATEX II 3.5- ja 3.7-muodossa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:23-24, _posts/2026-10-27-road-deprecated-apis.md:75-79, _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15, _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-datan jakelu on päättynyt Väyläviraston järjestelmämuutosten johdosta, eikä rajapinta `/api/sse/v1/measurements` enää vastaanota uutta dataa. Rajapinta ilmoitettiin merkittäväksi poistuvaksi 27.10.2026.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: `KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1`, anturin tunniste 5122, yksikkö km/h.
Sources: pages/lam.md:45-50

## mn-19
Answer: Do not put any personal information (PII) in it, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-38, pages/ohjeita-en.md:54-57

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain, että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän"; taulukon rajat koskevat kyselyitä ilman otsikkoa, eikä otsikolliselle käytölle anneta lukuarvoa.
Sources: pages/ohjeita.md:37-41, pages/ohjeita.md:143-155, pages/ohjeita-en.md:144-156, _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer: Users are told in three ways:
- Deprecation notices are given via the Digitraffic status service (https://status.digitraffic.fi), which has an ATOM feed you can subscribe to.
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are updated on the Support → API changes page (`/en/support/api-changes/`).

Sources: pages/ohjeita-en.md:87-105, pages/tukikanavat-en.md:18-21

## mn-21
Answer: There is no price per call, because using the data is free and requires no contract with Fintraffic. Commercial use is allowed under the Creative Commons 4.0 By license, provided you credit the source and follow the licensing terms.
Sources: pages/palvelun-esittely-en.md:46-52, pages/palvelun-esittely.md:47-51, pages/kayttoehdot-en.md:12-21

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei mainita OAuthia lainkaan; niiden mukaan tietojen käyttö ei edellytä sopimusta, pyynnöissä suositellaan Digitraffic-User-otsikkoa, ja käyttäjähallinta ja API-avaimet mainitaan vain piilotetussa kehityskohteessa.
Sources: pages/ohjeita.md:26-60, pages/ohjeita.md:386-390, pages/palvelun-esittely.md:47-51, _developments/yleinen-digitraffic-user-management.md:1-15

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer token; they ask you to identify your application with the Digitraffic-User header, and note that using the `Authorization` header makes weather camera requests fail with code 400.
Sources: pages/ohjeita-en.md:26-65, pages/ohjeita-en.md:338-342, pages/afir-en.md:190-195, _developments/yleinen-digitraffic-user-management-en.md:1-14