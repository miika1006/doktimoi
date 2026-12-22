## mn-01
Answer: 5 requests per minute, counted per IP. The limits in the table apply to requests sent without the Digitraffic-User header. If you go over the limit, the service returns error code 429.
Sources: pages/ohjeita-en.md:139-156

## mn-02
Answer: Kelikamerakuviin saa tehdä 60 kyselyä minuutissa IP-osoitetta kohden. Taulukon rajat koskevat pyyntöjä, joissa ei ole Digitraffic-User-otsikkoa. Otsikon kanssa kyselyjä saa tehdä enemmän. Jos raja ylittyy, palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita-en.md:139-156

## mn-03
Answer: Error code 406. Compression is mandatory on all interfaces except weather camera images. To allow it, send the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Vanha rajapintaversio on saatavilla vielä kuusi kuukautta, minkä jälkeen se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:66-76

## mn-05
Answer: On 31 August 2017 (31.8.2017). The old SOAP interfaces had provided road traffic data for almost 10 years. The documents point users to the new REST interfaces instead.
Sources: _posts/2017-08-31-old-api-eol.md:13-22

## mn-06
Answer: The capital region (PKS) travel time system stopped on 29.12.2017. After that:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- The history in `/api/v1/data/fluency-history/{id}` ends on 29.12.
- `/api/v1/data/free-flow-speeds` still contains the PKS free-flow speeds, which have not updated since 2010 and will not update. The LAM point data in that endpoint continues to update.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:13-32

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02. Road (TIE): DPO-188, LAM station data also made available in Datex II format. Marine (MERI): DPO-196, a separate controller for the BETA interfaces.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä. Paketit ovat:
- gtfs-all.zip: kaikki junat
- gtfs-passenger.zip: matkustajajunat
- gtfs-passenger-stops.zip: matkustajajunat ja vain ne pysähdykset, joissa juna oikeasti pysähtyy
Sources: pages/rautatieliikenne.md:590-599

## mn-09
Answer: gtfs-rt-locations sisältää junien sijainnit, ja se päivitetään 10 sekunnin välein. gtfs-rt-updates sisältää muutostiedot, ennusteet, toteumatiedot ja perumiset, ja se päivitetään minuutin välein. Reaaliaikafeediä vastaava GTFS-paketti on gtfs-passenger-stops.zip.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit takes up six subsectors. For comparison, Sm1, Sm2 and Sm4 units take four, and IC, P and S carriages take one each.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkerin alkuperäiset arvot 80–89 muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, shown in the `limit` field, but it may change as the amount of data grows. Paging is cursor-based: add `?cursor=<nextCursor>` to get the next page. When `nextCursor` is null or missing, there are no more pages.

To get the whole dataset at once, use the snapshot file, which is generated every minute. Either set `limit=ALL` or append `/all` to the URL. A request with `?limit=ALL` returns a 302 redirect to `/api/charging-network/v1/locations/statuses/all`. The documents recommend calling the snapshot endpoint directly. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:46-101

## mn-14
Answer: 1.1.2027 alkaen /api/port-call/v1/ -rajapintoihin ei tule enää uutta dataa, ja 1.7.2027 rajapinnat poistuvat käytöstä. Historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:13-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä tiepuolen DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa 1.1.2027 jälkeen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:1-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alkuperäinen poistumispäivä oli 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:20-27; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:13-17; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:13-22

## mn-18
Answer: Anturi 5122 eli KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (yksikkö km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not put any personal information (PII), such as a person's name or email address, in the header. If you want several apps to be identified as yours, use a nickname, for example `Digitraffic-User: Junamies/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-56

## mn-20
Answer: NOT DOCUMENTED. Ohjeiden mukaan taulukon rajat koskevat pyyntöjä ilman otsikkoa ja otsikon kanssa pyyntöjä voi tehdä enemmän tai tiheämmin, mutta lukua ei kerrota; otsikon lisäämällä palvelua voi käyttää kuten ennen kuristusta.
Sources: pages/ohjeita-en.md:137-156; pages/ohjeita.md:39-45; _posts/2024-12-03-api-throttles-turned-on-en.md:1-21

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:59-85; pages/ohjeita.md:62-95

## mn-21
Answer: NOT DOCUMENTED. The documents give no price per call; they say using the data is free and needs no agreement with Fintraffic, and the CC 4.0 BY license allows commercial use as long as the source is credited.
Sources: pages/palvelun-esittely.md:45-51; pages/kayttoehdot-en.md:11-14

## mn-22
Answer: NOT DOCUMENTED. Dokumentaatio ei kuvaa OAuth-tunnusta: rajapinnat tunnistetaan Digitraffic-User-otsikolla, kehitysmerkintä mainitsee vain tulevan käyttäjähallinnan ja API-avaimet (status hidden), ja kelikamerapyynnöt epäonnistuvat koodilla 400, jos niissä on Authorization-otsikko.
Sources: pages/ohjeita.md:24-60; _developments/yleinen-digitraffic-user-management-en.md:1-14; pages/ohjeita-en.md:340-342

## mn-23
Answer: NOT DOCUMENTED. No bearer-token procedure is described: users identify themselves with the Digitraffic-User header, an entry marked hidden only mentions planned user management and API keys, and weathercam requests fail with code 400 if they include an Authorization header.
Sources: pages/ohjeita-en.md:22-56; pages/ohjeita-en.md:340-342; _developments/yleinen-digitraffic-user-management-en.md:1-14