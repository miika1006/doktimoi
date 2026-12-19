## mn-01
Answer: Without the Digitraffic-User header, MQTT allows at most 5 requests per minute, counted per IP address. Over the limit, the service returns error code 429. Adding the header raises the limit.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: Kelikamerakuviin saa tehdä ilman Digitraffic-User-otsikkoa enintään 60 kyselyä minuutissa, ja raja lasketaan IP-osoitteittain. Rajan ylittyessä palvelu palauttaa virhekoodin 429. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: You get error code 406. Compression (`Accept-Encoding: gzip`) is required on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Vanha versio on saatavilla vielä kuusi kuukautta uuden version julkaisun jälkeen. Sen jälkeen se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75; pages/ohjeita-en.md:67-80

## mn-05
Answer: They reached end of life on 31.8.2017. They had provided road traffic data for almost 10 years and were replaced by the new REST interfaces.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29.12.2017. These endpoints were affected:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}`: its history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: the PKS free-flow speeds have not been updated since 2010 and will not be updated. The endpoint's LAM station data continues to update.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:13-31

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02.
- Road: DPO-188, LAM station data also became available in Datex II format.
- Marine: DPO-196, BETA APIs got their own Controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneet junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:588-596

## mn-09
Answer: Sijaintisyöte (gtfs-rt-locations) päivitetään 10 sekunnin välein. Muutostiedot (gtfs-rt-updates: muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604; pages/rautatieliikenne-en.md:176-177

## mn-10
Answer: One Sm5 unit takes up six subsectors.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Tankkerit (alkuperäiset arvot 80–89) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:20-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size (`limit`) is currently fixed at 500, but it may change as the amount of data grows. Paging is cursor-based: you fetch the next page with `?cursor=<nextCursor>`. To get the whole dataset at once, use the snapshot file, which is generated every minute:
- Set `limit=ALL`. This returns an HTTP 302 redirect to the snapshot endpoint.
- Or append `/all` to the URL, for example `/api/charging-network/v1/locations/statuses/all`. Using the `/all` endpoint directly is recommended.

The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:46-110

## mn-14
Answer: 1.1.2027 alkaen `/api/port-call/v1/` -rajapintoihin ei tule enää uutta dataa. Rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on saatavilla siihen asti. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer: Vuonna 2027 poistuvat seuraavat:
- 13.4.2027: muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuvat jo 3.11.2026).
- 13.4.2027: kaikki liikennetiedotteiden v1-rajapinnat.
- 13.4.2027: DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:14-26; _posts/2026-11-13-port-call-v1.md:15-22

## mn-16
Answer: Ne poistuvat 13.4.2027. Alun perin poistumispäiväksi ilmoitettiin 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Korvaavat rajapinnat ovat DATEX II 3.5- ja 3.7-muodossa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:22-23,74-78; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-16

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-17

## mn-18
Answer: Anturi KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1, tunniste 5122. Yksikkö on km/h. (Suunnan 2 vastaava anturi on 5125.)
Sources: pages/lam.md:43-50

## mn-19
Answer: Do not put any personally identifiable information in it, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, for example `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Ohjeissa sanotaan vain, että taulukon rajat koskevat kyselyitä ilman Digitraffic-User-otsikkoa ja että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", mutta tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:37-41,136-155; pages/ohjeita-en.md:137-156; _posts/2024-12-03-api-throttles-turned-on.md

## mn-24
Answer: Deprecation notices go out through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price: they say using the data is free and needs no contract with Fintraffic, and the CC 4.0 BY licence allows commercial use as long as the source is credited.
Sources: pages/palvelun-esittely-en.md:46-52; pages/palvelun-esittely.md:45-51; pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. OAuth-tunnuksia ei kuvata. Ohjeiden mukaan käyttäjä tunnistetaan Digitraffic-User-otsikolla, ja "Käyttäjähallinta ja API-avaimet" mainitaan vain piilotettuna kehityskohteena.
Sources: pages/ohjeita.md:22-60; _developments/yleinen-digitraffic-user-management.md

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication: users identify themselves with the Digitraffic-User header, and "User Management and API keys" appears only as a hidden development item.
Sources: pages/ohjeita-en.md:22-65; _developments/yleinen-digitraffic-user-management-en.md:1-14