I answered 20 of the 24 questions from the corpus. Four are not documented: mn-20, mn-21, mn-22 and mn-23.

## mn-01
Answer: 5 requests per minute, limited per IP address. This limit applies to requests without the Digitraffic-User header; with the header set you can make more requests.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä ilman Digitraffic-User-otsikkoa; otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Huom: pakkaus on pakollista kaikissa rajapinnoissa paitsi kelikamerakuvissa.
Sources: pages/ohjeita.md:118-119, 136-155

## mn-03
Answer: HTTP error code 406. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kuusi kuukautta. Sen jälkeen vanha versio poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:67-75; pages/ohjeita-en.md:71-80

## mn-05
Answer: 31 August 2017 (31.8.2017). The SOAP interfaces had provided road traffic data for almost 10 years. REST APIs replaced them.
Sources: _posts/2017-08-31-old-api-eol.md:14-20

## mn-06
Answer: The capital region (PKS) travel time system was shut down on 29.12.2017. These endpoints stopped updating:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`
- `/api/v1/data/fluency-history/{id}`: its history ends on 29.12.

`/api/v1/data/free-flow-speeds` contains PKS free-flow speeds, which have not been updated since 2010 and will not be updated in future. The LAM points in that endpoint keep updating. An extra production deployment was made on 28.12.2017 between 12:00 and 13:00.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md

## mn-07
Answer: The production applications were updated on 3.10.2017 from 10:24 to 11:02.
- Road: DPO-188, LAM station data also in DATEX II format.
- Marine: DPO-196, a separate Controller for the BETA APIs.
Sources: _posts/2017-10-03-release.md

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevat junat sekä menneet junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Alkuperäiset arvot 80–89 (tankkeri) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-39

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size is currently fixed at 500 (shown in the `limit` field), but it may change as the amount of data grows. To get the full dataset at once, set `limit=ALL` or add `/all` to the URL. Either way you get a snapshot file that is generated every minute.
- `?limit=ALL` returns an HTTP 302 redirect to the snapshot endpoint, for example `/api/charging-network/v1/locations/statuses/all`.
- Using the snapshot endpoint directly is recommended.
- The same applies to the DATEX II endpoints.
Sources: pages/afir-en.md:86-105

## mn-14
Answer: Uutta dataa ei enää tule 1.1.2027 alkaen. Rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on saatavilla siihen asti. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuvat jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat.
- 13.4.2027: DATEX II 2.2.3 -rajapinnat.
- Port Call v1 (`/api/port-call/v1/`): uutta dataa ei tule 1.1.2027 alkaen, ja rajapinnat poistuvat 1.7.2027.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Poistoa ilmoitettiin aiemmin päivälle 20.10.2026, mutta se siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:23-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1, yksikkö km/h. Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:50

## mn-19
Answer: Do not send any personally identifiable information, such as a person's name or email address. If you want several apps linked to you, use a nickname, for example `Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Ohjeet antavat rajat vain kyselyille ilman otsikkoa (esim. yleisraja 60/min, MQTT 5/min) ja sanovat, että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän"; tarkkaa lukua ei kerrota.
Sources: pages/ohjeita.md:136-155; _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98

## mn-21
Answer: NOT DOCUMENTED. The documents say there is no per-call price: using the data is free of charge and needs no contract with Fintraffic, and it is licensed under CC 4.0 BY, which allows commercial use if the source is credited.
Sources: pages/palvelun-esittely.md:44-50; pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. Aineistossa ei kuvata OAuth-tunnuksia; se kertoo vain, että Digitraffic ei tue Authorization-otsikkoa kelikamerakuvien haussa (antaa koodin 400) ja että AFIR-MQTT:tä voi kuunnella anonyymisti tai yleistunnuksilla digitraffic/digitrafficPassword.
Sources: pages/ohjeita.md:386-390; pages/afir.md:192-197

## mn-23
Answer: NOT DOCUMENTED. The documents do not describe any bearer token; they only say that an Authorization header makes weathercam requests fail with code 400, and that requests are identified with the Digitraffic-User header.
Sources: pages/ohjeita-en.md:338-342, 44-48