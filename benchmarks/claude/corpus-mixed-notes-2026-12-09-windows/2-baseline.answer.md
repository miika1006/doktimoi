## mn-01
Answer: 5 requests per minute per IP address. This limit applies to requests sent without the Digitraffic-User header. The docs say you can make more requests when the header is set.
Sources: pages/ohjeita-en.md:137-156, pages/ohjeita.md:136-155

## mn-02
Answer: Kelikamerakuviin saa tehdä 60 kyselyä minuutissa IP-osoitetta kohden ilman Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-155, pages/ohjeita-en.md:146-156

## mn-03
Answer: HTTP `406`. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125, pages/ohjeita.md:116-124

## mn-04
Answer: Kun uusi versio julkaistaan, vanha rajapinta merkitään vanhentuneeksi ja se on saatavilla vielä kuusi kuukautta. Sen jälkeen se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75, pages/ohjeita-en.md:67-80

## mn-05
Answer: The old SOAP interfaces reached end of life on 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years and had been open data since 2014. The replacement is the new REST APIs.
Sources: _posts/2017-08-31-old-api-eol.md:14-21

## mn-06
Answer: The capital region (PKS) travel time system was shut down on 29 December 2017. These endpoints were affected:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}`: the history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: its PKS free-flow speeds have not been updated since 2010 and will not be updated. The LAM point data in this endpoint continues to update.

An extra production deployment was made on 28.12.2017 from 12:00 to 13:00.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-35

## mn-07
Answer: The update ran from 10:24 to 11:02 and made two changes:
- Road: DPO-188, LAM station data also in DATEX II format.
- Marine: DPO-196, a separate Controller for BETA APIs.
Sources: _posts/2017-10-03-release.md:1-23

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat sekä menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:578-596

## mn-09
Answer: Sijaintisyöte `gtfs-rt-locations` päivitetään 10 sekunnin välein. Muutostiedot `gtfs-rt-updates` päivitetään minuutin välein; se sisältää muutostiedot, ennusteet, toteumatiedot ja perumiset.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:27-31, pages/pysahdyssektorit.md:31

## mn-11
Answer: Tankkerien alkuperäiset tyyppiarvot 80–89 muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-39

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, shown in the `limit` field, and it may change later. Each response has a `nextCursor`; you get the next page with `?cursor=<nextCursor-value>`, and when `nextCursor` is null or missing there are no more pages.

To get the whole dataset at once, use the snapshot file, which is generated every minute. Either append `/all` to the URL (e.g. `/api/charging-network/v1/locations/statuses/all`) or set `limit=ALL`. With `limit=ALL` the service answers with an HTTP 302 redirect to the `/all` snapshot endpoint, so the docs recommend calling `/all` directly. The same applies to the DATEX II endpoints.
Sources: pages/afir-en.md:49-112

## mn-14
Answer: 1.1.2027 alkaen `/api/port-call/v1/`-rajapinnoista ei tule enää uutta dataa, mutta historiatieto on vielä saatavissa. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen. Vuonna 2026 v2:ssa on vain pilottiorganisaatioiden dataa.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27, _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettiin, että tuki loppuu 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Korvaavat rajapinnat ovat DATEX II 3.5 ja 3.7 -muodossa.
Sources: _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15-17, _posts/2026-10-27-road-deprecated-apis.md:22-24,75-79

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-23

## mn-18
Answer: Anturi KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (id 5122, yksikkö km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:50

## mn-19
Answer: Do not put any personal information (PII) in the header, such as a person's name or email address. If you want several apps linked to you, use a nickname instead, e.g. `Digitraffic-User: Junamies/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57, pages/ohjeita.md:47-52

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain rajat ilman otsikkoa (esim. yleisrajoitus 60/min) ja toteavat, että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", mutta otsikollisille pyynnöille ei anneta lukurajaa.
Sources: pages/ohjeita.md:136-155, pages/ohjeita-en.md:137-156, _posts/2024-12-03-api-throttles-turned-on-en.md:16-21

## mn-24
Answer: Users are told in three ways:
- Deprecation notices are published through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.

New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98, pages/ohjeita.md:77-95

## mn-21
Answer: NOT DOCUMENTED. No per-call price is given; the docs say using the data is free of charge and needs no agreement with Fintraffic, and the CC 4.0 BY licence allows commercial use if the source is credited.
Sources: pages/palvelun-esittely.md:44-50, pages/kayttoehdot-en.md:12-14, pages/kayttoehdot.md:12-16

## mn-22
Answer: NOT DOCUMENTED. Dokumentit eivät kuvaa OAuth-tunnusta; ne ohjaavat tunnistautumaan Digitraffic-User-otsikolla, kertovat, ettei Authorization-otsikkoa tueta kelikamerakuvien haussa (se aiheuttaa koodin 400), ja mainitsevat API-avaimet vain piilotettuna kehityskohteena (käyttäjähallinta).
Sources: pages/ohjeita.md:37-60,386-390, _developments/yleinen-digitraffic-user-management.md:1-15

## mn-23
Answer: NOT DOCUMENTED. The docs do not describe bearer tokens; they say to identify yourself with the Digitraffic-User header, warn that an Authorization header makes weathercam requests fail with 400, and mention API keys only as a hidden planned "User Management" item.
Sources: pages/ohjeita-en.md:44-65,337-342, _developments/yleinen-digitraffic-user-management-en.md:1-14