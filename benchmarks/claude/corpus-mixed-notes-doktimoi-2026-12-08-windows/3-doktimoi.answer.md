## mn-01
Answer: 5 requests per minute per IP address. The limits in that table apply only to requests sent without the Digitraffic-User header. Going over the limit returns error 429.
Sources: pages/ohjeita-en.md:137-156; pages/ohjeita.md:136-155

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: HTTP 406. Compression (`Accept-Encoding: gzip`) is required on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-135

## mn-04
Answer: Vanha rajapintaversio on saatavilla vielä kuusi kuukautta uuden version julkaisun jälkeen, ja sen jälkeen se poistetaan. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-95; pages/ohjeita-en.md:67-98

## mn-05
Answer: 31 August 2017 (31.8.2017). They were replaced by the new REST interfaces.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The capital region (PKS) travel time system stopped on 29.12.2017. These endpoints stopped updating: `/api/v1/data/fluency-current`, `/api/v1/data/fluency-current/{id}`, `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`. The history in `/api/v1/data/fluency-history/{id}` ends on 29.12. In `/api/v1/data/free-flow-speeds`, the PKS free-flow speeds have not been updated since 2010 and will not be updated, but that endpoint's LAM point data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production applications were updated on 3.10.2017 from 10:24 to 11:02. Road: DPO-188, LAM station data also made available in DATEX II format. Marine: DPO-196, a separate controller for the BETA APIs.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5.00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:578-611

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:578-611

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Alkuperäiset arvot 80–89 (tankkeri) muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, shown in the response's `limit` field, and it may change in the future. Paging uses a cursor: pass `?cursor=<nextCursor>`, and when `nextCursor` is null or missing there are no more pages. To get the whole dataset at once, use the snapshot, which is generated every minute: either set `limit=ALL` or append `/all` to the URL, for example `/api/charging-network/v1/locations/statuses/all`. This also works for the DATEX II endpoints. A `?limit=ALL` request returns an HTTP 302 redirect to the snapshot endpoint, so calling the snapshot endpoint directly is recommended.
Sources: pages/afir.md:45-107; pages/afir-en.md:92-110

## mn-14
Answer: 1.1.2027 alkaen /api/port-call/v1/ -rajapinnoista ei tule enää uutta dataa, mutta historiatieto on yhä saatavilla. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat.
- 13.4.2027: DATEX II 2.2.3 -rajapinnat. Poisto siirtyi tähän päivään aiemmin ilmoitetusta 20.10.2026.
- 1.7.2027: /api/port-call/v1/ -rajapinnat. Niihin ei tule uutta dataa enää 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27; _posts/2026-11-13-port-call-v1.md:1-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettu poistumispäivä oli 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-58

## mn-19
Answer: Do not send any personal information in the header, such as a person's name or email address. Use an identifiable organisation or application name instead. If you want to link several applications to yourself, use a nickname, for example `Junamies/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:44-57; pages/ohjeita.md:37-53

## mn-20
Answer: NOT DOCUMENTED. Ohjeissa sanotaan vain, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän, ja taulukon rajat (esim. yleisrajoitus 60/min, MQTT 5/min) koskevat kyselyitä ilman otsikkoa.
Sources: pages/ohjeita.md:37-41; pages/ohjeita.md:136-155; _posts/2024-12-03-api-throttles-turned-on.md:1-20

## mn-24
Answer: There are four channels:
- Deprecation notices are published through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.
- New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:67-98

## mn-21
Answer: NOT DOCUMENTED. No per-call price is given: the documents say use of the data is free of charge and needs no agreement with Fintraffic, and that the CC 4.0 BY licence allows commercial use as long as the source is credited.
Sources: pages/palvelun-esittely.md:1-51; pages/kayttoehdot-en.md:1-52

## mn-22
Answer: NOT DOCUMENTED. Ohjeissa ei kuvata OAuth-tunnusta. Niissä kerrotaan vain, että Authorization-otsikko saa kelikamerapyynnöt epäonnistumaan virheellä 400, ja että sovellus tunnistetaan Digitraffic-User-otsikolla. Lisäksi MQTT:tä voi kuunnella anonyymisti tai yleisillä tunnuksilla digitraffic / digitrafficPassword.
Sources: pages/ohjeita-en.md:338-342; pages/ohjeita.md:37-53; pages/afir.md:192-238

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer token. They only say that sending an Authorization header makes weather camera requests fail with code 400, and that applications identify themselves with the Digitraffic-User header. Use of the data needs no agreement with Fintraffic.
Sources: pages/ohjeita-en.md:338-342; pages/ohjeita-en.md:44-57; pages/palvelun-esittely.md:1-51