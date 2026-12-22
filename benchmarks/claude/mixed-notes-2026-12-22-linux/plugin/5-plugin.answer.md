## mn-01
Answer: Without the Digitraffic-User header, MQTT allows 5 requests per minute, limited per IP address. If you exceed the limit, the service returns error code 429. Setting the header lets you make more requests.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: Ilman Digitraffic-User-otsikkoa kelikamerakuviin saa tehdä 60 kyselyä minuutissa IP-osoitetta kohden. Jos raja ylittyy, palvelu palauttaa virhekoodin 429. Otsikon kanssa kyselyjä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: You get error code `406`. Compression is mandatory on all interfaces except weather camera images. To allow it, include the `Accept-Encoding: gzip` header in your request.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Kun uusi versio julkaistaan, vanha versio merkitään vanhentuneeksi. Se on saatavilla vielä kuusi kuukautta, minkä jälkeen se poistetaan palvelusta. Tänä aikana tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-77; pages/ohjeita-en.md:69-80

## mn-05
Answer: The old SOAP interfaces reached end of life on 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years, and the data had also been open data since 2014.
Sources: _posts/2017-08-31-old-api-eol.md:1-16

## mn-06
Answer: The system was shut down on 29 December 2017. These endpoints were affected:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`: data stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`: data stopped updating.
- `/api/v1/data/fluency-history/{id}`: history ends on 29 December 2017.
- `/api/v1/data/free-flow-speeds`: its capital region free-flow speeds have not been updated since 2010 and will not be updated. The LAM points in this endpoint continue to update.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02.
- Road (TIE): DPO-188 – LAM station data also became available in Datex II format.
- Marine (MERI): DPO-196 – BETA APIs got their own controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevat junat ja menneet junat viimeisen seitsemän päivän ajalta.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: Sijaintisyöte gtfs-rt-locations päivitetään 10 sekunnin välein. Muutostiedot gtfs-rt-updates (muutokset, ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:601-604

## mn-10
Answer: One Sm5 unit takes up six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkerit (alkuperäiset arvot 80–89) muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, but it may change as the amount of data grows. It is shown in the response's `limit` field. Paging is cursor-based: pass `?cursor=<nextCursor>` to get the next page.

To get the whole dataset at once, use the snapshot, which is generated every minute:
- Append `/all` to the URL, for example `/api/charging-network/v1/locations/statuses/all`, or
- Set `limit=ALL`. This returns an HTTP 302 redirect to the snapshot endpoint, so using `/all` directly is recommended.

The same applies to the Datex II endpoints, for example `.../statuses/datex2-3.6/all`.
Sources: pages/afir-en.md:48-110; pages/afir.md:45-106

## mn-14
Answer: Rajapinnoista `/api/port-call/v1/` ei tule uutta dataa 1.1.2027 alkaen, ja ne poistuvat käytöstä 1.7.2027. Historiatieto on edelleen saatavilla. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen. V2:n varsinainen tuotantokäyttö alkaa 1.1.2027.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat.
- 13.4.2027: DATEX II 2.2.3 -rajapinnat. Poistoa siirrettiin aiemmin ilmoitetusta 20.10.2026:sta.
- 1.7.2027: Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:14-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: Tiepuolen DATEX II 2.2.3 -rajapinnat poistuvat 13.4.2027, samana päivänä kuin liikennetiedotteiden v1-rajapinnat. Alun perin poistopäiväksi ilmoitettiin 20.10.2026, mutta 27.10.2026 julkaistu tiedote siirsi sitä.
Sources: _posts/2026-10-27-road-deprecated-apis.md:23-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-18

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not put any personal information in the header, such as a person's name or email address. If you have several applications you want linked to you, use a nickname instead, for example `Junamies/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:54-57; pages/ohjeita.md:47-52

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain, että taulukon rajat (esim. yleisrajoitus 60/min ja MQTT 5/min) koskevat kyselyjä ilman otsikkoa ja että otsikon kanssa kyselyjä voi tehdä "huomattavasti enemmän"; tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:37-45, 136-155; pages/ohjeita-en.md:137-156

## mn-24
Answer: Users are told about deprecations in three ways:
- Notices are given through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.

New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98; pages/ohjeita.md:78-95

## mn-21
Answer: NOT DOCUMENTED. The documents do not give a per-call price; they say using Digitraffic data is free of charge and needs no agreement with Fintraffic, but users must follow the open data terms of use (CC 4.0 BY attribution).
Sources: pages/palvelun-esittely.md:45-51; pages/kayttoehdot.md:53-59

## mn-22
Answer: NOT DOCUMENTED. Dokumentit eivät kuvaa OAuth-tunnusten hakua; ne ohjaavat tunnistamaan sovelluksen Digitraffic-User-otsikolla ja kertovat, ettei Authorization-otsikkoa tueta kelikamerakuvien haussa (pyyntö saa vastauksen 400), sekä että MQTT:tä voi kuunnella anonyymisti.
Sources: pages/ohjeita.md:37-45, 386-390; pages/afir.md:192-197

## mn-23
Answer: NOT DOCUMENTED. The documents do not describe bearer tokens; they say to identify your application with the Digitraffic-User header and warn that using an Authorization header makes weathercam requests fail with code 400.
Sources: pages/ohjeita-en.md:44-57, 338-342