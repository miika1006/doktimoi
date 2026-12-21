## mn-01
Answer: 5 requests per minute, limited per IP address. The general limit without the header is 60/min. If you go over the limit, the service returns error 429.
Sources: pages/ohjeita.md:138-155, pages/ohjeita-en.md:137-150

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:138-155

## mn-03
Answer: `406`. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi (deprecated) ja on käytettävissä vielä kuusi kuukautta, minkä jälkeen se poistetaan palvelusta. Tänä aikana tietoturva- ja virhekorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita-en.md:69-80

## mn-05
Answer: On 31.8.2017. They had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:13-22

## mn-06
Answer: The system was shut down on 29.12.2017. These endpoints were affected:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`: stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`: stopped updating.
- `/api/v1/data/fluency-history/{id}`: history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: its capital region (PKS) free-flow speeds have not been updated since 2010 and will not be. Its LAM point data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The update ran on 3.10.2017 from 10:24 to 11:02 and had two changes:
- Road: DPO-188, LAM station data also in DATEX II format.
- Marine: DPO-196, a separate controller for BETA APIs.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevat junat ja menneet junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivittyy 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumat ja perumiset) päivittyy minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Arvoksi 80. Alkuperäiset arvot 80–89 (Tankkeri) muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: NOT DOCUMENTED for getting the whole dataset at once. The page size is fixed at 500 for now (the `limit` field) and may change as the amount of data grows. Paging is cursor-based: you call again with `?cursor=<nextCursor>` until `nextCursor` is null or missing. The documents describe no single-request option for the full dataset.
Sources: pages/afir-en.md:46-90

## mn-14
Answer: Uutta dataa ei tule 1.1.2027 alkaen, ja rajapinnat (`/api/port-call/v1/`) poistuvat käytöstä 1.7.2027. Historiatieto on edelleen saatavilla. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen. Varsinainen tuotantokäyttö alkaa 1.1.2027, ja vuoden 2026 aikana v2:een tulee vain pilottiorganisaatioiden dataa.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer:
- 13.4.2027: muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuvat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- Port Call v1 (`/api/port-call/v1/`): uutta dataa ei tule 1.1.2027 alkaen, ja rajapinnat poistuvat 1.7.2027.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27, _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettu päivä oli 20.10.2026, mutta poisto siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:22-24, _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17, _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-18

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: No personal information (PII), such as a person's name or email address. To be identified as the owner of several apps, use a nickname, e.g. `Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:35-57

## mn-20
Answer: NOT DOCUMENTED. Ohjeissa sanotaan vain, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Taulukon rajat koskevat kyselyitä ilman otsikkoa.
Sources: pages/ohjeita.md:145-155, pages/ohjeita-en.md:46-48

## mn-24
Answer:
- New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
- Deprecation notices are given through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are also listed on the Support → API changes page.
Sources: pages/ohjeita-en.md:69-98

## mn-21
Answer: NOT DOCUMENTED. No per-call price is given. The data is licensed under Creative Commons 4.0 BY, which allows commercial use as long as the source is credited.
Sources: pages/kayttoehdot-en.md:1-14

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnuksia. Ne mainitsevat vain suunnitellun käyttäjähallinnan ja API-avaimet (tila "hidden") ja sen, että Authorization-otsake saa kelikamerapyynnöt epäonnistumaan koodilla 400.
Sources: _developments/yleinen-digitraffic-user-management-en.md:1-14, pages/ohjeita-en.md:340-342

## mn-23
Answer: NOT DOCUMENTED. No bearer-token authentication is described. Requests are identified with the `Digitraffic-User` header, and using an Authorization header makes weathercam requests fail with 400. User management and API keys appear only as a planned development with status "hidden".
Sources: pages/ohjeita-en.md:24-57, pages/ohjeita-en.md:340-342, _developments/yleinen-digitraffic-user-management-en.md:1-14