## mn-01
Answer: 5 requests per minute, limited per IP address. This limit applies to requests sent without the Digitraffic-User header. With the header set, you can make more requests.
Sources: pages/ohjeita-en.md:137-157; pages/ohjeita.md:136-157

## mn-02
Answer: 60 kyselyä minuutissa, rajattuna IP-osoitteen mukaan. Raja koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-157; pages/ohjeita-en.md:137-157

## mn-03
Answer: HTTP `406`. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:119-125; pages/ohjeita.md:128-135

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi, ja kuuden kuukauden jälkeen se poistetaan palvelusta. Tänä aikana tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-77; pages/ohjeita-en.md:69-81

## mn-05
Answer: On 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years, and REST interfaces replaced them.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The capital region travel time system shut down on 29.12.2017. After that:
- These endpoints stopped updating: `/api/v1/data/fluency-current`, `/api/v1/data/fluency-current/{id}`, `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`.
- The history in `/api/v1/data/fluency-history/{id}` ends on 29.12.
- `/api/v1/data/free-flow-speeds`: its capital region free-flow speeds had not been updated since 2010 and will not be, but its LAM point data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production applications were updated on 3.10.2017, 10:24–11:02:
- Road: DPO-188, LAM station data is also available in DATEX II format.
- Marine: DPO-196, BETA interfaces got their own controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: Six subsectors per Sm5 unit. For comparison, Sm1, Sm2 and Sm4 units take four, and IC, P and S carriages take one.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Tankkerit (alkuperäiset arvot 80–89) muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, shown in the `limit` field. It may change in future as the amount of data grows. Paging uses a cursor: add `?cursor=<nextCursor>`.

To get the whole dataset at once, use the snapshot, which is generated every minute. Either append `/all` to the URL (e.g. `/api/charging-network/v1/locations/statuses/all`) or set `limit=ALL`. `limit=ALL` returns an HTTP 302 redirect to the `/all` endpoint, so using `/all` directly is recommended. The same applies to the DATEX II endpoints.
Sources: pages/afir-en.md:46-110; pages/afir.md:94-107

## mn-14
Answer: Uutta dataa ei tule enää 1.1.2027 alkaen, ja rajapinnat (`/api/port-call/v1/`) poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: muut säätietojen v1-rajapinnat (v1-ennusterajapinnat poistuvat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat. Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-25; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin poistumispäiväksi ilmoitettiin 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-25; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026. Se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-18

## mn-18
Answer: Laskennallinen anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:41-50

## mn-19
Answer: Do not put any personally identifiable information (PII), such as your name or email address, in the header. If you want to be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:36-39; pages/ohjeita.md:46-51

## mn-20
Answer: NOT DOCUMENTED. Ohjeissa sanotaan vain, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän kuin taulukon ilman otsikkoa koskevat rajat (esim. yleisrajoitus 60/min), mutta tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:136-157; pages/ohjeita-en.md:137-157

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:83-98; pages/ohjeita.md:79-94

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; the data is licensed under Creative Commons 4.0 BY, which allows commercial use as long as the source is credited.
Sources: pages/kayttoehdot-en.md:1-40; pages/rautatieliikenne.md:2796-2805

## mn-22
Answer: NOT DOCUMENTED. Ohjeissa ei kuvata OAuth-tunnusten hakemista; ne kertovat vain, että MQTT-viestejä voi kuunnella anonyymisti (tarvittaessa tunnuksella digitraffic / digitrafficPassword) ja että Authorization-otsikko aiheuttaa kelikamerapyyntöjen epäonnistumisen.
Sources: pages/afir.md:192-197; pages/ohjeita-en.md:338-342

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; they only say that an Authorization header makes weathercam requests fail with code 400 and that MQTT can be used anonymously.
Sources: pages/ohjeita-en.md:338-342; pages/afir.md:192-197