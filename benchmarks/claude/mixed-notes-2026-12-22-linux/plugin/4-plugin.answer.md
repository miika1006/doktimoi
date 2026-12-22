I found answers to 18 of the 24 questions. mn-06 is partly documented, and mn-20 to mn-23 are not documented. Two answers have been changed by later notices: DATEX II 2.2.3 (mn-16) and the 2027 removals (mn-15).

## mn-01
Answer: 5 requests per minute, counted per IP address. This limit applies to requests without the Digitraffic-User header. With the header you can make more requests.
Sources: pages/ohjeita-en.md:146-153; pages/ohjeita.md:136-155

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden (kelikamerakuvat). Raja koskee kyselyitä ilman Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: HTTP 406. Compression (`Accept-Encoding: gzip`) is required on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:119-125; pages/ohjeita.md:115-123

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi, ja se poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:64-77; pages/ohjeita-en.md:69-82

## mn-05
Answer: On 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years, and since 2014 the data had also been open data.
Sources: _posts/2017-08-31-old-api-eol.md:1-16

## mn-06
Answer: The shutdown was on 29.12.2017. These endpoints stopped updating:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`

The history in `/api/v1/data/fluency-history/{id}` ended on 29.12. The capital-region (PKS) free-flow speeds in `/api/v1/data/free-flow-speeds` had not been updated since 2010 and would not be updated again. The LAM station data in that endpoint keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The update ran from 10:24 to 11:02. The documents give these changes:
- Road (TIE): DPO-188, LAM station data was also made available in DATEX II format.
- Marine (MERI): DPO-196, BETA interfaces got their own Controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä. Paketteja on kolme:
- gtfs-all.zip: kaikki junat
- gtfs-passenger.zip: matkustajajunat
- gtfs-passenger-stops.zip: matkustajajunat ja vain ne pysähdykset, joissa juna oikeasti pysähtyy
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumat ja perumiset) päivitetään minuutin välein. Reaaliaikasyötettä vastaava GTFS-paketti on gtfs-passenger-stops.zip.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: Six subsectors per Sm5 unit. For comparison, Sm1, Sm2 and Sm4 units take four subsectors, and one IC, P or S carriage takes one.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkerin alkuperäiset arvot 80–89 muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:20-24

## mn-13
Answer: Pagination is cursor-based. The page size is shown in the `limit` field and is currently fixed at 500, but it may change as the amount of data grows. To get the whole dataset at once, either set `limit=ALL` or add `/all` to the URL. Both return a snapshot file that is generated every minute, and this also works for the DATEX II endpoints. A `?limit=ALL` request returns an HTTP 302 redirect to the snapshot endpoint, such as `/api/charging-network/v1/locations/statuses/all`. The documents recommend calling the snapshot endpoint directly.
Sources: pages/afir-en.md:46-110

## mn-14
Answer: Port Call v1 -rajapinnoista (`/api/port-call/v1/`) ei tule enää uutta dataa 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- **13.4.2027:** muut säätietojen v1-rajapinnat (kuin ennusteiden, jotka poistuvat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat ja DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:14-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin poistumispäiväksi ilmoitettiin 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-25; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17; _posts/2026-08-18-road-datex2-3-7.md:27-33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-27-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:41-50

## mn-19
Answer: No personal information, such as a person's name or email address, and no PII in general. To identify yourself as the owner of several apps, use a nickname, for example `Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-58

## mn-20
Answer: NOT DOCUMENTED. Ohjeiden mukaan otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", mutta lukua ei kerrota. Taulukon rajat koskevat vain kyselyitä ilman otsikkoa.
Sources: pages/ohjeita.md:136-155; pages/ohjeita.md:39-45

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:69-98

## mn-21
Answer: NOT DOCUMENTED. The terms of service say the open data is licensed under Creative Commons 4.0 BY, which allows commercial use as long as you credit the source; no per-call price is given.
Sources: pages/kayttoehdot-en.md:1-14; pages/tie-ja-katuverkko-en.md:30

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnuksia, vaan pyynnöt tunnistetaan Digitraffic-User-otsikolla; käyttäjähallinta ja API-avaimet mainitaan vain kehityskohteena, jonka tila on "hidden".
Sources: _developments/yleinen-digitraffic-user-management-en.md:1-14; pages/ohjeita.md:39-45; pages/ohjeita-en.md:338-342

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer token or authentication flow, and they warn that sending an Authorization header to weathercam requests makes them fail with code 400.
Sources: pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14