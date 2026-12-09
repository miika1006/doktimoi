## mn-01
Answer: 5 requests per minute per IP address. This limit applies to requests without the Digitraffic-User header, and you can make more requests when the header is set. Going over the limit returns HTTP 429.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä ilman Digitraffic-User-otsikkoa; otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: Error code 406. Compression is mandatory on all interfaces except weather camera images, so send `Accept-Encoding: gzip`.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi ja poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75

## mn-05
Answer: On 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years and were replaced by REST interfaces.
Sources: _posts/2017-08-31-old-api-eol.md:13-20

## mn-06
Answer: The system was shut down on 29.12.2017. These endpoints stopped updating:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`
- `/api/v1/data/fluency-history/{id}`: its history ends on 29.12.

`/api/v1/data/free-flow-speeds` was also affected. Its capital region free-flow speeds have not been updated since 2010 and will not be. Its LAM point data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-35

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02.
- Road: DPO-188, LAM station data also in Datex II format.
- Marine: DPO-196, a separate Controller for BETA APIs.
Sources: _posts/2017-10-03-release.md:1-25

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneet junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:578-596

## mn-09
Answer: `gtfs-rt-locations` (junien sijainnit) päivittyy 10 sekunnin välein. `gtfs-rt-updates` (muutostiedot, ennusteet, toteumat ja perumiset) päivittyy minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit is six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkerin alkuperäiset arvot 80–89 muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-41

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, shown in the `limit` field, but it may change as the amount of data grows. Paging is cursor-based: pass `?cursor=<nextCursor>`, and there are no more pages when `nextCursor` is null or missing.

To get the whole dataset at once, fetch the snapshot that is generated every minute. Either append `/all` to the URL (e.g. `/api/charging-network/v1/locations/statuses/all`) or set `limit=ALL`. `?limit=ALL` returns a 302 redirect to the `/all` snapshot endpoint, so calling the snapshot directly is recommended. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:45-110

## mn-14
Answer: 1.1.2027 alkaen `/api/port-call/v1/`-rajapinnoista ei tule enää uutta dataa, mutta historiatieto on vielä saatavissa. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer:
- **13.4.2027:** tiepuolen muut säätietojen v1-rajapinnat (pois lukien ennusteet, jotka poistuivat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- **1.1.2027:** Port Call v1 -rajapintoihin ei enää tule uutta dataa.
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`) poistuvat.
Sources: _posts/2026-10-27-road-deprecated-apis.md:14-25; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin poistumispäiväksi ilmoitettiin 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Korvaavat rajapinnat ovat DATEX II 3.5- ja 3.7-muodossa.
Sources: _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-16; _posts/2026-10-27-road-deprecated-apis.md:23-24,82-86

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-19

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:50

## mn-19
Answer: Don't put any personal information (PII) in it, such as a person's name or email address. To be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Ohjeet kertovat vain, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän kuin ilman sitä (ilman otsikkoa esim. yleisraja 60/min ja MQTT 5/min), mutta tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:37-41,143-155; _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer:
- Deprecation notices are given through the Digitraffic status service (status.digitraffic.fi), which you can follow as an ATOM feed.
- Deprecated APIs return the HTTP headers `Deprecation` (e.g. `Deprecation: true`) and `Sunset` (the planned removal date).
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.
- New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-105

## mn-21
Answer: There is no per-call price: using the data is free and needs no contract with Fintraffic. Commercial use is allowed under the Creative Commons 4.0 BY licence, as long as you credit the source.
Sources: pages/palvelun-esittely-en.md:50; pages/palvelun-esittely.md:48-51; pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. Ohjeissa ei kuvata OAuth-tunnuksia; ne neuvovat käyttämään Digitraffic-User-otsikkoa ja kertovat, ettei Authorization-otsikkoa tueta kelikamerakuvien haussa (tuloksena koodi 400). Käyttäjähallinta ja API-avaimet on mainittu vain piilotettuna kehityskohteena.
Sources: pages/ohjeita.md:37-60,386-390; _developments/yleinen-digitraffic-user-management-en.md

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; they say to identify yourself with the Digitraffic-User header and warn that an Authorization header makes weathercam requests fail with 400. User management and API keys appear only as a hidden development item.
Sources: pages/ohjeita-en.md:44-57,338-342; _developments/yleinen-digitraffic-user-management-en.md