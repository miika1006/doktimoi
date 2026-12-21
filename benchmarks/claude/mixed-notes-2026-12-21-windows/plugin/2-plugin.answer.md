## mn-01
Answer: 5 requests per minute, limited per IP address. The documents also say you can make considerably more requests when the Digitraffic-User header is included.
Sources: pages/ohjeita.md:136-157

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-157

## mn-03
Answer: HTTP error code `406`. Compression is mandatory on all interfaces except weather camera images; you enable it with the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:119-125; pages/ohjeita.md:115-122

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi ja poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti. Esimerkiksi talvimerenkulun v1-rajapinta palveli v2:n julkaisun jälkeen vain marraskuun loppuun, eikä sen data enää päivittynyt.
Sources: pages/ohjeita.md:62-77; _posts/2025-11-05-winter-navigation-v2.md:14-16

## mn-05
Answer: 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years and have been replaced by REST interfaces.
Sources: _posts/2017-08-31-old-api-eol.md:12-22

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29.12.2017:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}` history ends on 29.12.
- `/api/v1/data/free-flow-speeds` still contains PKS free-flow speeds, but those have not updated since 2010 and will not update again. The endpoint's LAM station data keeps updating.

Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The update ran on 3.10.2017 from 10:24 to 11:02:
- Road (TIE): DPO-188, LAM station data is also provided in DATEX II format.
- Marine (MERI): DPO-196, BETA APIs got their own Controller.

Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Arvoon 80. Alkuperäiset arvot 80–89 (Tankkeri) muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size (`limit`) is currently fixed at 500, but it may change as the data grows. Pagination is cursor-based with `?cursor=<nextCursor>`. To get the whole dataset, set `limit=ALL` or append `/all` to the URL; this returns a snapshot file generated every minute. A `?limit=ALL` request returns an HTTP 302 redirect to `/api/charging-network/v1/locations/statuses/all`, and the documents recommend calling that snapshot endpoint directly. The same applies to the DATEX II endpoints.
Sources: pages/afir-en.md:46-100

## mn-14
Answer: /api/port-call/v1/ -rajapinnoista ei tule uutta dataa 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:14-22

## mn-15
Answer:
- **13.4.2027:** muut säätietojen v1-rajapinnat (eli muut kuin ennusteiden v1-rajapinnat, jotka poistuvat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä tiepuolen DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa 1.1.2027 alkaen.

Sources: _posts/2026-10-27-road-deprecated-apis.md:1-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettiin 20.10.2026, mutta poisto siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Suunnitteilla on tuki versioille 3.7 ja 4.0.
Sources: _posts/2026-10-27-road-deprecated-apis.md:20-27; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä rajapinta enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-22

## mn-18
Answer: Laskennallinen anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastine on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not put any personal data, such as your name or email address, in the header. The header should identify the user organisation and/or the application. If you want several applications linked to you, use a nickname, e.g. `Junamies/FoobarApp 1.0`.
Sources: pages/ohjeita.md:37-53

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain, että taulukon rajat (esim. yleisraja 60/min, MQTT 5/min) koskevat kyselyitä ilman Digitraffic-User-otsikkoa ja että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", mutta tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:37-41, 136-157

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset` with the planned removal date, e.g. `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the page Support → API changes. New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:87-98; pages/ohjeita.md:79-95

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they say the open data is licensed under Creative Commons 4.0 BY, which allows commercial use as long as you credit the source.
Sources: pages/kayttoehdot-en.md:1-14; pages/rautatieliikenne.md:2798-2805

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei ole OAuth-ohjetta: MQTT-viestejä voi kuunnella anonyymisti (tarvittaessa tunnuksella digitraffic / digitrafficPassword), käyttäjähallinta ja API-avaimet mainitaan vain piilotettuna kehityskohteena, ja kelikamerapyynnöt epäonnistuvat koodilla 400, jos niissä käytetään Authorization-otsikkoa.
Sources: pages/afir.md:192-197; _developments/yleinen-digitraffic-user-management-en.md:1-14; pages/ohjeita-en.md:338-342

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; they recommend the Digitraffic-User header instead, mention user management and API keys only as a hidden development item, and say weathercam requests fail with code 400 if they use the Authorization header.
Sources: pages/ohjeita.md:37-41; _developments/yleinen-digitraffic-user-management-en.md:1-14; pages/ohjeita-en.md:338-342