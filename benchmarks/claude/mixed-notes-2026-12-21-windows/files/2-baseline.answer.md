I found answers to 20 of the 24 questions. Four are not documented: mn-20, mn-21, mn-22 and mn-23.

## mn-01
Answer: 5 requests per minute, counted per IP address. This limit applies only to requests without the Digitraffic-User header; with the header you can make more requests.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Rajoitus koskee pyyntöjä, joissa ei ole Digitraffic-User-otsikkoa; otsikon kanssa kyselyjä voi tehdä enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:150-153; pages/ohjeita-en.md:137-156

## mn-03
Answer: HTTP `406`. Compression (`Accept-Encoding: gzip`) is required on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125; pages/ohjeita.md:124

## mn-04
Answer: Vanha versio on käytettävissä vielä kuusi kuukautta uuden version julkaisusta, ja sen jälkeen se poistetaan palvelusta. Tämän ajan vanhentuneen rajapinnan tietoturva- ja virhekorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita-en.md:71-80

## mn-05
Answer: On 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:14-16

## mn-06
Answer: The system was shut down on 29.12.2017. These endpoints stopped updating:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`

The history in `/api/v1/data/fluency-history/{id}` ended on 29.12. `/api/v1/data/free-flow-speeds` still contains the capital-region free-flow speeds, which have not been updated since 2010, but its LAM-point data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The update ran from 10:24 to 11:02. Road (TIE): DPO-188, LAM station data also became available in Datex II format. Marine (MERI): DPO-196, the BETA APIs got their own Controller.
Sources: _posts/2017-10-03-release.md:1-24

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5.00. Se sisältää kaikki tulevat junat ja menneet junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: Sijaintisyöte gtfs-rt-locations päivittyy 10 sekunnin välein. Muutostiedot gtfs-rt-updates (muutokset, ennusteet, toteumat ja perumiset) päivittyvät minuutin välein.
Sources: pages/rautatieliikenne.md:598-604; pages/rautatieliikenne-en.md:171-177

## mn-10
Answer: One Sm5 unit takes up six subsectors.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Tankkerit (alkuperäiset arvot 80–89) muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) suodatetaan pois AIS-aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size is fixed at 500 for now, shown in the `limit` field, and it may change as the amount of data grows. To get the whole dataset at once, either:
- set `limit=ALL`, which returns an HTTP 302 redirect to the snapshot, or
- append `/all` to the URL, for example `/api/charging-network/v1/locations/statuses/all`.

The snapshot file is generated every minute, and calling the snapshot endpoint directly is recommended. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:87-101

## mn-14
Answer: Uutta dataa ei tule enää 1.1.2027 alkaen, ja rajapinnat (`/api/port-call/v1/`) poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavilla. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- **13.4.2027:** tiepuolen muut säätietojen v1-rajapinnat, kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa enää 1.1.2027 alkaen.

Ennusteiden v1-rajapinnat poistuivat jo 3.11.2026.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettiin, että tuki loppuu 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:23-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa. Datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (anturi 5122), yksikkö km/h.
Sources: pages/lam.md:50

## mn-19
Answer: Do not put any personal information (PII), such as a person's name or email address, in the header. To identify yourself as the owner of several apps, use a nickname, for example `Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain, että Digitraffic-User-otsikon kanssa kyselyjä voi tehdä enemmän; taulukon rajat koskevat pyyntöjä ilman otsikkoa.
Sources: pages/ohjeita-en.md:44-48, 137-156; pages/ohjeita.md:150-153; _posts/2024-12-03-api-throttles-turned-on-en.md:16-21

## mn-24
Answer: Deprecations are announced on the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation: true` and `Sunset: <date>`. Deprecated APIs and their sunset dates are listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98

## mn-21
Answer: NOT DOCUMENTED. No price per API call is given: using the data is free and needs no contract, and the CC 4.0 BY licence allows commercial use as long as the source is credited.
Sources: pages/palvelun-esittely.md:45-51; pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei ole OAuth-ohjetta. Käyttäjähallinta ja API-avaimet mainitaan vain piilotettuna kehityskohteena, ja Authorization-otsikko aiheuttaa kelikamerakuvien haussa virheen 400.
Sources: _developments/yleinen-digitraffic-user-management.md:14; pages/ohjeita.md:386-390

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication. They only list user management and API keys as a hidden development item, and say that sending an Authorization header makes weathercam requests fail with 400.
Sources: _developments/yleinen-digitraffic-user-management-en.md:14; pages/ohjeita-en.md:338-342