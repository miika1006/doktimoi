## mn-01
Answer: Without the Digitraffic-User header, MQTT allows 5 requests per minute, counted per IP address. Over the limit, the service returns error code 429. Setting the header lets you make more requests.
Sources: pages/ohjeita-en.md:137-157; pages/ohjeita.md:138-155

## mn-02
Answer: Ilman Digitraffic-User-otsikkoa kelikamerakuviin saa tehdä 60 kyselyä minuutissa, ja raja lasketaan IP-osoitteen mukaan. Rajan ylittyessä palvelu palauttaa virhekoodin 429. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:138-155

## mn-03
Answer: You get error code 406. Compression is mandatory on all interfaces except weather camera images. To allow it, include the header `Accept-Encoding: gzip`.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Vanha rajapintaversio on saatavilla vielä kuusi kuukautta, minkä jälkeen se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:67-75; pages/ohjeita-en.md:71-80

## mn-05
Answer: They reached end of life on 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:1-16

## mn-06
Answer: The system stopped on 29 December 2017. After that, these endpoints stopped updating:
- `/api/v1/data/fluency-current`
- `/api/v1/data/fluency-current/{id}`
- `/api/v1/data/fluency-history-previous-day`
- `/api/v1/data/fluency-history-previous-day/{id}`

The history in `/api/v1/data/fluency-history/{id}` ends on 29.12. In `/api/v1/data/free-flow-speeds`, the capital region free-flow speeds have not been updated since 2010 and will not be, but its LAM point data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The update ran from 10:24 to 11:02.
- Road (TIE): DPO-188, LAM station data also became available in Datex II format.
- Marine (MERI): DPO-196, BETA APIs got their own controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat sekä menneet junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-603

## mn-10
Answer: One Sm5 unit takes up six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkerin alkuperäiset arvot 80–89 muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, but it may change as the amount of data grows. Pagination uses a cursor: pass `?cursor=<nextCursor>` to get the next page. When `nextCursor` is null or missing, there are no more pages.

To get the whole dataset at once, use the snapshot file, which is generated every minute. Either set `limit=ALL` or append `/all` to the URL, for example `/api/charging-network/v1/locations/statuses/all`. A request with `?limit=ALL` returns an HTTP 302 redirect to the snapshot endpoint, so calling the snapshot endpoint directly is recommended. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:46-105

## mn-14
Answer: 1.1.2027 alkaen /api/port-call/v1/-rajapintoihin ei tule enää uutta dataa, mutta historiatieto on vielä saatavissa. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: muut säätietojen v1-rajapinnat (eli ne, joita ei poistettu jo 3.11.2026 ennusteiden v1-rajapintojen mukana) ja kaikki liikennetiedotteiden v1-rajapinnat.
- 13.4.2027: DATEX II 2.2.3 -rajapinnat. Poisto siirtyi aiemmin ilmoitetusta päivästä 20.10.2026.
- 1.7.2027: Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:1-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: Tiepuolen DATEX II 2.2.3 -rajapinnat poistuvat 13.4.2027. Alun perin poistopäiväksi ilmoitettiin 20.10.2026, mutta poisto siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:20-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (yksikkö km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not put any personally identifiable information in it, such as a person's name or email address. If you want several apps linked to you, use a nickname, for example `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:24-56

## mn-20
Answer: NOT DOCUMENTED. Ohjeissa kerrotaan vain ilman otsikkoa tehtävien kyselyiden rajat (esim. yleisrajoitus 60/min, MQTT 5/min) ja todetaan, että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", mutta tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:39-45, 138-155; _posts/2024-12-03-api-throttles-turned-on.md:1-20

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the page Support → API changes. New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:71-98; pages/ohjeita.md:77-95

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they say using the data is free and needs no contract with Fintraffic, and the CC BY 4.0 licence allows commercial use as long as you credit the source.
Sources: pages/palvelun-esittely-en.md:46-52; pages/kayttoehdot-en.md:1-14

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnuksia; ne kertovat vain, että tietojen käyttö on maksutonta ilman sopimusta, että sovellus tunnistetaan Digitraffic-User-otsikolla ja että MQTT-viestejä voi kuunnella anonyymisti (tarvittaessa tunnuksella digitraffic / digitrafficPassword).
Sources: pages/ohjeita.md:39-52; pages/palvelun-esittely.md:45-51; pages/afir.md:192-197

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; the only related note is that weathercam requests sent with an Authorization header fail with code 400, and that apps are identified with the Digitraffic-User header.
Sources: pages/ohjeita-en.md:338-342, 24-56