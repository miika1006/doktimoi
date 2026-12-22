## mn-01
Answer: Without the Digitraffic-User header, MQTT allows 5 requests per minute, counted per IP address. Setting the header lets you make more requests.
Sources: pages/ohjeita-en.md:144-153; pages/ohjeita.md:138-155

## mn-02
Answer: Ilman Digitraffic-User-otsikkoa kelikamerakuviin saa tehdä 60 kyselyä minuutissa, ja raja lasketaan IP-osoitteen mukaan. Kun raja ylittyy, palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:138-155

## mn-03
Answer: The service returns error code 406. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Kun uusi versio julkaistaan, vanha versio merkitään vanhentuneeksi ja se on saatavilla vielä kuusi kuukautta. Sen jälkeen se poistetaan palvelusta. Tänä aikana tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75; pages/ohjeita-en.md:67-79

## mn-05
Answer: The old SOAP interfaces reached end of life on 31.8.2017. They had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:1-16

## mn-06
Answer: When the capital region (PKS) travel time system shut down on 29.12.2017, these endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}` history ends on 29.12.
- `/api/v1/data/free-flow-speeds` still contains PKS free-flow speeds, but these have not been updated since 2010 and will not be. The endpoint's LAM station data keeps updating.

Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02. The changes were:
- Road (TIE): DPO-188, LAM station data also available in Datex II format.
- Marine (MERI): DPO-196, a separate controller for BETA APIs.

Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat sekä menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:595-596

## mn-09
Answer: Sijaintisyöte gtfs-rt-locations päivitetään 10 sekunnin välein. Muutostiedot gtfs-rt-updates (ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit takes up six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkerin alkuperäiset arvot 80–89 muunnetaan arvoksi 80 (Tankkeri).
Sources: pages/ais-kuvaus.md:28-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, which the `limit` field shows; it may change as the amount of data grows. To get everything at once, use the snapshots, which are generated every minute. Add `/all` to the URL, for example `/api/charging-network/v1/locations/statuses/all`, or use `?limit=ALL`. The `?limit=ALL` request returns an HTTP 302 redirect to the `/all` snapshot, so calling `/all` directly is recommended. The same applies to the Datex II APIs, for example `/datex2-3.6/all`.
Sources: pages/afir-en.md:77-90; pages/afir.md:94-107

## mn-14
Answer: Port Call v1 -rajapintoihin (/api/port-call/v1/) ei tule uutta dataa 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavilla. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat seuraavat rajapinnat:
- 13.4.2027: muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat.
- 13.4.2027: DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 (/api/port-call/v1/). Niihin ei tule uutta dataa jo 1.1.2027 alkaen.

Sources: _posts/2026-10-27-road-deprecated-apis.md:1-27; _posts/2026-11-13-port-call-v1.md:21-22

## mn-16
Answer: DATEX II 2.2.3 -rajapinnat poistuvat 13.4.2027. Alun perin poistumispäiväksi ilmoitettiin 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:20-27; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkittiin poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (yksikkö km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not put any personal information (PII) in the header, such as a person's name or email address. If you want several apps linked to you, use a nickname, for example `Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:35-51

## mn-20
Answer: NOT DOCUMENTED. Ohjeiden mukaan taulukon rajat (esim. yleisraja 60/min) koskevat vain kyselyjä ilman otsikkoa, ja otsikon kanssa kyselyjä voi tehdä "huomattavasti enemmän", mutta tarkkaa lukua ei kerrota.
Sources: pages/ohjeita.md:39-45; pages/ohjeita.md:138-155

## mn-24
Answer: Users are told in three ways:
- Deprecation notices are given through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.

New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:67-98

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they say using Digitraffic data is free of charge and needs no agreement with Fintraffic, but users must follow the open data terms of use (CC 4.0 BY).
Sources: pages/palvelun-esittely.md:45-51; pages/kayttoehdot.md:53-59

## mn-22
Answer: NOT DOCUMENTED. OAuth-tunnusta ei mainita; ohjeiden mukaan käyttäjä tunnistetaan Digitraffic-User-otsikolla, ja Authorization-otsikon käyttö saa kelikamerapyynnöt epäonnistumaan koodilla 400.
Sources: pages/ohjeita.md:39-52; pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14

## mn-23
Answer: NOT DOCUMENTED. Bearer tokens are not mentioned; the APIs only ask for the Digitraffic-User header, an Authorization header makes weathercam requests fail with 400, and user management with API keys appears only as a hidden development item.
Sources: pages/ohjeita-en.md:46-58; pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14