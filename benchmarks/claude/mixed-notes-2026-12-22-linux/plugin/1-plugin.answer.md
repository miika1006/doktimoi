## mn-01
Answer: 5 requests per minute per IP address. That limit applies to requests without the Digitraffic-User header, and setting the header lets you make more. Going over the limit returns error code 429.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa; otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-157

## mn-03
Answer: Error code 406. Compression is mandatory on all interfaces except weather camera images. To allow it, include the `Accept-Encoding: gzip` header; most libraries add it automatically.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi ja poistetaan palvelusta kuuden kuukauden kuluttua. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75; pages/ohjeita-en.md:66-80

## mn-05
Answer: On 31 August 2017 (31.8.2017). The old SOAP interfaces had provided road traffic data for almost 10 years, and the data had been open data since 2014.
Sources: _posts/2017-08-31-old-api-eol.md:1-16

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29 December 2017. After that:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- The history in `/api/v1/data/fluency-history/{id}` ends on 29 December.
- In `/api/v1/data/free-flow-speeds`, the capital region free-flow speeds have not been updated since 2010 and will not be updated. The LAM point data in that endpoint continues to update.

An extra production installation was scheduled for 28 December 2017 between 12:00 and 13:00.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The update ran on 3 October 2017 from 10:24 to 11:02.
- Road (TIE): DPO-188 – LAM station data became available in Datex II format as well.
- Marine (MERI): DPO-196 – the BETA interfaces got their own Controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat sekä menneet junat viimeiseltä seitsemältä päivältä. Paketteja on kolme:
- gtfs-all.zip: kaikki junat.
- gtfs-passenger.zip: vain matkustajajunat.
- gtfs-passenger-stops.zip: matkustajajunat ja vain ne pysähdykset, joissa juna oikeasti pysähtyy.
Sources: pages/rautatieliikenne.md:578-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein. Molemmat syötteet ovat protobuf-muodossa.
Sources: pages/rautatieliikenne.md:598-603

## mn-10
Answer: Six subsectors per Sm5 unit. For comparison, Sm1, Sm2 and Sm4 units take four subsectors each, and IC, P and S carriages take one each.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Tankkerin alkuperäiset arvot 80–89 muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, shown in the `limit` field, but it may change as the amount of data grows. Pagination is cursor-based: pass `?cursor=<nextCursor>` to get the next page, and a `null` or missing `nextCursor` means there are no more pages.

For the full dataset in one request, use the snapshot file, which is generated every minute. Either append `/all` to the URL (e.g. `/api/charging-network/v1/locations/statuses/all`) or set `limit=ALL`. A `?limit=ALL` request gets an HTTP 302 redirect to the snapshot endpoint, so using the `/all` endpoint directly is recommended. The same applies to the Datex II endpoints (e.g. `/datex2-3.6/all`).
Sources: pages/afir-en.md:46-111

## mn-14
Answer: Rajapinnoista `/api/port-call/v1/` ei tule enää uutta dataa 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on edelleen saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen, ja niiden varsinainen tuotantokäyttö alkaa 1.1.2027.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- **13.4.2027:** säätietojen v1-rajapinnat (paitsi ennusteiden v1-rajapinnat, jotka poistuvat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`), joihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Poistoksi ilmoitettiin alun perin 20.10.2026, mutta se siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen poiston kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkittiin poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-18

## mn-18
Answer: Laskennallinen anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:41-50

## mn-19
Answer: Do not put any personally identifiable information (PII) in it, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname instead, e.g. `Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:35-62

## mn-20
Answer: NOT DOCUMENTED. Ohjeissa sanotaan vain, että taulukon rajat (esim. yleisraja 60/min ja MQTT 5/min) koskevat kyselyitä ilman otsikkoa ja että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän; tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:39-45, 136-157; pages/ohjeita-en.md:137-156

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups. Status updates can also be followed through an ATOM subscription.
Sources: pages/ohjeita-en.md:64-104

## mn-21
Answer: NOT DOCUMENTED. The documents give no price per API call; the only "price" found is a field on the form for reporting your own application.
Sources: pages/ohjeita-en.md:24-156; pages/ilmoita-oma-sovellus-en.md:18-30

## mn-22
Answer: NOT DOCUMENTED. Ohjeissa ei kuvata OAuth-tunnusta; sovellus tunnistetaan Digitraffic-User-otsikolla, kelikamerakuvien haussa ei tueta Authorization-otsikkoa (käyttö johtaa vastaukseen 400), ja MQTT:tä voi käyttää anonyymisti tai julkisella tunnuksella digitraffic / digitrafficPassword.
Sources: pages/ohjeita.md:39-60, 386-390; pages/afir.md:192-197

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; applications are identified with the Digitraffic-User header, and sending an Authorization header with weathercam requests makes them fail with code 400.
Sources: pages/ohjeita-en.md:44-62, 338-342