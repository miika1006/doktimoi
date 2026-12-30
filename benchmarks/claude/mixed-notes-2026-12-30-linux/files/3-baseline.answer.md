## mn-01
Answer: At most 5 requests per minute, limited per IP address. Setting the Digitraffic-User header lets you make more. If the limit is exceeded, the service returns error code `429`.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: Enintään 60 kyselyä minuutissa IP-osoitetta kohden. Rajan ylittyessä palvelu palauttaa virhekoodin `429`. Digitraffic-User-otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: Error code `406`. Compression is mandatory on all interfaces except weather camera images; include the `Accept-Encoding: gzip` header to use it.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Vielä kuusi kuukautta: kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi, ja kuuden kuukauden jälkeen se poistetaan palvelusta. Tänä aikana vanhan version tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:70-75

## mn-05
Answer: 31 August 2017.
Sources: _posts/2017-08-31-old-api-eol.md:14-16

## mn-06
Answer: The system was shut down on 29 December 2017. The notice lists these endpoints:
- `/api/v1/data/fluency-current` – data stops updating
- `/api/v1/data/fluency-current/{id}` – data stops updating
- `/api/v1/data/fluency-history-previous-day` – data stops updating
- `/api/v1/data/fluency-history-previous-day/{id}` – data stops updating
- `/api/v1/data/fluency-history/{id}` – history ends on 29 December
- `/api/v1/data/free-flow-speeds` – contains the capital region system's free-flow speeds, which had not been updated since 2010 and will not be. The endpoint's LAM (TMS) station data continues to update.

Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-29

## mn-07
Answer: There were two changes (update made 10:24–11:02):
- Road: DPO-188, LAM (TMS) station data also made available in Datex II format.
- Marine: DPO-196, a separate Controller for the BETA interfaces.

Sources: _posts/2017-10-03-release.md:2, 14-24

## mn-08
Answer: Paketti generoidaan päivittäin noin klo 5:00 (englanninkielisen sivun mukaan se on valmis viimeistään klo 7:00). Se sisältää kaikki tulevaisuuden junat ja menneet junat viimeiseltä seitsemältä päivältä. Englanninkielinen sivu mainitsee vain nykyiset ja tulevat junat.
Sources: pages/rautatieliikenne.md:590-596; pages/rautatieliikenne-en.md:160-163

## mn-09
Answer: Sijaintisyöte (`gtfs-rt-locations`) päivitetään 10 sekunnin välein ja muutostiedot (`gtfs-rt-updates`) minuutin välein. Englanninkielinen sivu sanoo syötteitä erittelemättä, että reaaliaikasyöte päivittyy 10 sekunnin välein.
Sources: pages/rautatieliikenne.md:598-604; pages/rautatieliikenne-en.md:171-177

## mn-10
Answer: Six subsectors per Sm5 unit.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Arvolle 80 (alkuperäiset arvot 80–89).
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, but it may change in the future. To get the full dataset at once, fetch the snapshot file, which is generated every minute. Either append `/all` to the URL (recommended), e.g. `/api/charging-network/v1/locations/statuses/all`, or set `?limit=ALL`, which returns an HTTP 302 redirect to the snapshot endpoint. This works for the paginated APIs, including the Datex II endpoints.
Sources: pages/afir-en.md:89-110

## mn-14
Answer: `/api/port-call/v1/`-rajapinnoista ei tule enää uutta dataa 1.1.2027 alkaen, ja ne poistuvat käytöstä 1.7.2027. Historiatieto on saatavilla vielä datan päivityksen loputtua. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer: Tiedotteiden mukaan vuonna 2027 poistuvat:
- **13.4.2027**: säätietojen v1-rajapinnat, lukuun ottamatta ennusteiden v1-rajapintoja, joiden poistumispäivä oli jo 3.11.2026
- **13.4.2027**: kaikki liikennetiedotteiden v1-rajapinnat
- **13.4.2027**: DATEX II 2.2.3 -rajapinnat
- **1.7.2027**: Port Call v1 -rajapinnat (`/api/port-call/v1/`); uutta dataa ei tule enää 1.1.2027 alkaen

Koontisivun "Rajapintojen muutokset" varsinainen listaus ei sisälly aineistoon.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27; _posts/2026-11-13-port-call-v1.md:15-22; pages/rajapintojen-muutokset.md:1-11

## mn-16
Answer: 13.4.2027. Aiemmin ilmoitettu päivä oli 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:22-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15

## mn-17
Answer: Ei ole. SSE-datan jakelu on päättynyt Väyläviraston järjestelmämuutosten johdosta. Rajapinta `/api/sse/v1/measurements` merkittiin poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: `KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1`, anturin tunniste 5122, yksikkö km/h.
Sources: pages/lam.md:45-50

## mn-19
Answer: Do not put any personal information (PII) in it, such as a person's name or email address. To be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-38, 54-57

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain, että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän"; taulukon rajat (esim. yleisrajoitus 60/min) koskevat kyselyitä ilman otsikkoa.
Sources: pages/ohjeita.md:37-41, 136-155; _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer: Through these channels:
- Deprecation notices are given via the Digitraffic status service (https://status.digitraffic.fi), which can be subscribed to as an ATOM feed.
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are updated on the Support → API changes page (`/en/support/api-changes/`).

New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-105; pages/tukikanavat-en.md:18-27

## mn-21
Answer: There is no per-call price: using the data is free of charge and requires no agreement with Fintraffic. Commercial use is allowed under the Creative Commons 4.0 By license, provided you credit the source and follow the terms of service.
Sources: pages/palvelun-esittely.md:47-51; pages/kayttoehdot-en.md:12-21

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei mainita OAuthia; ne kuvaavat vain sovelluksen yksilöivän, vapaaehtoisen Digitraffic-User-otsikon ja kertovat, ettei Authorization-otsikkoa tueta kelikamerakuvien haussa.
Sources: pages/ohjeita.md:24-52, 386-390

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer tokens; they only recommend the identifying Digitraffic-User header, and warn that using the Authorization header makes weather camera requests fail (code 400).
Sources: pages/ohjeita-en.md:24-57, 338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14