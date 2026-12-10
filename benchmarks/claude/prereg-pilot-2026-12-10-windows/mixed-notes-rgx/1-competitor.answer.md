## mn-01
Answer: 5 requests per minute, limited per IP address. The limits in the table apply to requests without the Digitraffic-User header. With the header you can make more requests.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: Kelikamerakuviin saa tehdä enintään 60 kyselyä minuutissa IP-osoitetta kohden ilman Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-156

## mn-03
Answer: HTTP `406`. Compression is mandatory on all interfaces except weather camera images. To enable it, send `Accept-Encoding: gzip`.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kuusi kuukautta uuden version julkaisun jälkeen, minkä jälkeen vanha versio poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75; pages/ohjeita-en.md:71-80

## mn-05
Answer: 31 August 2017 (31.8.2017). The old SOAP interfaces had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:14-16

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29.12.2017. Data stopped updating on `/api/v1/data/fluency-current`, `/api/v1/data/fluency-current/{id}`, `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`. The history in `/api/v1/data/fluency-history/{id}` ends on 29.12. The PKS free-flow speeds in `/api/v1/data/free-flow-speeds` have not updated since 2010 and will not update, but the LAM point data in that endpoint keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-29

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02, with two changes:
- Road: DPO-188, LAM station data also in Datex II format.
- Marine: DPO-196, a separate Controller for the BETA APIs.
Sources: _posts/2017-10-03-release.md:2-24

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat sekä menneet junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit takes up six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkerin alustyyppiarvot 80–89 muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size (`limit`) is currently fixed at 500, but it may change as the amount of data grows. To get the whole dataset at once, either append `/all` to the URL or set `limit=ALL`. Both return a snapshot that is generated every minute, and the same applies to the Datex II endpoints. A `?limit=ALL` request returns an HTTP 302 redirect to the `/all` snapshot endpoint, so calling the `/all` endpoint directly is recommended. Example: `/api/charging-network/v1/locations/statuses/all`.
Sources: pages/afir-en.md:87-110

## mn-14
Answer: 1.1.2027 alkaen /api/port-call/v1/ -rajapinnoista ei tule enää uutta dataa, mutta historiatieto on yhä saatavilla. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer: Vuonna 2027 poistuvat seuraavat rajapinnat:
- **13.4.2027:** muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuvat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** /api/port-call/v1/ -rajapinnat. Niihin ei tule uutta dataa enää 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-24; _posts/2026-11-13-port-call-v1.md:21-22

## mn-16
Answer: 13.4.2027. Poistumispäiväksi ilmoitettiin aiemmin 20.10.2026, mutta poisto siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:23-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:2

## mn-17
Answer: Ei ole. SSE-datan jakelu on päättynyt Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä rajapinta enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (anturi 5122, yksikkö km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:50

## mn-19
Answer: No personal information, such as a person's name or email address, and no PII in general. To be identified as the owner of several apps, use a nickname, e.g. `Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-38, 54-57

## mn-20
Answer: NOT DOCUMENTED. Ohjeiden taulukon rajat (esim. yleisraja 60/min, MQTT 5/min) koskevat vain kyselyitä ilman Digitraffic-User-otsikkoa, ja otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän" ilman tarkkaa lukua.
Sources: pages/ohjeita.md:136-156; pages/ohjeita-en.md:44-48, 137-156

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98; pages/ohjeita.md:78-95

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they say using the data is free of charge and needs no agreement with Fintraffic. The data is licensed under CC BY 4.0, which allows commercial use as long as you credit the source.
Sources: pages/palvelun-esittely.md:45-51; pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. Ohjeissa ei kuvata OAuth-tunnuksen hakemista. Ne neuvovat käyttämään tunnistautumiseen Digitraffic-User-otsikkoa ja varoittavat, että Authorization-otsikko saa kelikamerapyynnöt epäonnistumaan koodilla 400. Lisäksi on vain piilotettu kehityskohde "User Management and API keys" ilman ohjeita.
Sources: pages/ohjeita.md:37-59; pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer token. They identify API users only through the Digitraffic-User header, and they say an Authorization header makes weathercam requests fail with code 400. The only related item is a hidden planned development, "User Management and API keys", with no instructions.
Sources: pages/ohjeita-en.md:44-65, 338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14