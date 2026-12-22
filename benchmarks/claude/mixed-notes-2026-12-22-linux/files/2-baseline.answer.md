## mn-01
Answer: 5 requests per minute, counted per IP address. The table limits apply only to requests without the Digitraffic-User header; with the header you can make more. Requests over the limit get error code 429.
Sources: pages/ohjeita-en.md:137-156; _posts/2024-12-03-api-throttles-turned-on-en.md:15-20

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Rajoitus koskee kyselyjä, joissa ei ole Digitraffic-User-otsikkoa. Raja-arvon ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: Error code `406`. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125; pages/ohjeita.md:116-124

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi ja poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75

## mn-05
Answer: On 31 August 2017. The old SOAP interfaces had served road traffic data for almost 10 years; they were replaced by the new REST APIs.
Sources: _posts/2017-08-31-old-api-eol.md:14-21

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29.12.2017. These endpoints stopped updating:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`

The history in `/api/v1/data/fluency-history/{id}` ends on 29.12. In `/api/v1/data/free-flow-speeds`, the PKS free-flow speeds have not been updated since 2010 and will not be, but its LAM point data keeps updating. An extra production install was done on 28.12.2017 at 12:00–13:00.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-37

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02:
- Road: DPO-188, LAM station data is also available in Datex II format.
- Marine: DPO-196, a separate Controller for BETA APIs.
Sources: _posts/2017-10-03-release.md:1-25

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneet junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:578-596

## mn-09
Answer: `gtfs-rt-locations` (junien sijainnit) päivitetään 10 sekunnin välein. `gtfs-rt-updates` (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein. Reaaliaikasyötettä vastaava GTFS-paketti on `gtfs-passenger-stops.zip`.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit takes up six subsectors. For comparison, one Sm1/Sm2/Sm4 unit takes four, and one IC, P or S carriage takes one.
Sources: pages/pysahdyssektorit-en.md:26-31; pages/pysahdyssektorit.md:28-31

## mn-11
Answer: Arvoon 80. Alkuperäiset arvot 80–89 (tankkeri) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size (the `limit` field) is currently fixed at 500, but it may change as the amount of data grows. Paging is cursor-based: you pass `?cursor=<nextCursor>`, and there are no more pages when `nextCursor` is null or missing.

To get the whole dataset at once, use the snapshot file, which is generated every minute. Either append `/all` to the URL (e.g. `/api/charging-network/v1/locations/statuses/all`) or set `limit=ALL`. A `limit=ALL` request returns an HTTP 302 redirect to the snapshot endpoint, so using `/all` directly is recommended. The same applies to the Datex II endpoints (e.g. `.../datex2-3.6/all`).
Sources: pages/afir-en.md:46-110; pages/afir.md:45-90

## mn-14
Answer: Uutta dataa ei tule enää 1.1.2027 alkaen, ja `/api/port-call/v1/`-rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavilla. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen. Vuonna 2026 v2:ssa on vain pilottiorganisaatioiden dataa, ja varsinainen tuotantokäyttö alkaa 1.1.2027.
Sources: _posts/2026-11-13-port-call-v1.md:14-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- **13.4.2027**: muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuvat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- **1.7.2027**: Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa enää 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:16-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettiin, että tuki loppuu 20.10.2026, mutta poisto siirrettiin samaan päivään kuin liikennetiedotteiden v1-rajapintojen poisto. Korvaavat rajapinnat ovat DATEX II 3.5- ja 3.7-muodossa.
Sources: _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-16; _posts/2026-10-27-road-deprecated-apis.md:22-25,93-97

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkittiin poistuvaksi 27.10.2026. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi, eikä rajapinta enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-19

## mn-18
Answer: `KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1` (anturi 5122, yksikkö km/h). Suunnan 2 vastaava anturi on `KESKINOPEUS_5MIN_LIUKUVA_SUUNTA2` (5125).
Sources: pages/lam.md:50; pages/lam-en.md:49

## mn-19
Answer: Do not put any personal information (PII), such as a person's name or email address, in the header. If you want to be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Ohjeissa sanotaan vain, että otsikon kanssa kyselyjä voi tehdä huomattavasti enemmän kuin ilman sitä. Numeroidut rajat (esim. yleisrajoitus 60/min, MQTT 5/min) koskevat vain kyselyjä ilman otsikkoa.
Sources: pages/ohjeita.md:37-41,143-155; pages/ohjeita-en.md:44-48,137-156; _posts/2024-12-03-api-throttles-turned-on.md

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` (e.g. `Deprecation: true`) and `Sunset` (e.g. `Sunset: Tue,1 Nov 2022 00:00:00 GMT`). Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98; pages/ohjeita.md:82-95

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they say the data is free to use and needs no contract with Fintraffic. It is licensed under CC 4.0 BY, which allows commercial use as long as you credit the source.
Sources: pages/palvelun-esittely-en.md:44-52; pages/palvelun-esittely.md:44-51; pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. Ohjeissa ei kuvata OAuth-tunnuksia. Kehityskohteena mainitaan vain piilotettu "Käyttäjähallinta ja API-avaimet", ja Authorization-otsikkoa ei tueta kelikamerakuvien haussa (se aiheuttaa virheen 400). Sovellus tunnistetaan Digitraffic-User-otsikolla.
Sources: _developments/yleinen-digitraffic-user-management.md; pages/ohjeita.md:37-60,385-391

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication. Applications identify themselves with the Digitraffic-User header, and an Authorization header makes weathercam requests fail with 400. "User Management and API keys" appears only as a hidden development item.
Sources: pages/ohjeita-en.md:44-65,338-342; _developments/yleinen-digitraffic-user-management-en.md