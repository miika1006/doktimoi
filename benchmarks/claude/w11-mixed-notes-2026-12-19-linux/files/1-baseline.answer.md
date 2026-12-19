I found answers for 21 of the 24 questions; mn-20, mn-21 and mn-22/23 are not documented.

## mn-01
Answer: 5 requests per minute, counted per IP address. The table lists limits for requests without the Digitraffic-User header, and you can make more requests when the header is set.
Sources: pages/ohjeita-en.md:139-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Taulukon rajat koskevat kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: HTTP 406. Compression is mandatory on all interfaces except weather camera images. Turn it on with the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:116-133

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi ja on saatavilla vielä kuusi kuukautta, minkä jälkeen se poistetaan. Tänä aikana tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75

## mn-05
Answer: 31 August 2017. The old SOAP interfaces had provided road traffic data for almost 10 years and were replaced by the REST APIs.
Sources: _posts/2017-08-31-old-api-eol.md:14-21

## mn-06
Answer: The capital region travel time system shut down on 29 December 2017. After that:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}` history ends on 29 December.
- `/api/v1/data/free-flow-speeds` still contains the capital region free-flow speeds, but they have not been updated since 2010 and will not be. Its LAM point data continues to update.

There was an extra production install on 28 December 2017 at 12:00–13:00.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:15-35

## mn-07
Answer: The production applications were updated on 3 October 2017 between 10:24 and 11:02.
- Road: DPO-188, LAM station data also in DATEX II format.
- Marine: DPO-196, a separate controller for the BETA APIs.

The rail page also lists "train data in GTFS format" as released on 03.10.2017.
Sources: _posts/2017-10-03-release.md:1-26; pages/rautatieliikenne.md:221-222

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat sekä menneet junat viimeiseltä seitsemältä päivältä. Paketteja on kolme: gtfs-all.zip (kaikki junat), gtfs-passenger.zip (matkustajajunat) ja gtfs-passenger-stops.zip (matkustajajunat ja vain todelliset pysähdykset).
Sources: pages/rautatieliikenne.md:578-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivittyy 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumat ja perumiset) päivittyy minuutin välein. Reaaliaikasyötettä vastaava staattinen paketti on gtfs-passenger-stops.zip.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: Six subsectors per unit. For comparison, Sm1, Sm2 and Sm4 units take four, and IC, P and S carriages take one.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Arvoon 80. Alkuperäiset arvot 80–89 (tankkeri) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size is currently fixed at 500 (the `limit` field), but it may change as the data grows. Paging is cursor-based: add `?cursor=<nextCursor>` to get the next page, and there are no more pages when `nextCursor` is null or missing.

To get the whole dataset at once, use the snapshot file, which is generated every minute:
- Add `/all` to the URL, for example `/api/charging-network/v1/locations/statuses/all`.
- Or set `?limit=ALL`, which returns an HTTP 302 redirect to the snapshot endpoint. Using the snapshot endpoint directly is recommended.

The same applies to the DATEX II endpoints.
Sources: pages/afir-en.md:46-110

## mn-14
Answer: /api/port-call/v1/ -rajapinnoista ei tule enää uutta dataa 1.1.2027 alkaen, mutta historiatieto on vielä saatavilla. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- **13.4.2027:** muut säätietojen v1-rajapinnat (ennusteiden v1 poistuu jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat ja tiepuolen DATEX II 2.2.3 -rajapinnat.
- **1.1.2027:** Port Call v1 -rajapinnoista ei tule enää uutta dataa.
- **1.7.2027:** /api/port-call/v1/ -rajapinnat poistuvat.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-24; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin tuen piti loppua 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:22-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15-17

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-19

## mn-18
Answer: KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (anturi-id 5122), yksikkö km/h. Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:50

## mn-19
Answer: Do not put any personally identifiable information in it, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, for example `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Ohjeiden taulukko koskee vain kyselyitä ilman Digitraffic-User-otsikkoa ja sanoo, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän, mutta tarkkaa rajaa ei kerrota.
Sources: pages/ohjeita.md:136-155; _posts/2024-12-03-api-throttles-turned-on.md

## mn-24
Answer: Deprecation notices are given through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` (e.g. `true`) and `Sunset` (the planned removal date). Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:78-96

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they say using the data is free and needs no contract with Fintraffic, and that the CC 4.0 BY license allows commercial use if you credit the source.
Sources: pages/palvelun-esittely-en.md:46-52; pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. Ohjeissa ei kuvata OAuth-tunnusta; kehityssuunnitelmassa mainitaan vain piilotettu kohta "Käyttäjähallinta ja API-avaimet", ja ohjeiden mukaan Authorization-otsikko saa kelikamerapyynnöt epäonnistumaan koodilla 400.
Sources: _developments/yleinen-digitraffic-user-management.md; pages/ohjeita-en.md:338-342

## mn-23
Answer: NOT DOCUMENTED. No bearer token process is described; the only related items are a hidden development-plan entry, "User Management and API keys", and a note that sending an Authorization header makes weathercam requests fail with code 400.
Sources: _developments/yleinen-digitraffic-user-management-en.md; pages/ohjeita-en.md:338-342