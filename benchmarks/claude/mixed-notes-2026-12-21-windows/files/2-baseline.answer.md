## mn-01
Answer: 5 requests per minute, limited per IP address. This limit only applies to requests without the Digitraffic-User header. With the header you can make more requests.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa, IP-osoitekohtaisesti. Raja koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: HTTP 406. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kuusi kuukautta. Sen jälkeen vanha versio poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75

## mn-05
Answer: 31 August 2017 (31.8.2017). The replacement REST APIs are documented in Swagger.
Sources: _posts/2017-08-31-old-api-eol.md:1-21

## mn-06
Answer: The system was shut down on 29.12.2017. These endpoints stopped updating: `/api/v1/data/fluency-current`, `/api/v1/data/fluency-current/{id}`, `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`. The history in `/api/v1/data/fluency-history/{id}` ends on 29.12. `/api/v1/data/free-flow-speeds` still contains capital-region free-flow speeds, but those have not been updated since 2010 and will not be. Its LAM point data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-31

## mn-07
Answer: The update ran 3.10.2017 from 10:24 to 11:02.
- Road: DPO-188, LAM station data also in Datex II format.
- Marine: DPO-196, a separate Controller for the BETA APIs.
Sources: _posts/2017-10-03-release.md:1-30

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat sekä menneet junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:578-596

## mn-09
Answer:
- Sijaintisyöte (gtfs-rt-locations) päivitetään 10 sekunnin välein.
- Muutostiedot (gtfs-rt-updates: muutokset, ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: Six subsectors per Sm5 unit.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Arvoon 80. Alkuperäiset arvot 80–89 (Tankkeri) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The `limit` field gives the page size, currently fixed at 500. This may change as the data grows. Paging is cursor-based: pass `?cursor=<nextCursor>` until `nextCursor` is null or missing. To get the whole dataset at once, use the snapshot file, which is generated every minute. Either set `limit=ALL` or append `/all` to the URL; the same works for the Datex II endpoints. `?limit=ALL` returns an HTTP 302 redirect to the snapshot endpoint (e.g. `/api/charging-network/v1/locations/statuses/all`). Calling the snapshot endpoint directly is recommended.
Sources: pages/afir-en.md:46-101

## mn-14
Answer: /api/port-call/v1/ -rajapinnoista ei tule uutta dataa 1.1.2027 alkaen. Rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavilla. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen. Vuonna 2026 v2:ssa on vain pilottiorganisaatioiden dataa, ja varsinainen tuotantokäyttö alkaa 1.1.2027.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer:
- 13.4.2027: muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat ja DATEX II 2.2.3 -rajapinnat.
- 1.1.2027: Port Call v1 -rajapinnoista ei tule enää uutta dataa.
- 1.7.2027: Port Call v1 -rajapinnat (/api/port-call/v1/) poistuvat.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-28; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettiin 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:20-25; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15-17

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkittiin poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-19

## mn-18
Answer: KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1, anturin tunniste 5122, yksikkö km/h. Suunnan 2 vastine on 5125.
Sources: pages/lam.md:40-50

## mn-19
Answer: No personally identifiable information, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, e.g. `Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Dokumenttien mukaan otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän kuin taulukon rajat (60/5/60/60/30 kpl/min ilman otsikkoa), mutta tarkkaa lukua ei kerrota.
Sources: pages/ohjeita.md:136-155; _posts/2024-12-03-api-throttles-turned-on-en.md:16-21

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation: true` and `Sunset: <date>`. Deprecated APIs and their sunset dates are listed on the Support → API changes page. New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98

## mn-21
Answer: NOT DOCUMENTED. The documents say the data is licensed under CC 4.0 BY and may be used commercially with attribution, and that using it is free of charge and needs no agreement with Fintraffic. No per-call price is mentioned.
Sources: pages/kayttoehdot-en.md:12-14; pages/palvelun-esittely.md:46-51

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnusta. Ne neuvovat käyttämään Digitraffic-User-otsikkoa, kertovat ettei Authorization-otsikkoa tueta kelikamerakuvien haussa, ja mainitsevat API-avaimet vain piilotetussa käyttäjähallinnan kehityskohteessa.
Sources: pages/ohjeita.md:37-60, 385-391; _developments/yleinen-digitraffic-user-management-en.md:1-14

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication. They say using the Authorization header makes weather camera requests fail with code 400. API keys appear only as a hidden "User Management" development item.
Sources: pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14