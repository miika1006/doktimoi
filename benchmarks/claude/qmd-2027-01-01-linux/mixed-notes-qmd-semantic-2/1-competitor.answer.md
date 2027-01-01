## mn-01
Answer: 5 requests per minute, counted per IP address. The limits table applies to requests sent without the Digitraffic-User header, and you can make more requests when the header is set. If you go over the limit, the service returns error code 429.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Taulukon rajat koskevat kyselyitä, joissa Digitraffic-User-otsikkoa ei ole mukana; otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Jos raja ylittyy, palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: Error code 406. Compression is mandatory on all interfaces except weather camera images. To allow it, send the `Accept-Encoding: gzip` header; most libraries add this header automatically.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha rajapinta merkitään vanhentuneeksi ja poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana sen tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75; pages/ohjeita-en.md:67-80

## mn-05
Answer: On 31 August 2017. The old interfaces had provided road traffic data for almost 10 years. The new REST APIs replaced them.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The system stopped on 29 December 2017. These endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- The history in `/api/v1/data/fluency-history/{id}` ends on 29 December.

`/api/v1/data/free-flow-speeds` is a partial case. Its capital region free-flow speeds have not been updated since 2010 and will not be, but its LAM (traffic measurement) station data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production applications were updated on 3 October 2017 between 10:24 and 11:02, with two changes:
- Road: DPO-188, LAM station data also available in Datex II format.
- Marine: DPO-196, a separate controller for the BETA APIs.
Sources: _posts/2017-10-03-release.md:1-26

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat sekä menneet junat viimeiseltä seitsemältä päivältä. Tämä koskee paketteja gtfs-all.zip, gtfs-passenger.zip ja gtfs-passenger-stops.zip.
Sources: pages/rautatieliikenne.md:580-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein. Reaaliaikafeediä vastaava GTFS-paketti on gtfs-passenger-stops.zip.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: Six subsectors per Sm5 unit. For comparison, Sm1, Sm2 and Sm4 units take four subsectors, and IC, P and S carriages take one.
Sources: pages/pysahdyssektorit-en.md:26-37

## mn-11
Answer: Arvoon 80. Tankkerien alkuperäiset tyyppiarvot 80–89 muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:19-24

## mn-13
Answer: The page size is currently fixed at 500, as shown in the `limit` field, but it may change as the amount of data grows. To get the whole dataset at once, use the snapshot that is generated every minute:
- Append `/all` to the URL, for example `/api/charging-network/v1/locations/statuses/all`, or
- Set `limit=ALL`. This returns an HTTP 302 redirect to the `/all` snapshot endpoint.

Using the snapshot endpoint directly is recommended. The same works for the Datex II endpoints, for example `.../statuses/datex2-3.6/all`. For page-by-page fetching, use the `nextCursor` value; when it is null or missing, there are no more pages.
Sources: pages/afir-en.md:60-109

## mn-14
Answer: `/api/port-call/v1/` -rajapintoihin ei tule enää uutta dataa 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on yhä saatavilla. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:14-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- **13.4.2027:** muut säätietojen v1-rajapinnat, kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat (poisto siirtyi päivämäärästä 20.10.2026).
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.

Ennusteiden v1-rajapinnat poistuivat jo 3.11.2026.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Aiemmin ilmoitettiin, että tuki loppuu 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Korvaavat rajapinnat ovat DATEX II 3.5- ja 3.7-muodossa.
Sources: _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15-17; _posts/2026-10-27-road-deprecated-apis.md:23-24,75-79

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkittiin poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (anturin tunniste 5122, yksikkö km/h).
Sources: pages/lam.md:41-50

## mn-19
Answer: Do not put any personal information (PII) in it, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, for example `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-38,54-57

## mn-20
Answer: NOT DOCUMENTED. Ohjeissa sanotaan vain, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän kuin ilman sitä (ilman otsikkoa esim. yleisraja on 60/min IP:tä kohden) ja että otsikon lisäämällä käyttöä voi jatkaa entiseen tapaan.
Sources: pages/ohjeita.md:37-41,143-155; _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer: There are three channels:
- Notices of deprecations are given through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the page Support → API changes.

New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups. You can also subscribe to status updates through ATOM.
Sources: pages/ohjeita-en.md:82-105

## mn-21
Answer: The documents give no per-call price because using the data is free. It does not require a contract with Fintraffic, but the licensing terms must be followed. The data is licensed under Creative Commons 4.0 BY, which allows commercial use as long as you credit the source, for example "Source: Fintraffic / digitraffic.fi, license CC 4.0 BY".
Sources: pages/palvelun-esittely-en.md:46-52; pages/kayttoehdot-en.md:12-14,44-49

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnusta tai tunnistautumista; niissä kerrotaan vain, että pyyntöihin toivotaan Digitraffic-User-otsikko ja että Authorization-otsikkoa ei tueta kelikamerakuvien haussa (se aiheuttaa virheen 400).
Sources: pages/ohjeita.md:37-52,388-390

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer token or authentication procedure. The data is open and free to use, requests should include the Digitraffic-User header, and sending an Authorization header to weathercam requests makes them fail with code 400.
Sources: pages/ohjeita-en.md:44-57,338-342; pages/palvelun-esittely-en.md:46-52