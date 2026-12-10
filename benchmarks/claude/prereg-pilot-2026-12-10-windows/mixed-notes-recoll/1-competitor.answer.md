## mn-01
Answer: 5 requests per minute, limited per IP address. This limit applies to requests without the Digitraffic-User header; with the header you can make more requests.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa; otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:143-155

## mn-03
Answer: HTTP `406`. Compression is mandatory on all interfaces except weather camera images. Enable it with the `Accept-Encoding: gzip` header; most libraries add this header automatically.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kuusi kuukautta uuden version julkaisun jälkeen. Sen jälkeen vanha versio poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:67-75; pages/ohjeita-en.md:71-80

## mn-05
Answer: 31 August 2017 (31.8.2017). The old SOAP interfaces had provided road traffic data for almost 10 years, and since 2014 the data was also available as open data. The new REST APIs replaced them.
Sources: _posts/2017-08-31-old-api-eol.md:14-20

## mn-06
Answer: The capital region (PKS) travel time system stopped on 29.12.2017. These endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}` history ends on 29.12.
- `/api/v1/data/free-flow-speeds` contains PKS free-flow speeds, which have not updated since 2010 and will not update. The endpoint's LAM-point data keeps updating.

An extra production deployment was scheduled for 28.12.2017 between 12:00 and 13:00.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02.
- Road: DPO-188, LAM station data also in DATEX II format.
- Marine: DPO-196, a separate Controller for the BETA APIs.

The rail page also lists 03.10.2017 for "Junien GPS-sijainnit" (train GPS locations).
Sources: _posts/2017-10-03-release.md:1-26; pages/rautatieliikenne.md (recoll snippet at extracted-text line 204)

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä. Englanninkielinen sivu kertoo lisäksi, että paketit ovat valmiina viimeistään klo 7:00, ja kuvaa sisällöksi "all current and future trains".
Sources: pages/rautatieliikenne.md:590-596; pages/rautatieliikenne-en.md:160-170

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein. Englanninkielinen sivu sanoo yleisesti, että reaaliaikasyöte päivittyy 10 sekunnin välein. Reaaliaikasyötettä vastaava paketti on gtfs-passenger-stops.zip.
Sources: pages/rautatieliikenne.md:598-604; pages/rautatieliikenne-en.md:176-177

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Tankkerit (alkuperäinen arvo 80–89) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus-en.md:26-38

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) suodatetaan pois AIS-viesteistä.
Sources: pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, shown in the `limit` field, but it may change as the amount of data grows. Paging is cursor-based: add `?cursor=<nextCursor>` to get the next page. When `nextCursor` is null or missing, there are no more pages.

To get the whole dataset at once, use the snapshot file, which is generated every minute:
- Append `/all` to the URL, for example `/api/charging-network/v1/locations/statuses/all`, or
- Set `limit=ALL`. This returns an HTTP 302 redirect to the `/all` snapshot endpoint, so using `/all` directly is recommended.

The same applies to the DATEX II endpoints, for example `.../statuses/datex2-3.6/all`.
Sources: pages/afir-en.md:46-110

## mn-14
Answer: 1.1.2027 alkaen /api/port-call/v1/ -rajapinnoista ei tule enää uutta dataa, mutta historiatieto on vielä saatavilla. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen. Vuonna 2026 v2:een tulee vain pilottiorganisaatioiden dataa, ja varsinainen tuotantokäyttö alkaa 1.1.2027.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer:
- **13.4.2027:** ennusteita lukuun ottamatta muut säätietojen v1-rajapinnat, kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat. DATEX II 2.2.3:n poisto siirtyi tähän päivään aiemmin ilmoitetusta 20.10.2026:sta.
- **1.7.2027:** Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa 1.1.2027 alkaen.

Sääennusteiden v1-rajapinnat poistuivat jo 3.11.2026.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-24; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin poiston ilmoitettiin tapahtuvan 20.10.2026, mutta se siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Korvaavat rajapinnat ovat DATEX II 3.5- ja 3.7-muodossa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:23-24, 77-79; _posts/2026-08-18-road-datex2-3-7.md (recoll snippet at extracted-text line 22)

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkittiin poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:41-50

## mn-19
Answer: Do not put any personally identifiable information in it, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, for example `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-38, 54-57

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän, ja taulukon rajat (esim. yleisrajoitus 60/min) koskevat kyselyitä ilman otsikkoa.
Sources: pages/ohjeita.md:143-155; pages/ohjeita-en.md:144-156; _posts/2024-12-03-api-throttles-turned-on-en.md:16-21

## mn-24
Answer: Three ways:
- Deprecation notices go out through the Digitraffic status service (status.digitraffic.fi), which also has an ATOM feed.
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.

New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98; pages/tukikanavat-en.md:18-21

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; the open data is licensed under CC 4.0 BY and may be used commercially as long as the source is credited.
Sources: pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. Dokumentit eivät kuvaa OAuth-tunnusta; ne neuvovat tunnistautumaan Digitraffic-User-otsikolla, sanovat ettei Authorization-otsikkoa tueta kelikamerakuvien haussa (vastaus 400) ja että MQTT:tä voi kuunnella anonyymisti.
Sources: pages/ohjeita.md:37-45, 386-390; pages/afir-en.md:190-195

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer token; they identify users with the Digitraffic-User header, and using the Authorization header makes weathercam requests fail with 400.
Sources: pages/ohjeita-en.md:44-52, 338-342