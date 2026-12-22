## mn-01
Answer: Without the Digitraffic-User header, MQTT allows a maximum of 5 requests per minute, limited per IP address. If you send the header, you can make considerably more requests.
Sources: pages/ohjeita.md:136-155

## mn-02
Answer: Ilman Digitraffic-User-otsikkoa kelikamerakuviin saa tehdä enintään 60 kyselyä minuutissa, ja raja lasketaan IP-osoitteen mukaan. Otsikon kanssa kyselyitä saa tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: You get error code `406`. Compression is mandatory on all interfaces except weather camera images. To allow it, send `Accept-Encoding: gzip`; most libraries add this header automatically.
Sources: pages/ohjeita-en.md:117-125; pages/ohjeita.md:117-125

## mn-04
Answer: Vanha rajapintaversio on saatavilla vielä kuusi kuukautta, minkä jälkeen se poistetaan palvelusta. Uusi versio julkaistaan beta-vaiheen jälkeen, ja samalla vanha merkitään vanhentuneeksi. Kuuden kuukauden aikana vanhan rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75; pages/ohjeita-en.md:67-80

## mn-05
Answer: They reached end of life on 31 August 2017. They had provided road traffic data for almost 10 years, and from 2014 the data was also available as open data.
Sources: _posts/2017-08-31-old-api-eol.md:1-16

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29 December 2017. These endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`: data stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/{id}`: data stopped updating.
- `/api/v1/data/fluency-history/{id}`: history ends on 29 December.
- `/api/v1/data/free-flow-speeds`: its PKS free-flow speeds have not updated since 2010 and will not update. The TMS (LAM) station data in this endpoint keeps updating.

An extra production deployment was scheduled for 28 December 2017, 12:00–13:00.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The update ran on 3 October 2017 from 10:24 to 11:02.
- Road: DPO-188 made TMS (LAM) station data available in DATEX II format as well.
- Marine: DPO-196 gave the BETA APIs their own controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5.00. Se sisältää kaikki tulevat junat ja menneet junat viimeiseltä seitsemältä päivältä. Paketteja on kolme:
- `gtfs-all.zip`: kaikki junat.
- `gtfs-passenger.zip`: vain matkustajajunat.
- `gtfs-passenger-stops.zip`: matkustajajunat ja vain ne pysähdykset, joissa juna oikeasti pysähtyy.
Sources: pages/rautatieliikenne.md:578-596

## mn-09
Answer:
- `gtfs-rt-locations` (junien sijainnit) päivittyy 10 sekunnin välein.
- `gtfs-rt-updates` (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivittyy minuutin välein.

Syötteet ovat protobuf-muodossa, ja niitä vastaava GTFS-paketti on `gtfs-passenger-stops.zip`.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit takes up six subsectors. For comparison, one Sm1, Sm2 or Sm4 unit takes four subsectors, and one IC, P or S carriage takes one.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Tankkerin tyyppikoodit 80–89 muunnetaan arvoon 80 (Tankkeri).
Sources: pages/ais-kuvaus.md:26-39

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, shown in the `limit` field. This may change as the amount of data grows. Paging is cursor-based: add `?cursor=<nextCursor>` to get the next page; when `nextCursor` is null or missing, there are no more pages.

For the whole dataset at once, use the summary endpoints `/api/charging-network/v1/locations/statuses/all` or `/api/charging-network/v1/locations/statuses?limit=ALL`. The second one redirects.
Sources: pages/afir-en.md:46-90; pages/afir.md:92-105

## mn-14
Answer: Port Call v1 -rajapinnat (`/api/port-call/v1/`) poistuvat käytöstä 1.7.2027. Niihin ei tule enää uutta dataa 1.1.2027 alkaen. Historiatieto on vielä saatavissa.

Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen. Vuoden 2026 aikana v2:een tulee vain pilottiorganisaatioiden dataa, ja varsinainen tuotantokäyttö alkaa 1.1.2027.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Tiedotteissa mainitaan nämä vuonna 2027 poistuvat rajapinnat:
- **13.4.2027:** muut kuin ennusteiden säätietojen v1-rajapinnat ja kaikki liikennetiedotteiden v1-rajapinnat. Korvaavat v2-rajapinnat ovat jo käytössä.
- **13.4.2027:** DATEX II 2.2.3 -rajapinnat. Poisto siirtyi aiemmin ilmoitetusta päivästä 20.10.2026.
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.

Täydellinen lista on Rajapintojen muutokset -sivulla, jonka sisältöä hakemistossa ei näkynyt.
Sources: _posts/2026-10-27-road-deprecated-apis.md:14-27; _posts/2026-11-13-port-call-v1.md:19-22; pages/rajapintojen-muutokset.md:1-11

## mn-16
Answer: Uusimman tiedotteen (27.10.2026) mukaan DATEX II 2.2.3 -rajapinnat poistuvat 13.4.2027. Alun perin ilmoitettu päivä oli 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:20-25; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026. Se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (yksikkö km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:41-50

## mn-19
Answer: Don't send any personal data in the header, such as your name or email address. If you want several applications linked to you, use a nickname, for example `Digitraffic-User: Junamies/FoobarApp 1.0`. I read this in the Finnish guide.
Sources: pages/ohjeita.md:37-52

## mn-20
Answer: NOT DOCUMENTED. Ohjeiden mukaan otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän" kuin ilman sitä, mutta numeerista rajaa ei kerrota. Taulukon rajat (esim. yleisraja 60/min, MQTT 5/min) koskevat vain kyselyitä ilman otsikkoa.
Sources: pages/ohjeita.md:39-41, 136-155

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the "Support → API changes" page. New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:67-98; pages/ohjeita.md:77-95

## mn-21
Answer: NOT DOCUMENTED. The documents give no price per API call; they say using the data is free, needs no contract with Fintraffic, and is licensed under CC 4.0 BY, which allows commercial use as long as you credit the source.
Sources: pages/palvelun-esittely-en.md:46-52; pages/kayttoehdot-en.md:11-14; pages/palvelun-esittely.md:45-51

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnusten hakua. Niissä mainitaan vain piilotettu kehityskohde "User Management and API keys" (DPO-1680) ja kerrotaan, että Authorization-otsikko kaataa kelikamerapyynnöt koodilla 400. Muuten rajapintojen käyttöön ei tarvita sopimusta, ja käyttäjä tunnistetaan Digitraffic-User-otsikolla.
Sources: _developments/yleinen-digitraffic-user-management-en.md:1-14; pages/ohjeita-en.md:338-342; pages/ohjeita.md:37-45

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer token or authentication flow. They only say that sending an Authorization header makes weathercam requests fail with code 400, and that API keys are a hidden planned development item. Users identify themselves with the Digitraffic-User header.
Sources: pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14