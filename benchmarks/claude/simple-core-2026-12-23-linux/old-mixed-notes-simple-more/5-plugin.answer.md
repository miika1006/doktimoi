## mn-01
Answer: 5 requests per minute, counted per IP address. The table of limits applies to requests that do not carry the Digitraffic-User header. If you go over the limit, the service returns error 429.
Sources: pages/ohjeita-en.md:137-155

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden (kohta "Kelikamerakuvat"). Taulukon rajoitukset koskevat kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: HTTP 406. Compression is mandatory on all interfaces except weather camera images. To use it, send the header `Accept-Encoding: gzip`.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi, ja se poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virhekorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:67-73; pages/ohjeita-en.md:71-80

## mn-05
Answer: On 31 August 2017. They had provided road traffic data for almost 10 years. The replacement is the REST APIs.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29.12.2017. After that:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- The history in `/api/v1/data/fluency-history/{id}` ends on 29.12.
- In `/api/v1/data/free-flow-speeds`, the PKS free-flow speeds have not been updated since 2010 and will not be. The TMS (LAM) point data in that endpoint keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The update ran from 10:24 to 11:02.
- Road: DPO-188, TMS (LAM) station data is now also provided in Datex II format.
- Marine: DPO-196, the BETA APIs got their own controller.
Sources: _posts/2017-10-03-release.md:1-30

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-599

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:601-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Alkuperäiset arvot 80–89 muunnetaan arvoksi 80 (Tankkeri).
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500 (the `limit` field) and may change as the data grows. Paging uses a cursor: you pass `?cursor=<nextCursor>`. To get the whole dataset at once, set `limit=ALL` or append `/all` to the URL to get the snapshot file, which is generated every minute. `?limit=ALL` returns an HTTP 302 redirect to the snapshot endpoint (e.g. `/api/charging-network/v1/locations/statuses/all`). The documents recommend calling the snapshot endpoint directly. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:46-100

## mn-14
Answer: Uutta dataa ei tule enää 1.1.2027 alkaen, ja rajapinnat `/api/port-call/v1/` poistuvat käytöstä 1.7.2027. Historiatieto on yhä saatavilla. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuvat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat ja DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat. Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettiin päiväksi 20.10.2026, mutta 27.10.2026 julkaistun tiedotteen mukaan poisto siirtyy samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:20-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15-17; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä rajapinta enää vastaanota uutta dataa.
Sources: _posts/2026-10-27-marine-sse-data-end-of-life.md:15-18 (polku tarkistetaan alla)

Korjaus lähteeseen: oikea polku on _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18.

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (yksikkö km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:50

## mn-19
Answer: Do not send any personal information, such as a person's name or email address. The header should identify the user party and/or the application, for example `Fintraffic/Liikennetilanne`.
Sources: pages/ohjeita-en.md:44-58

## mn-20
Answer: NOT DOCUMENTED. Dokumenteissa sanotaan vain, että taulukon rajat koskevat kyselyitä ilman otsikkoa ja että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", ilman tarkkaa lukua.
Sources: pages/ohjeita.md:37-45, 136-155; pages/ohjeita-en.md:137-155

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi, which also offers an ATOM feed) and on the Support → API changes page, which lists deprecated APIs and their sunset dates. Deprecated APIs also return the HTTP headers `Deprecation: true` and `Sunset: <date>`. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98; pages/tukikanavat-en.md:18-21

## mn-21
Answer: NOT DOCUMENTED. The documents say the data is free to use without a contract with Fintraffic, under the CC 4.0 BY licence, which allows commercial use if the source is credited; no per-call price is given.
Sources: pages/palvelun-esittely-en.md:46-52; pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnuksen hakemista. Rajapintoja käytetään Digitraffic-User-otsikolla, ja ohjeiden mukaan Authorization-otsikko saa kelikamerapyynnöt epäonnistumaan koodilla 400.
Sources: pages/ohjeita.md:37-45; pages/ohjeita-en.md:338-342

## mn-23
Answer: NOT DOCUMENTED. No bearer-token authentication is described. The docs only say to identify yourself with the Digitraffic-User header, and that sending an Authorization header makes weathercam requests fail with 400.
Sources: pages/ohjeita-en.md:44-58, 338-342