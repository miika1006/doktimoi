## mn-01
Answer: Without the Digitraffic-User header you can make 5 requests per minute to MQTT, counted per IP address. You can make more requests if you set the header.
Sources: pages/ohjeita-en.md:137-160

## mn-02
Answer: Kelikamerakuviin saa tehdä 60 kyselyä minuutissa IP-osoitetta kohden ilman Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: You get error code `406`. Compression is mandatory on all interfaces except weather camera images, so you need to send the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Vanha rajapintaversio on saatavilla vielä kuusi kuukautta uuden version julkaisun jälkeen, ja sitten se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-83; pages/ohjeita-en.md:69-80

## mn-05
Answer: Digitraffic's old SOAP interfaces reached end of life on 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:1-18

## mn-06
Answer: The capital region (PKS) travel time system stopped on 29 December 2017. These endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}` history ends on 29.12.
- `/api/v1/data/free-flow-speeds` contains PKS free-flow speeds, which have not been updated since 2010 and will not be. Its TMS (LAM) point data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The update ran on 3.10.2017 from 10:24 to 11:02 and had two changes:
- Road: DPO-188, TMS (LAM) station data is also provided in Datex II format.
- Marine: DPO-196, BETA APIs got their own controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: GTFS-paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: Sijaintisyöte `gtfs-rt-locations` päivitetään 10 sekunnin välein. Muutostiedot `gtfs-rt-updates` (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkerityypit (alkuperäinen arvo 80–89) muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size (`limit` field) is currently fixed at 500, but it may change as the amount of data grows. Pagination is cursor-based: you follow `nextCursor` until it is null or missing.

To get the whole dataset at once, use the snapshot file, which is generated every minute. Either append `/all` to the URL (for example `/api/charging-network/v1/locations/statuses/all`) or set `limit=ALL`. A `limit=ALL` request returns an HTTP 302 redirect to the snapshot endpoint, so using the snapshot endpoint directly is recommended. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:48-110; pages/afir.md:102-107

## mn-14
Answer: 1.1.2027 alkaen /api/port-call/v1/ -rajapinnoista ei tule enää uutta dataa, mutta historiatieto on vielä saatavissa. Rajapinnat poistuvat käytöstä 1.7.2027.
Sources: _posts/2026-11-13-port-call-v1.md:1-22; _posts/2026-11-13-port-call-v1-en.md:17-22

## mn-15
Answer:
- 13.4.2027: säätietojen v1-rajapinnat (paitsi ennusteiden v1-rajapinnat, jotka poistuivat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: /api/port-call/v1/ -rajapinnat. Niihin ei tule uutta dataa 1.1.2027 jälkeen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:14-28; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: DATEX II 2.2.3 -rajapinnat poistuvat 13.4.2027. Niiden piti alun perin poistua 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17; _posts/2026-08-18-road-datex2-3-7.md:27-33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi, ja `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026. Rajapinta ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1, yksikkö km/h. Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Don't put any personally identifiable information in the header, such as a person's name or email address. If you want several apps identified as yours, use a nickname, for example `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-38; pages/ohjeita-en.md:54-57

## mn-20
Answer: NOT DOCUMENTED. Dokumenteissa sanotaan vain, että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän" kuin ilman sitä (ilman otsikkoa esim. yleisraja on 60/min ja MQTT 5/min IP-osoitetta kohden), ja rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155; pages/ohjeita.md:39-45

## mn-24
Answer: Deprecation notices are given through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset` with the planned removal date, for example `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:69-98; pages/tukikanavat-en.md:18-21

## mn-21
Answer: NOT DOCUMENTED. The terms of service say the open data is licensed under Creative Commons 4.0 BY, which allows commercial use as long as you credit the source; no per-call price is mentioned.
Sources: pages/kayttoehdot-en.md:1-14; pages/ilmoita-oma-sovellus-en.md:18-30

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei mainita OAuth-tunnuksia. Niissä neuvotaan käyttämään Digitraffic-User-otsikkoa, ja MQTT-viestejä voi kuunnella anonyymisti (tarvittaessa tunnus digitraffic / salasana digitrafficPassword).
Sources: pages/ohjeita.md:24-60; pages/afir.md:192-197

## mn-23
Answer: NOT DOCUMENTED. The documents don't describe bearer tokens or any token-based authentication; they only warn that an Authorization header makes weathercam requests fail with code 400, and they recommend the Digitraffic-User header for identifying your app.
Sources: pages/ohjeita-en.md:338-342; pages/ohjeita-en.md:22-52