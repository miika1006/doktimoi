## mn-01
Answer: 5 requests per minute, limited per IP address. This limit applies to requests without the Digitraffic-User header. If you go over it, the service returns error 429.
Sources: pages/ohjeita-en.md:137-155

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Jos raja ylittyy, palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: Error code 406. Compression is mandatory on all interfaces except weather camera images. To use it, send the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kuusi kuukautta, minkä jälkeen vanha versio poistetaan palvelusta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virhekorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:67-73; pages/ohjeita-en.md:71-80

## mn-05
Answer: On 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years, and the new REST APIs replaced them.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29.12.2017. These endpoints were affected:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`: data stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/{id}`: data stopped updating.
- `/api/v1/data/fluency-history/{id}`: history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: its PKS free-flow speeds had not updated since 2010 and will not update. Its TMS (LAM) point data keeps updating.

An extra production deployment was done on 28.12.2017 at 12:00–13:00.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production update ran on 3.10.2017 from 10:24 to 11:02. The changes were:
- Road: DPO-188, TMS (LAM) station data also provided in DATEX II format.
- Marine: DPO-196, a separate controller for BETA APIs.
Sources: _posts/2017-10-03-release.md:1-30

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat sekä menneet junat viimeiseltä seitsemältä päivältä. Englanninkielisen sivun mukaan paketit ovat valmiina viimeistään klo 7:00.
Sources: pages/rautatieliikenne.md:590-599; pages/rautatieliikenne-en.md:160-163

## mn-09
Answer: Sijaintisyöte (gtfs-rt-locations) päivitetään 10 sekunnin välein. Muutostiedot (gtfs-rt-updates: muutokset, ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:601-604

## mn-10
Answer: Six subsectors per Sm5 unit.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Tankkerin alkuperäiset arvot 80–89 muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:19-24

## mn-13
Answer: The page size is currently fixed at 500, shown in the `limit` field, but it may change as the amount of data grows. Paging uses a cursor: add `?cursor=<nextCursor>` to get the next page.

To get the whole dataset at once, use the snapshot file, which is generated every minute. Either append `/all` to the URL or set `limit=ALL`. A `?limit=ALL` request returns an HTTP 302 redirect to the snapshot endpoint, so calling the snapshot endpoint directly is recommended. The same applies to the DATEX II endpoints.
Sources: pages/afir-en.md:46-101

## mn-14
Answer: Uutta dataa ei tule enää 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on yhä saatavilla. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- **13.4.2027:** säätietojen v1-rajapinnat (paitsi ennusteiden v1, joka poistui jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat ja DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 jälkeen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettiin poistopäiväksi 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkittiin poistuvaksi 27.10.2026. Se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-18

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not put any personal information in it, such as a person's name or email address. The header should identify the user party and/or the application.
Sources: pages/ohjeita-en.md:44-58

## mn-20
Answer: NOT DOCUMENTED. Ohjeiden mukaan otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän, mutta tarkkaa lukua ei kerrota; taulukon rajat (esim. yleisraja 60/min, MQTT 5/min) koskevat vain kyselyitä ilman otsikkoa.
Sources: pages/ohjeita.md:37-45,136-155; _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are listed on the Support → API changes page. New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98; pages/tukikanavat-en.md:18-21

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they say the data is free to use without a contract, licensed under CC BY 4.0, which allows commercial use as long as you credit the source.
Sources: pages/palvelun-esittely-en.md:43-52; pages/kayttoehdot-en.md:1-14

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei mainita OAuth-tunnuksia; ne sanovat vain, että Authorization-otsikkoa ei tueta kelikamerakuvien haussa ja se aiheuttaa virheen 400, ja käyttäjä tunnistetaan Digitraffic-User-otsikolla.
Sources: pages/ohjeita.md:37-45,386-390

## mn-23
Answer: NOT DOCUMENTED. The documents do not describe bearer tokens; they say only that an Authorization header makes weathercam requests fail with code 400, and they recommend the Digitraffic-User header to identify your application.
Sources: pages/ohjeita-en.md:44-58,338-342