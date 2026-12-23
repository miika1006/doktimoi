## mn-01
Answer: 5 requests per minute, counted per IP address. Over the limit, the service returns HTTP 429.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: Error code 406. Compression is mandatory on all interfaces except weather camera images; send the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi, ja se poistetaan palvelusta kuuden kuukauden jälkeen.
Sources: pages/ohjeita.md:67-73; pages/ohjeita-en.md:71-77

## mn-05
Answer: 31 August 2017. The old SOAP interfaces had provided road traffic data for almost 10 years. They were replaced by the REST APIs.
Sources: _posts/2017-08-31-old-api-eol.md:14-22

## mn-06
Answer: The system stopped on 29.12.2017. These endpoints stopped updating:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`
- `/api/v1/data/fluency-history/{id}`: its history ends on 29.12.

In `/api/v1/data/free-flow-speeds`, the capital region free-flow speeds have not updated since 2010 and will not update. The endpoint's LAM station data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: Production applications were updated on 3.10.2017 between 10:24 and 11:02:
- Road (TIE), DPO-188: LAM station data also became available in Datex II format.
- Marine (MERI), DPO-196: BETA APIs got their own Controller.
Sources: _posts/2017-10-03-release.md:1-28

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat sekä menneet junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: Sijaintisyöte gtfs-rt-locations päivitetään 10 sekunnin välein. Muutostiedot gtfs-rt-updates (muutokset, ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: Six subsectors per Sm5 unit.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Tankkerin alkuperäiset arvot 80–89 muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, shown in the `limit` field. It may change as the amount of data grows.

To get the whole dataset at once, use the snapshot file, which is generated every minute:
- append `/all` to the URL, for example `/api/charging-network/v1/locations/statuses/all`, or
- set `limit=ALL`, which returns an HTTP 302 redirect to the snapshot endpoint.

The documents recommend calling the snapshot endpoint directly. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:46-105

## mn-14
Answer: Port Call v1 -rajapintoihin (`/api/port-call/v1/`) ei tule uutta dataa 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on saatavissa siihen asti. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer:
- **13.4.2027:** muut säätietojen v1-rajapinnat, kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat. DATEX II 2.2.3:n poisto siirtyi alun perin ilmoitetusta 20.10.2026:sta.
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.

Ennusteiden v1-rajapinnat poistuvat jo 3.11.2026.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin poistoksi ilmoitettiin 20.10.2026, mutta 27.10.2026 tiedotteen mukaan se siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. DATEX II 3.5 -rajapinnat pysyvät käytössä.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkittiin poistuvaksi 27.10.2026. Se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä. Syy on Väyläviraston järjestelmämuutokset.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-18

## mn-18
Answer: Anturi 5122 KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:50

## mn-19
Answer: Do not put personal information in the header, such as a person's name or email address. It should identify the user party and/or application. If you want several apps linked to you, use a nickname, for example `Junamies/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:44-58; pages/ohjeita.md:37-52

## mn-20
Answer: NOT DOCUMENTED. Ohjeiden mukaan taulukon rajat koskevat vain kyselyjä ilman otsikkoa ja otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", mutta tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:136-155; pages/ohjeita-en.md:137-156

## mn-24
Answer: Deprecations are announced in three ways:
- through the Digitraffic status service (status.digitraffic.fi);
- deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`;
- deprecated APIs and their sunset dates are listed on the Support → API changes page.

New beta APIs are announced on Google Groups and the website.
Sources: pages/ohjeita-en.md:71-98; pages/ohjeita.md:82-95

## mn-21
Answer: NOT DOCUMENTED. The documents give no price per call; they say the data is free to use without a contract with Fintraffic and may be used commercially under the Creative Commons 4.0 BY license, as long as the source is credited.
Sources: pages/palvelun-esittely-en.md:46-52; pages/kayttoehdot-en.md:11-14

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnuksia; ne kertovat vain, että sovellus tunnistetaan Digitraffic-User-otsikolla, että Authorization-otsikko saa kelikamerapyynnöt epäonnistumaan koodilla 400, ja että MQTT:tä voi kuunnella anonyymisti.
Sources: pages/ohjeita.md:37-52; pages/ohjeita-en.md:338-342; pages/afir-en.md:190-195

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; they say an Authorization header makes weathercam requests fail with code 400, and that AFIR MQTT can be used anonymously (with the shared credentials digitraffic / digitrafficPassword if your software needs them).
Sources: pages/ohjeita-en.md:338-342; pages/afir-en.md:190-195; pages/ohjeita-en.md:44-52