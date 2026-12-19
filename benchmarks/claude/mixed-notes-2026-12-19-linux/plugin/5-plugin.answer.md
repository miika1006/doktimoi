## mn-01
Answer: 5 requests per minute, limited per IP address. The documents say you can make considerably more requests if you send the Digitraffic-User header.
Sources: pages/ohjeita.md:138-155

## mn-02
Answer: Kelikamerakuviin saa tehdä 60 kyselyä minuutissa IP-osoitetta kohden ilman Digitraffic-User-otsikkoa. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:138-155

## mn-03
Answer: HTTP error code `406`. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Vanha rajapintaversio on saatavilla vielä kuusi kuukautta uuden version julkaisusta, ja sen jälkeen se poistetaan. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-77; pages/ohjeita-en.md:69-80

## mn-05
Answer: 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years and were replaced by REST interfaces.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29.12.2017. These endpoints stopped providing current travel time data:
- Data stopped updating in `/api/v1/data/fluency-current`, `/api/v1/data/fluency-current/{id}`, `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`.
- History in `/api/v1/data/fluency-history/{id}` ended on 29.12.
- `/api/v1/data/free-flow-speeds` contains PKS free-flow speeds that have not been updated since 2010 and will not be updated. Its LAM point data continues to update.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:12-32

## mn-07
Answer: The update ran on 3.10.2017 from 10:24 to 11:02:
- Road (TIE): DPO-188, LAM station data also in Datex II format.
- Marine (MERI): DPO-196, a separate controller for the BETA APIs.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: GTFS-paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä. Paketteja on kolme: gtfs-all.zip (kaikki junat), gtfs-passenger.zip (matkustajajunat) ja gtfs-passenger-stops.zip (matkustajajunat ja vain todelliset pysähdykset).
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkerin alustyypit 80–89 muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-39

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500 (the `limit` field shows it), but it may change as the amount of data grows. To get the whole dataset, use the snapshot file that is generated every minute: append `/all` to the URL (for example `/api/charging-network/v1/locations/statuses/all`) or set `limit=ALL`. `?limit=ALL` returns an HTTP 302 redirect to the snapshot endpoint, so using `/all` directly is recommended. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:87-110

## mn-14
Answer: Port Call v1 -rajapintoihin (/api/port-call/v1/) ei tule enää uutta dataa 1.1.2027 alkaen, mutta historiatieto on vielä saatavissa. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: tiepuolen muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (/api/port-call/v1/), joihin ei tule uutta dataa 1.1.2027 jälkeen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: DATEX II 2.2.3 -rajapinnat poistuvat 13.4.2027. Niiden ilmoitettiin aiemmin poistuvan 20.10.2026, mutta poisto siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:20-25; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-18

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not put any personal information (PII) in it, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, for example `Trainguy/FoobarApp 1.0`. To be contacted about things like excessive request volumes, register your application on the Digitraffic website instead.
Sources: pages/ohjeita-en.md:36-42; pages/ohjeita-en.md:54-57

## mn-20
Answer: EI DOKUMENTOITU. Dokumenteissa ei anneta tarkkaa lukua otsikon kanssa; niissä sanotaan vain, että kyselyitä voi tehdä huomattavasti enemmän kuin taulukon rajat (esim. yleisrajoitus 60/min, MQTT 5/min), jotka koskevat kyselyitä ilman Digitraffic-User-otsikkoa.
Sources: pages/ohjeita.md:39-42; pages/ohjeita.md:138-155

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:69-98

## mn-21
Answer: There is no per-call price. Using Digitraffic data is free of charge and needs no contract with Fintraffic, but users must follow the open data terms of use (CC 4.0 BY licence with attribution).
Sources: pages/palvelun-esittely.md:45-51; pages/kayttoehdot.md:53-59

## mn-22
Answer: EI DOKUMENTOITU. Dokumenteissa ei kuvata OAuth-tunnuksia; niissä sanotaan vain, että Authorization-otsikkoa ei tueta kelikamerakuvien haussa (vastaus 400) ja että MQTT-viestejä voi kuunnella anonyymisti (tai tunnuksella digitraffic / digitrafficPassword).
Sources: pages/ohjeita.md:386-390; pages/afir.md:192-197

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; they only say that using the Authorization header in weathercam requests makes them fail with code 400, and that clients identify themselves with the Digitraffic-User header.
Sources: pages/ohjeita-en.md:338-342; pages/ohjeita-en.md:36-57