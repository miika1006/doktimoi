## mn-01
Answer: 5 requests per minute, counted per IP address. The limit is for requests sent without the Digitraffic-User header, and you can make more requests with the header. If you go over the limit, the service returns error code 429.
Sources: pages/ohjeita-en.md:137-155

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: HTTP 406. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kun uusi versio julkaistaan, vanha versio merkitään vanhentuneeksi. Se on saatavilla vielä kuusi kuukautta, jonka jälkeen se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:67-76; pages/ohjeita-en.md:71-77

## mn-05
Answer: 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29.12.2017. The affected endpoints were:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}` history ended on 29.12.
- `/api/v1/data/free-flow-speeds`: the PKS free-flow speeds had not updated since 2010 and will not update in future, but its TMS (LAM) point data continues to update.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production applications were updated on 3.10.2017 from 10:24 to 11:02.
- Road: DPO-188, TMS (LAM) station data is also provided in DATEX II format.
- Marine: DPO-196, BETA APIs got their own controller.
Sources: _posts/2017-10-03-release.md:1-28

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-599

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:601-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors. For comparison, IC, P and S carriages take 1 subsector each, and Sm1, Sm2 and Sm4 units take 4.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Alkuperäiset arvot 80–89 muunnetaan arvoksi 80 (Tankkeri).
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500 and is shown in the `limit` field. It may change as the amount of data grows. To get the full dataset at once, use the snapshot file, which is generated every minute: set `limit=ALL` or append `/all` to the URL. The same applies to the DATEX II endpoints. A `?limit=ALL` request returns an HTTP 302 redirect to the snapshot endpoint (e.g. `/api/charging-network/v1/locations/statuses/all`), so calling the snapshot endpoint directly is recommended.
Sources: pages/afir-en.md:46-101

## mn-14
Answer: Port Call v1 -rajapintoihin (/api/port-call/v1/) ei tule uutta dataa 1.1.2027 alkaen, mutta historiatieto on vielä saatavilla. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer:
- 13.4.2027: säätietojen v1-rajapinnat (paitsi ennusteiden v1-rajapinnat, jotka poistuvat jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat.
- 13.4.2027: DATEX II 2.2.3 -rajapinnat. Niiden piti alun perin poistua 20.10.2026.
- 1.7.2027: Port Call v1 -rajapinnat. Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027, samana päivänä kuin liikennetiedotteiden v1-rajapinnat. Aiemmin ilmoitettu päivä oli 20.10.2026, mutta poisto siirrettiin.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkittiin poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-18

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:50

## mn-19
Answer: Do not send any personal information in the header, such as a person's name or email address. The header should identify the user party and/or application, for example `Fintraffic/Liikennetilanne`.
Sources: pages/ohjeita-en.md:44-58

## mn-20
Answer: NOT DOCUMENTED. Ohjeiden mukaan taulukon rajat (esim. yleisraja 60/min, MQTT 5/min) koskevat vain kyselyitä ilman otsikkoa, ja otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", mutta tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:37-45; pages/ohjeita.md:136-155

## mn-24
Answer: Users are told in three ways:
- Deprecations are announced through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.

New API versions are also announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:87-98; pages/ohjeita.md:78-95; pages/tukikanavat.md:18-21

## mn-21
Answer: NOT DOCUMENTED. The terms of service say the data is licensed under Creative Commons 4.0 BY and may be used commercially as long as you credit the source; no per-call price is mentioned.
Sources: pages/kayttoehdot-en.md:1-14

## mn-22
Answer: NOT DOCUMENTED. Dokumentaatio ei kuvaa OAuth-tunnusta; käyttäjä tunnistetaan Digitraffic-User-otsikolla, ja ohjeissa todetaan, että Authorization-otsikko saa kelikamerakyselyt epäonnistumaan (virhe 400).
Sources: pages/ohjeita.md:37-45; pages/ohjeita-en.md:338-342

## mn-23
Answer: NOT DOCUMENTED. The docs describe no bearer token; users are identified with the Digitraffic-User header, and the FAQ says sending an Authorization header makes weathercam requests fail with code 400.
Sources: pages/ohjeita-en.md:44-58; pages/ohjeita-en.md:338-342