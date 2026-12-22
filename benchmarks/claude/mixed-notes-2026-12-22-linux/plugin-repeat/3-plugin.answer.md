## mn-01
Answer: 5 requests per minute per IP address. The limits in this table apply to requests sent without the Digitraffic-User header. You can make more requests when the header is set.
Sources: pages/ohjeita-en.md:137-156; pages/ohjeita.md:136-155

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden (Kelikamerakuvat). Taulukon rajat koskevat kyselyitä, joissa Digitraffic-User-otsikkoa ei ole mukana.
Sources: pages/ohjeita.md:136-155; pages/ohjeita-en.md:137-156

## mn-03
Answer: You get error code `406`. Compression is mandatory on all interfaces except weather camera images. To allow it, send the `Accept-Encoding: gzip` header (most libraries add it automatically).
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha rajapinta merkitään vanhentuneeksi ja on vielä saatavilla kuusi kuukautta, minkä jälkeen se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-77

## mn-05
Answer: On 31 August 2017 (31.8.2017). By then they had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:1-16

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29 December 2017. These endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}`: its history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: the PKS free-flow speeds there have not been updated since 2010 and will not be. The endpoint's LAM point data continues to update.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The update ran from 10:24 to 11:02. Road (TIE): DPO-188 made LAM station data available in DATEX II format as well. Marine (MERI): DPO-196 gave the BETA interfaces their own controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat sekä menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-597

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:599-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Arvolle 80 (Tankkeri). Alkuperäiset arvot 80–89 muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, as shown in the response's `limit` field. This may change in the future as the amount of data grows. Paging is cursor-based: add `?cursor=<nextCursor>` to get the next page.

To get the whole dataset at once, use a snapshot that is generated every minute. Either append `/all` to the URL (for example `/api/charging-network/v1/locations/statuses/all`) or set `limit=ALL`. `?limit=ALL` returns an HTTP 302 redirect to the snapshot endpoint, so calling the `/all` endpoint directly is recommended. The same applies to the DATEX II endpoints, for example `/datex2-3.6/all`.
Sources: pages/afir-en.md:48-110; pages/afir.md:46-107

## mn-14
Answer: 1.1.2027 alkaen /api/port-call/v1/ -rajapinnoista ei tule enää uutta dataa, mutta historiatieto on vielä saatavissa. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- **13.4.2027:** säätietojen v1-rajapinnat (paitsi ennusteiden v1-rajapinnat, jotka poistuivat jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat.
- **13.4.2027:** DATEX II 2.2.3 -rajapinnat. Ne siirrettiin samaan päivään; aiemmin ilmoitettu päivä oli 20.10.2026.
- **1.7.2027:** Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa enää 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:14-27; _posts/2026-11-13-port-call-v1.md:14-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettiin, että tiepuolen DATEX II 2.2.3 -rajapinnat poistuvat 20.10.2026. Myöhempi tiedote (27.10.2026) siirsi poiston samaan päivään liikennetiedotteiden v1-rajapintojen kanssa eli 13.4.2027.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. SSE-rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-22

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not put any personal information (PII) in it, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, for example `Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Dokumentit sanovat vain, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän kuin taulukon rajat (yleisrajoitus 60/min ilman otsikkoa), mutta lukua ei anneta.
Sources: pages/ohjeita.md:136-155; pages/ohjeita-en.md:137-156; pages/ohjeita.md:39-45

## mn-24
Answer: Deprecation notices are given through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:87-98; pages/ohjeita.md:78-95

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price. They say using the data is free of charge and needs no contract with Fintraffic, and that the CC 4.0 BY license allows commercial use as long as the source is credited.
Sources: pages/palvelun-esittely.md:45-51; pages/kayttoehdot-en.md:11-14

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnusten hakemista. Ne kertovat vain, että Authorization-otsikkoa ei tueta kelikamerakuvien haussa (vastaus 400) ja että MQTT:tä voi kuunnella anonyymisti, tai tarvittaessa tunnuksella digitraffic / digitrafficPassword. Käyttäjähallinta ja API-avaimet mainitaan vain piilotettuna kehityskohteena.
Sources: pages/ohjeita.md:386-390; pages/afir.md:192-197; _developments/yleinen-digitraffic-user-management.md:1-15

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer token authentication. They only say that using the Authorization header makes weathercam requests fail with code 400, and that applications identify themselves with the Digitraffic-User header.
Sources: pages/ohjeita-en.md:24-57; pages/ohjeita-en.md:338-342