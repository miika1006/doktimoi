## mn-01
Answer: Without the Digitraffic-User header, MQTT allows 5 requests per minute, counted per IP address. Setting the header lets you make more requests.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: Kelikamerakuviin saa tehdä 60 kyselyä minuutissa ilman Digitraffic-User-otsikkoa. Raja lasketaan IP-osoitteen mukaan. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:144-155

## mn-03
Answer: You get HTTP error code `406`. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Vanha versio on käytettävissä vielä kuusi kuukautta uuden version julkaisun jälkeen, ja sitten se poistetaan. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virhekorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:68-75; pages/ohjeita-en.md:71-80

## mn-05
Answer: The old SOAP interfaces reached end of life on 31 August 2017. They had provided road traffic data for almost 10 years. The documentation points to the new REST interfaces instead.
Sources: _posts/2017-08-31-old-api-eol.md:14-22

## mn-06
Answer: The capital region (PKS) travel time system was shut down on 29 December 2017. These endpoints were affected:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}`: its history ends on 29 December.
- `/api/v1/data/free-flow-speeds`: its PKS free-flow speeds have not updated since 2010 and will not update. The endpoint's LAM point data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The production applications were updated on 3 October 2017 between 10:24 and 11:02, with two changes:
- Road: DPO-188, LAM station data also available in Datex II format.
- Marine: DPO-196, a separate Controller for the BETA interfaces.
Sources: _posts/2017-10-03-release.md:1-24

## mn-08
Answer: GTFS-paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:578-596

## mn-09
Answer: Sijaintisyöte `gtfs-rt-locations` päivittyy 10 sekunnin välein. Muutostiedot `gtfs-rt-updates` (muutokset, ennusteet, toteumat, perumiset) päivittyvät minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit takes up six subsectors.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Tankkerin alkuperäiset arvot 80–89 muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40; pages/ais-kuvaus-en.md:26-38

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois AIS-aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, but it may change as the amount of data grows. Paging uses cursors: add `?cursor=<nextCursor>` to get the next page. To get the whole dataset at once, use the snapshot, which is generated every minute:
- Append `/all` to the URL, for example `/api/charging-network/v1/locations/statuses/all`, or
- Set `limit=ALL`, which returns an HTTP 302 redirect to the `/all` endpoint.

Using `/all` directly is recommended. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:45-110; pages/afir.md:45-107

## mn-14
Answer: Rajapintoihin `/api/port-call/v1/` ei tule enää uutta dataa 1.1.2027 alkaen, ja ne poistuvat käytöstä 1.7.2027. Historiatieto on saatavilla siihen asti. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- **13.4.2027:** säätietojen v1-rajapinnat (paitsi ennusteiden v1-rajapinnat, jotka poistuvat jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat.
- **13.4.2027:** DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: DATEX II 2.2.3 -rajapinnat poistuvat 13.4.2027. Alun perin poistoksi ilmoitettiin 20.10.2026, mutta se siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:23-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15-17

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa. Jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:41-50

## mn-19
Answer: Do not put any personally identifiable information in the header, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, for example `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Dokumentit antavat vain otsikottomien pyyntöjen rajat ja sanovat, että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän" tai käyttöä voi jatkaa entiseen tapaan; tarkkaa lukua ei kerrota.
Sources: pages/ohjeita.md:144-155; _posts/2024-12-03-api-throttles-turned-on.md:17-20

## mn-24
Answer: Deprecations are announced on the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation: true` and `Sunset: <date>`. Deprecated APIs and their sunset dates are listed on the Support → API changes page. New API versions are announced on the Digitraffic website and the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98

## mn-21
Answer: There is no per-call price: using the data is free and needs no contract with Fintraffic. Commercial use is allowed under the Creative Commons 4.0 BY licence, as long as you credit the source as the terms of use require.
Sources: pages/palvelun-esittely-en.md:46-52; pages/palvelun-esittely.md:44-50; pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. Dokumentit eivät kuvaa OAuth-tunnuksia; kehityslistalla on vain piilotettu kohta "Käyttäjähallinta ja API-avaimet", ja ohjeiden mukaan Authorization-otsikkoa ei tueta kelikamerakuvien haussa (se aiheuttaa virheen 400).
Sources: _developments/yleinen-digitraffic-user-management.md:1-15; pages/ohjeita.md:386-390

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; they mention only a hidden, planned "User Management and API keys" item and warn that an Authorization header makes weathercam requests fail with code 400.
Sources: _developments/yleinen-digitraffic-user-management-en.md:1-14; pages/ohjeita-en.md:338-342