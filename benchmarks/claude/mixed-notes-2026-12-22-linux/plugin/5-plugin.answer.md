I've gathered the evidence for all the questions and am writing the final answers now.

## mn-01
Answer: Without the Digitraffic-User header you can make 5 MQTT requests per minute, limited per IP address. Sending the header allows more requests.
Sources: pages/ohjeita-en.md:137-155; pages/ohjeita.md:136-155

## mn-02
Answer: Ilman Digitraffic-User-otsikkoa kelikamerakuviin saa tehdä 60 kyselyä minuutissa, ja raja lasketaan IP-osoitteen mukaan. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: You get HTTP error code `406`. Compression is mandatory on all interfaces except weather camera images, so send the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Vanha rajapintaversio on saatavilla vielä kuusi kuukautta, kun uusi versio on julkaistu ja vanha merkitty vanhentuneeksi. Sen jälkeen se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-80

## mn-05
Answer: The old SOAP interfaces reached end of life on 31.8.2017. They had provided road traffic data for almost 10 years, and the data had also been available as open data since 2014.
Sources: _posts/2017-08-31-old-api-eol.md:12-22

## mn-06
Answer: The capital region travel time system stopped on 29.12.2017. After that:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}` history ends on 29.12.
- `/api/v1/data/free-flow-speeds` contains capital region free-flow speeds that have not been updated since 2010 and will not be updated. The LAM point data in this endpoint keeps updating.

Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02:
- Road (TIE): DPO-188, LAM station data is now also available in Datex II format.
- Marine (MERI): DPO-196, BETA APIs got their own Controller.

Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: GTFS-paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä. Paketit ovat gtfs-all.zip (kaikki junat), gtfs-passenger.zip (matkustajajunat) ja gtfs-passenger-stops.zip (matkustajajunat ja vain pysähdykset, joissa juna oikeasti pysähtyy).
Sources: pages/rautatieliikenne.md:578-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:596-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkeri-alustyypit (alkuperäiset arvot 80–89) muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois AIS-aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size is currently fixed at 500 (shown in the `limit` field), but it may change as the amount of data grows. To get the whole dataset at once, use the snapshot, which is generated every minute: either set `limit=ALL` or append `/all` to the URL. This also works for the Datex II endpoints. A request with `?limit=ALL` returns an HTTP 302 redirect to the snapshot endpoint (e.g. `/api/charging-network/v1/locations/statuses/all`), and calling the snapshot endpoint directly is recommended.
Sources: pages/afir-en.md:60-100; pages/afir.md:104-106

## mn-14
Answer: Port Call v1 -rajapintoihin (`/api/port-call/v1/`) ei tule enää uutta dataa 1.1.2027 alkaen. Rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa siihen asti. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen. Vuonna 2026 v2:ssa on vain pilottiorganisaatioiden dataa, ja varsinainen tuotantokäyttö alkaa 1.1.2027.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: muut säätietojen v1-rajapinnat (eli muut kuin 3.11.2026 poistuneet ennusteiden v1-rajapinnat) ja kaikki liikennetiedotteiden v1-rajapinnat.
- 13.4.2027: tiepuolen DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.

Sources: _posts/2026-10-27-road-deprecated-apis.md:1-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: DATEX II 2.2.3 -rajapinnat poistuvat 13.4.2027. Alun perin ilmoitettu poistopäivä oli 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:20-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h), antaa keskinopeuden viimeiseltä viideltä minuutilta suunnassa 1. Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not put any personally identifiable information in it, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, for example `Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:22-55

## mn-20
Answer: NOT DOCUMENTED. Dokumentaatio antaa raja-arvot vain kyselyille ilman otsikkoa (esim. yleisrajoitus 60/min, MQTT 5/min) ja kertoo, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän, mutta tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:136-155; pages/ohjeita-en.md:137-155

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:69-98; pages/ohjeita.md:82-95

## mn-21
Answer: NOT DOCUMENTED. The documents give no price per API call; they say using Digitraffic data is free of charge and needs no contract with Fintraffic, but users must follow the open data terms of use (CC BY 4.0).
Sources: pages/palvelun-esittely.md:45-51; pages/rautatieliikenne.md:2798-2805

## mn-22
Answer: NOT DOCUMENTED. Dokumentaatiossa ei kuvata OAuth-tunnusta. Ohjeissa käyttäjä tunnistetaan Digitraffic-User-otsikolla, MQTT:tä voi kuunnella anonyymisti (tarvittaessa tunnuksella digitraffic / digitrafficPassword), ja Authorization-otsikkoa ei pidä käyttää kelikamerakuvien haussa, koska pyyntö palauttaa silloin virheen 400.
Sources: pages/ohjeita.md:37-60; pages/ohjeita.md:386-390; pages/afir.md:192-197

## mn-23
Answer: NOT DOCUMENTED. The documents do not describe bearer tokens. Users identify themselves with the `Digitraffic-User` header, and sending an `Authorization` header with weathercam requests makes them fail with code 400.
Sources: pages/ohjeita-en.md:22-65; pages/ohjeita-en.md:338-342