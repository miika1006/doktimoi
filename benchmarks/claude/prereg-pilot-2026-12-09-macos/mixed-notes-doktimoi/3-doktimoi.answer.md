## mn-01
Answer: 5 requests per minute per IP address. This limit applies to requests sent without the Digitraffic-User header. The service returns error code 429 when you go over a limit.
Sources: pages/ohjeita-en.md:137-156; pages/ohjeita.md:136-155

## mn-02
Answer: Ilman Digitraffic-User-otsikkoa kelikamerakuviin saa tehdä 60 kyselyä minuutissa IP-osoitetta kohden. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: Error code `406`. Compression is mandatory on every interface except weather camera images. You enable it by sending the `Accept-Encoding: gzip` header, which most libraries add automatically.
Sources: pages/ohjeita-en.md:117-135; pages/ohjeita.md:116-134

## mn-04
Answer: Kun uusi versio julkaistaan, vanha rajapintaversio merkitään vanhentuneeksi ja se on saatavilla vielä kuusi kuukautta. Sen jälkeen se poistetaan palvelusta. Tänä aikana vanhan rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-95; pages/ohjeita-en.md:67-98

## mn-05
Answer: On 31 August 2017 (31.8.2017). The new REST interfaces replaced them.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29.12.2017. These endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}` history ended on 29.12.

`/api/v1/data/free-flow-speeds` also contains PKS free-flow speeds, but these had not updated since 2010 and will not update. The endpoint's LAM station data continues to update.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02. There were two changes:
- Road: DPO-188, LAM station data is now also available in Datex II format.
- Marine: DPO-196, BETA APIs got their own Controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: GTFS-paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:578-611

## mn-09
Answer: Junien sijainnit sisältävä gtfs-rt-locations päivitetään 10 sekunnin välein. Muutostiedot, ennusteet, toteumatiedot ja perumiset sisältävä gtfs-rt-updates päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:578-611

## mn-10
Answer: One Sm5 unit takes up six subsectors. For comparison, one IC, P or S carriage takes one subsector, and one Sm1, Sm2 or Sm4 unit takes four.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Tankkerin alkuperäiset arvot 80–89 muunnetaan arvoksi 80 (Tankkeri).
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, shown in the response's `limit` field. This may change as the amount of data grows. Pagination is cursor-based: you get the next page with `?cursor=<nextCursor>`, and when `nextCursor` is null or missing there are no more pages.

To get the whole dataset at once, use the snapshot that is generated every minute. Either add `/all` to the URL (e.g. `/api/charging-network/v1/locations/statuses/all`) or set `limit=ALL`. A `?limit=ALL` request returns an HTTP 302 redirect to the snapshot endpoint, so calling the `/all` endpoint directly is recommended. The same works for the Datex II endpoints.
Sources: pages/afir-en.md:46-110; pages/afir.md:45-110

## mn-14
Answer: /api/port-call/v1/ -rajapinnoista ei tule enää uutta dataa 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on saatavissa siihen asti. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen. Vuonna 2026 v2:ssa on vain pilottiorganisaatioiden dataa.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat seuraavat rajapinnat:
- **13.4.2027**: säätietojen v1-rajapinnat (paitsi ennusteiden v1-rajapinnat, jotka poistuivat jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat.
- **13.4.2027**: tiepuolen DATEX II 2.2.3 -rajapinnat.
- **1.7.2027**: Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:1-27; _posts/2026-11-13-port-call-v1.md:1-22

## mn-16
Answer: 13.4.2027. Alun perin poistopäiväksi ilmoitettiin 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, se ei enää vastaanota uutta dataa eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1, tunniste 5122, yksikkö km/h. Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-58

## mn-19
Answer: Do not put any personal information (PII) in the header, such as a person's name or email address. If you want several apps linked to you, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57; pages/ohjeita.md:37-52

## mn-20
Answer: NOT DOCUMENTED. Ohjeet kertovat vain, että taulukon rajat koskevat kyselyjä ilman otsikkoa ja että otsikon kanssa kyselyjä voi tehdä huomattavasti enemmän; tarkkaa minuuttirajaa ei mainita.
Sources: pages/ohjeita.md:37-45; pages/ohjeita.md:136-155; _posts/2024-12-03-api-throttles-turned-on-en.md:1-21

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset` in their responses, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:67-98; pages/ohjeita.md:62-95

## mn-21
Answer: NOT DOCUMENTED. The terms of service say the open data is licensed under Creative Commons 4.0 BY, which allows use "even commercially" as long as you credit the source; they mention no per-call price.
Sources: pages/kayttoehdot-en.md:1-14; pages/kayttoehdot.md:49-59

## mn-22
Answer: NOT DOCUMENTED. Dokumentaatiossa ei kuvata OAuth-tunnuksia; siinä on vain kehityskohde "User Management" (API-avaimet, status hidden) ja maininta, että Authorization-otsikko saa kelikamerapyynnöt epäonnistumaan koodilla 400.
Sources: _developments/yleinen-digitraffic-user-management-en.md:1-14; pages/ohjeita-en.md:338-342; pages/ohjeita.md:20-60

## mn-23
Answer: NOT DOCUMENTED. The docs describe no bearer-token authentication: requests are identified with the Digitraffic-User header, an Authorization header makes weathercam requests fail with code 400, and API keys appear only as a hidden "User Management" development item.
Sources: pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14; pages/ohjeita.md:20-60