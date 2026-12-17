I have enough evidence for all 24 questions and am writing up the answers.

## mn-01
Answer: 5 requests per minute, counted per IP address. This limit applies to requests made without the Digitraffic-User header. Sending the header lets you make more requests.
Sources: pages/ohjeita-en.md:137-157

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee pyyntöjä, joissa ei ole Digitraffic-User-otsikkoa; otsikon kanssa kyselyjä saa tehdä enemmän. (Taulukko löytyi englanninkielisestä ohjeesta.)
Sources: pages/ohjeita-en.md:137-157

## mn-03
Answer: Error code `406`. Compression (`Accept-Encoding: gzip`) is required on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:119-125; pages/ohjeita.md:113-121

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha rajapinta merkitään vanhentuneeksi ja poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-76; pages/ohjeita-en.md:69-82

## mn-05
Answer: On 31 August 2017 (31.8.2017). The new REST interfaces replaced them.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The system was shut down on 29.12.2017. These endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`: stop updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`: stop updating.
- `/api/v1/data/fluency-history/{id}`: history ends on 29.12.

`/api/v1/data/free-flow-speeds` also contains capital-region free-flow speeds. Those have not been updated since 2010 and will not be updated, but the LAM-point data in that endpoint keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02.
- Road: DPO-188, LAM station data also made available in Datex II format.
- Marine: DPO-196, a separate Controller for the BETA interfaces.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:578-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit is six subsectors. For comparison, Sm1, Sm2 and Sm4 units are four subsectors, and IC, P and S carriages are one subsector each.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Tankkerin tyypit/lastikuvaukset 80–89 muunnetaan yleiseksi alustyypiksi 80 (Tankkeri).
Sources: pages/ais-kuvaus.md:26-39

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is fixed at 500 (the `limit` field), but it may change as the amount of data grows. Paging is cursor-based: you pass `?cursor=<nextCursor>`.

To get the whole dataset at once, fetch the snapshot file, which is generated every minute. Either set `limit=ALL` or append `/all` to the URL, for example `/api/charging-network/v1/locations/statuses/all`. A `?limit=ALL` request returns an HTTP 302 redirect to the snapshot endpoint, so using the `/all` endpoint directly is recommended. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:46-112

## mn-14
Answer: Port Call v1 -rajapintoihin (/api/port-call/v1/) ei tule enää uutta dataa 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: säätietojen v1-rajapinnat (paitsi ennusteiden v1-rajapinnat, jotka poistuvat jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat.
- 13.4.2027: DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa 1.1.2027 jälkeen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:1-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettiin, että ne poistuvat 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17; _posts/2026-08-18-road-datex2-3-7.md:27-33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:41-50

## mn-19
Answer: Do not send any personal information, such as a person's name or email address. If you want several applications linked to you, use a nickname instead, for example `Junamies/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:54-58; pages/ohjeita.md:47-52

## mn-20
Answer: NOT DOCUMENTED. Dokumenteissa sanotaan vain, että otsikon kanssa pyyntöjä saa tehdä enemmän; taulukon rajat (yleisesti 60/min, MQTT 5/min, kelikamerakuvat 60/min, infra- ja jeti-api 30/min) koskevat pyyntöjä ilman otsikkoa.
Sources: pages/ohjeita-en.md:137-157; pages/ohjeita.md:37-45

## mn-24
Answer: Deprecations are announced through three channels:
- The Digitraffic status service (status.digitraffic.fi).
- The HTTP headers `Deprecation` and `Sunset` returned by deprecated APIs, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- The Support → API changes page, which lists deprecated APIs and their sunset dates.

New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:69-98; pages/tukikanavat.md:18-21

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they only say the data is licensed under Creative Commons 4.0 BY, which allows commercial use as long as you credit the source.
Sources: pages/kayttoehdot-en.md:1-14; pages/ohjeita-en.md:137-157

## mn-22
Answer: NOT DOCUMENTED. Dokumentit eivät kuvaa OAuth-tunnuksia; ne kehottavat tunnistautumaan Digitraffic-User-otsikolla, ja AFIR-sivun mukaan MQTT-viestejä voi kuunnella anonyymisti (tarvittaessa tunnuksella digitraffic / digitrafficPassword).
Sources: pages/ohjeita.md:37-60; pages/afir.md:192-197

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; they say only that an Authorization header makes weathercam requests fail with code 400, and that applications identify themselves with the Digitraffic-User header.
Sources: pages/ohjeita-en.md:338-342; pages/ohjeita-en.md:44-52