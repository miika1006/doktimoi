## mn-01
Answer: 5 requests per minute, counted per IP address. This limit applies only to requests without the Digitraffic-User header. With the header you can make more requests. If you go over the limit, the service returns error code 429.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Rajoitus koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa koodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: Error code 406. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images. A 2020 notice said that, after a period of throttling, requests without compression would be rejected from 2.6.2020.
Sources: pages/ohjeita-en.md:117-125; _posts/2020-04-30-release-en.md:14-26

## mn-04
Answer: Kuusi kuukautta uuden version julkaisusta. Sen jälkeen vanha versio poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75

## mn-05
Answer: On 31.8.2017 (31 August 2017). The old interfaces had provided road traffic data for almost 10 years, and the new REST APIs replaced them.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The system was shut down on 29.12.2017. These endpoints stopped updating:
- `/api/v1/data/fluency-current`
- `/api/v1/data/fluency-current/{id}`
- `/api/v1/data/fluency-history-previous-day`
- `/api/v1/data/fluency-history-previous-day/{id}`

The history in `/api/v1/data/fluency-history/{id}` ends on 29.12. In `/api/v1/data/free-flow-speeds`, the capital region free-flow speeds have not been updated since 2010 and will not be, but its LAM point data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production update ran from 10:24 to 11:02. Road (TIE): DPO-188, LAM station data also in Datex II format. Marine (MERI): DPO-196, a separate Controller for BETA APIs.
Sources: _posts/2017-10-03-release.md:1-30

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä. Paketteja on kolme:
- gtfs-all.zip: kaikki junat
- gtfs-passenger.zip: matkustajajunat
- gtfs-passenger-stops.zip: matkustajajunat ja vain todelliset pysähdykset
Sources: pages/rautatieliikenne.md:578-605

## mn-09
Answer: Sijaintisyöte gtfs-rt-locations päivitetään 10 sekunnin välein. Muutostietosyöte gtfs-rt-updates päivitetään minuutin välein, ja se sisältää muutostiedot, ennusteet, toteumat ja perumiset. Syötteet ovat protobuf-muodossa, ja niitä vastaava GTFS-paketti on gtfs-passenger-stops.zip.
Sources: pages/rautatieliikenne.md:598-611

## mn-10
Answer: One Sm5 unit is the size of six subsectors. For comparison, Sm1, Sm2 and Sm4 units are four subsectors, and IC, P and S carriages are one.
Sources: pages/pysahdyssektorit-en.md:13-21

## mn-11
Answer: Tankkerit (alkuperäiset arvot 80–89) muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:19-24

## mn-13
Answer: The page size (`limit`) is currently fixed at 500, though it may change as the data grows. There are two ways to get the whole dataset at once:
- Set `limit=ALL`. This returns an HTTP 302 redirect to the snapshot endpoint.
- Append `/all` to the URL, for example `/api/charging-network/v1/locations/statuses/all`. The docs recommend calling the snapshot endpoint directly.

The snapshot is generated every minute, and the same applies to the Datex II endpoints. When `nextCursor` is null or missing, there are no more pages.
Sources: pages/afir-en.md:80-105

## mn-14
Answer: /api/port-call/v1/ -rajapinnoista ei tule uutta dataa 1.1.2027 alkaen, ja ne poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavilla. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen, ja varsinainen tuotantokäyttö alkaa 1.1.2027.
Sources: _posts/2026-11-13-port-call-v1.md:13-21

## mn-15
Answer:
- 13.4.2027: säätietojen v1-rajapinnat (muut kuin jo 3.11.2026 poistetut ennusterajapinnat), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (/api/port-call/v1/).
Sources: _posts/2026-10-27-road-deprecated-apis.md:13-24; _posts/2026-11-13-port-call-v1.md:18-21

## mn-16
Answer: 13.4.2027. Aiemmin poistopäiväksi ilmoitettiin 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Korvaavat rajapinnat ovat DATEX II 3.5- ja 3.7-muodossa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:20-24, 75-78; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:12-14

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkittiin poistuvaksi 27.10.2026, koska SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta ei enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-21

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:44-50

## mn-19
Answer: Don't put any personal information (PII) in the header, such as a person's name or email address. The header should name the user party and/or application. If you own several apps, use a nickname, for example `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Ohjeiden mukaan otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", mutta numeerista rajaa ei kerrota; taulukon rajat koskevat vain kyselyitä ilman otsikkoa.
Sources: pages/ohjeita.md:136-155; pages/ohjeita-en.md:137-156; _posts/2024-12-03-api-throttles-turned-on.md:13-17

## mn-24
Answer: There are three channels:
- Deprecation notices are given through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.

New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups. You can also subscribe to status updates via ATOM.
Sources: pages/ohjeita-en.md:82-105

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they only say the data is licensed under CC 4.0 BY, which allows commercial use as long as the source is credited.
Sources: pages/kayttoehdot-en.md:1-50; pages/kayttoehdot.md:13-16

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnuksen hakua; ne kertovat vain, ettei Digitraffic tue Authorization-otsikkoa kelikamerakuvien haussa (se aiheuttaa koodin 400), ja käyttäjähallinta ja API-avaimet on mainittu vain piilotettuna kehityskohteena.
Sources: pages/ohjeita.md:386-390; _developments/yleinen-digitraffic-user-management-en.md:1-14

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer token process; they only say that using the Authorization header makes weathercam requests fail with code 400, and user management with API keys appears only as a hidden planned development.
Sources: pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14

I broke the content-search rule once: I used `grep` to find the GTFS lines in `pages/rautatieliikenne.md`. After that I read the passage with `sed`, and the mn-08 and mn-09 answers come from that read.