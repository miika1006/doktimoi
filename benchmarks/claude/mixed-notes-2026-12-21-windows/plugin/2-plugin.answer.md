## mn-01
Answer: Without the Digitraffic-User header, MQTT allows 5 requests per minute per IP address. Sending the header raises the limit. If you go over the limit, the service returns error code `429`.
Sources: pages/ohjeita-en.md:139-156

## mn-02
Answer: Kelikamerakuviin saa tehdä 60 kyselyä minuutissa IP-osoitetta kohden ilman Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:138-155

## mn-03
Answer: You get error code `406`. Compression is mandatory on all interfaces except weather camera images. Enable it with the `Accept-Encoding: gzip` header; most libraries add this header automatically.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Vanha versio on käytettävissä vielä kuusi kuukautta uuden version julkaisun jälkeen, ja sitten se poistetaan palvelusta. Uusi rajapinta julkaistaan ensin betana. Kun uusi versio julkaistaan, vanha merkitään poistuvaksi (deprecated). Tämän kuuden kuukauden aikana poistuvan rajapinnan tietoturva- ja virhekorjaukset harkitaan tapauskohtaisesti.
Sources: pages/ohjeita-en.md:67-80

## mn-05
Answer: The old SOAP interfaces reached end of life on 31.8.2017. They had served road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:12-22

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29.12.2017. These endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`: data stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`: data stopped updating.
- `/api/v1/data/fluency-history/{id}`: history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: the PKS free-flow speeds have not updated since 2010 and will not update in future. The endpoint's TMS (LAM) point data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The update ran on 3.10.2017 from 10:24 to 11:02. There were two changes:
- Road: DPO-188, TMS (LAM) station data is also available in Datex II format.
- Marine: DPO-196, BETA APIs got their own controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Englanninkielisen sivun mukaan paketit ovat valmiina viimeistään klo 7:00. Paketti sisältää kaikki tulevaisuuden junat ja menneet junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:578-597; pages/rautatieliikenne-en.md:160-166

## mn-09
Answer: Sijaintisyöte gtfs-rt-locations päivitetään 10 sekunnin välein. Muutostiedot gtfs-rt-updates päivitetään minuutin välein; ne sisältävät muutokset, ennusteet, toteumat ja perumiset.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit takes up six subsectors.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Tankkerin alkuperäiset arvot 80–89 muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois AIS-aineistosta.
Sources: pages/ais-kuvaus.md:24-25; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size is currently fixed at 500 (the `limit` field in the response), but it may change as the amount of data grows. Fetch the next page with `nextCursor`; when it is null or missing, there are no more pages. To get the whole dataset at once, use the snapshot, which is generated every minute: append `/all` to the URL or set `limit=ALL`. `?limit=ALL` returns an HTTP 302 redirect to the snapshot endpoint, for example `/api/charging-network/v1/locations/statuses/all`. Using the `/all` address directly is recommended. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:60-100; pages/afir.md:92-107

## mn-14
Answer: 1.1.2027 alkaen `/api/port-call/v1/`-rajapinnoista ei tule enää uutta dataa; historiatieto on silti vielä saatavissa. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen. V2:n varsinainen tuotantokäyttö alkaa 1.1.2027.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: muut säätietojen v1-rajapinnat (v1-ennusterajapinnat poistuvat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat ja DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 jälkeen.
Sources: _posts/2026-10-27-road-deprecated-apis-en.md:18-28; _posts/2026-10-27-road-deprecated-apis.md:18-22; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: DATEX II 2.2.3 -rajapinnat poistuvat 13.4.2027. Aiemmin poistopäiväksi oli ilmoitettu 20.10.2026, mutta poisto siirrettiin samaan päivään kuin liikennetiedotteiden v1-rajapintojen poisto.
Sources: _posts/2026-10-27-road-deprecated-apis-en.md:18-28

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements`-rajapinta merkitään poistuvaksi 27.10.2026, eikä se enää saa uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life-en.md:1-23

## mn-18
Answer: Anturi on KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1. Se jaetaan LAM-tietojen Datex II -muotoisessa rajapinnassa.
Sources: pages/tieliikenne.md:261-269

## mn-19
Answer: Do not put any personal information (PII) in the header, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, for example `Trainguy/FoobarApp 1.0`. To be contacted about things like excessive request amounts, sign up your application on the Digitraffic website instead.
Sources: pages/ohjeita-en.md:24-60

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän; rajoitustaulukon luvut (esim. yleisraja 60/min) koskevat kyselyitä ilman otsikkoa.
Sources: pages/ohjeita.md:138-155; pages/ohjeita-en.md:139-156

## mn-24
Answer: Deprecation notices are given through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups. You can subscribe to status updates via ATOM.
Sources: pages/ohjeita-en.md:67-104

## mn-21
Answer: NOT DOCUMENTED. The documents don't give a per-call price; they say using the data is free of charge and needs no agreement with Fintraffic, and the CC 4.0 BY license allows commercial use as long as the source is credited.
Sources: pages/palvelun-esittely.md:45-51; pages/kayttoehdot-en.md:1-14

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnuksia. Ne kertovat vain, että MQTT-viestejä voi kuunnella anonyymisti (tarvittaessa tunnuksella digitraffic / digitrafficPassword) ja että Authorization-otsikko saa kelikamerapyynnöt epäonnistumaan koodilla 400.
Sources: pages/afir.md:192-197; pages/ohjeita-en.md:338-342

## mn-23
Answer: NOT DOCUMENTED. The documents don't describe bearer tokens; they say only that using the Authorization header makes weathercam requests fail with code 400, and that MQTT can be used anonymously.
Sources: pages/ohjeita-en.md:338-342; pages/afir.md:192-197