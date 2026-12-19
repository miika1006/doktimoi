## mn-01
Answer: 5 requests per minute, counted per IP address. This limit applies to requests sent without the Digitraffic-User header. With the header set, you can make more requests.
Sources: pages/ohjeita-en.md:137-156; pages/ohjeita.md:145-155

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kelikamerakuvia ilman Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:145-155

## mn-03
Answer: HTTP error code `406`. Compression is mandatory on all interfaces except weather camera images. You enable it by sending the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:117-133

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi ja poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti. Yksittäisillä rajapinnoilla aikataulu voi poiketa: esimerkiksi talvimerenkulun v1 palveli v2:n julkaisun jälkeen vain marraskuun loppuun, eikä sen data enää päivittynyt.
Sources: pages/ohjeita.md:62-76; pages/ohjeita-en.md:68-80; _posts/2025-11-05-winter-navigation-v2.md:1-21

## mn-05
Answer: On 31 August 2017. The old SOAP interfaces had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The capital region (PKS) travel time system stopped on 29.12.2017. After that:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- The history in `/api/v1/data/fluency-history/{id}` ends on 29.12.
- `/api/v1/data/free-flow-speeds` still contains the PKS free-flow speeds, but they have not been updated since 2010 and will not be. Its LAM-point data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The update ran on 3.10.2017 from 10:24 to 11:02 and made two changes:
- Road (TIE): DPO-188, LAM station data is also available in Datex II format.
- Marine (MERI): DPO-196, BETA APIs got their own Controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: Sijaintisyöte gtfs-rt-locations päivitetään 10 sekunnin välein. Muutostiedot gtfs-rt-updates (muutostiedot, ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: Six subsectors per Sm5 unit. For comparison, Sm1, Sm2 and Sm4 take four, and IC, P and S carriages take one.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Arvoon 80. Alkuperäiset arvot 80–89 muunnetaan arvoksi 80 (Tankkeri).
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:20-24

## mn-13
Answer: The page size is currently fixed at 500 and is shown in the `limit` field. It may change in the future. Pagination is cursor-based (`?cursor=<nextCursor>`).

To get the whole dataset at once, use the snapshot file, which is generated every minute. Either append `/all` to the URL (e.g. `/api/charging-network/v1/locations/statuses/all`) or use `?limit=ALL`. The `?limit=ALL` request returns an HTTP 302 redirect to the `/all` snapshot endpoint, so calling the snapshot endpoint directly is recommended. The same works for the Datex II endpoints (e.g. `/datex2-3.6/all`).
Sources: pages/afir-en.md:46-110

## mn-14
Answer: `/api/port-call/v1/` -rajapintoihin ei tule uutta dataa 1.1.2027 alkaen, ja ne poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Asiakirjoista löytyvät seuraavat:
- **13.4.2027:** muut säätietojen v1-rajapinnat (ennusteiden v1 poistui jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.

Sivua Rajapintojen muutokset, johon tiedotteet viittaavat, ei löytynyt haussa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Aiemmin ilmoitettu poistopäivä oli 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-25

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026. Se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-22

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1, yksikkö km/h. Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:41-50

## mn-19
Answer: Do not put any personal information, such as a person's name or email address, in the header. If you want several applications linked to you, use a nickname, e.g. `Junamies/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:54-57; pages/ohjeita.md:47-52

## mn-20
Answer: NOT DOCUMENTED. Ohjeissa sanotaan vain, että taulukon rajat koskevat kyselyitä ilman otsikkoa ja että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän, mutta tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:37-45, 145-155; pages/ohjeita-en.md:137-156

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:68-98; pages/ohjeita.md:62-95

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price. They say using Digitraffic data is free of charge and needs no agreement with Fintraffic, but users must follow the open data terms of use (CC 4.0 BY attribution). Commercial use is not discussed separately.
Sources: pages/palvelun-esittely.md:45-51; pages/kayttoehdot.md:53-59

## mn-22
Answer: NOT DOCUMENTED. Asiakirjoissa ei kuvata OAuth-tunnuksia. Niissä mainitaan vain Digitraffic-User-otsikko sovelluksen tunnistamiseen ja se, että Authorization-otsikon käyttö saa kelikamerapyynnöt epäonnistumaan koodilla 400. MQTT:tä voi kuunnella anonyymisti, ja tarvittaessa voi käyttää tunnusta digitraffic ja salasanaa digitrafficPassword.
Sources: pages/ohjeita-en.md:338-342; pages/ohjeita.md:37-45; pages/afir.md:192-197

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication. The only related note is that sending an Authorization header makes weathercam requests fail with code 400. Apps are identified with the Digitraffic-User header instead.
Sources: pages/ohjeita-en.md:338-342; pages/ohjeita-en.md:54-57