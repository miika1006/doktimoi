## mn-01
Answer: 5 requests per minute per IP address. The limits in this table apply to requests sent without the Digitraffic-User header. The service returns error code 429 when you go over the limit.
Sources: pages/ohjeita-en.md:139-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Taulukon rajat koskevat kyselyitä, joissa Digitraffic-User-otsikkoa ei ole mukana. Kun raja ylittyy, palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: Error code 406. Compression is mandatory on all interfaces except weather camera images, so send the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Vanha versio on saatavilla vielä kuusi kuukautta uuden version julkaisun jälkeen, ja sitten se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:67-75

## mn-05
Answer: On 31 August 2017. They had provided road traffic data for almost 10 years, and since 2014 the data was also available as open data.
Sources: _posts/2017-08-31-old-api-eol.md:1-16

## mn-06
Answer: The system stopped on 29 December 2017, and these endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}`: the history ends on 29 December.
- `/api/v1/data/free-flow-speeds`: its capital region free-flow speeds have not been updated since 2010 and will not be updated. The LAM point data in this endpoint continues to update.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The update ran from 10:24 to 11:02. Road (TIE): DPO-188, LAM station data is now also available in DATEX II format. Marine (MERI): DPO-196, BETA interfaces got their own Controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5.00. Se sisältää kaikki tulevat junat ja menneet junat viimeiseltä seitsemältä päivältä. Paketit ovat gtfs-all.zip (kaikki junat), gtfs-passenger.zip (vain matkustajajunat) ja gtfs-passenger-stops.zip (matkustajajunat ja vain pysähdykset, joissa juna oikeasti pysähtyy).
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkerityypit 80–89 muunnetaan arvoksi 80 (Tanker).
Sources: pages/ais-kuvaus-en.md:20-38

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24, pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, but it may change as the amount of data grows. Pagination is cursor-based: add `?cursor=<nextCursor>` to get the next page. When `nextCursor` is null or missing, there are no more pages. To get the whole dataset at once, use the snapshot file generated every minute, either by appending `/all` to the URL or by setting `limit=ALL`. Calling `?limit=ALL` returns an HTTP 302 redirect to the `/all` snapshot endpoint, so using the `/all` endpoint directly is recommended. The same applies to the DATEX II endpoints, for example `/api/charging-network/v1/locations/statuses/all`.
Sources: pages/afir-en.md:48-108

## mn-14
Answer: Rajapintoihin `/api/port-call/v1/` ei tule uutta dataa 1.1.2027 alkaen, mutta historiatieto on vielä saatavilla. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer:
- 13.4.2027: säätietojen muut v1-rajapinnat (ennusteiden v1-rajapinnat poistuvat jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat.
- 13.4.2027: DATEX II 2.2.3 -rajapinnat.
- Port Call v1 (`/api/port-call/v1/`): uutta dataa ei tule 1.1.2027 alkaen, ja rajapinnat poistuvat 1.7.2027.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27, _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin poistopäiväksi ilmoitettiin 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:20-27, _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-18

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (yksikkö km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not put any personal information (PII), such as a person's name or email address, in the header. If you want to be identified as the owner of several apps, use a nickname instead, for example `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:36-57

## mn-20
Answer: NOT DOCUMENTED. Dokumenteissa on vain rajat kyselyille ilman otsikkoa (esim. yleisraja 60/min) ja todetaan, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän, mutta tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:39-45, pages/ohjeita.md:136-155

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:69-98

## mn-21
Answer: NOT DOCUMENTED. The documents give no price per call; they say the data is under the Creative Commons 4.0 BY licence and may be used for both commercial and non-commercial purposes.
Sources: pages/kayttoehdot.md:1-16

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnusta; niissä neuvotaan tunnistautumaan Digitraffic-User-otsikolla, kerrotaan Authorization-otsikon aiheuttavan kelikamerakuvien hauissa virheen 400, ja käyttäjähallinta ja API-avaimet mainitaan vain piilotettuna kehityskohteena.
Sources: pages/ohjeita.md:39-45, pages/ohjeita.md:386-390, _developments/yleinen-digitraffic-user-management.md:1-15

## mn-23
Answer: NOT DOCUMENTED. The documents do not describe a bearer token; they say the Authorization header makes weathercam requests fail with code 400, and they mention user management and API keys only as a hidden development item.
Sources: pages/ohjeita-en.md:338-342, _developments/yleinen-digitraffic-user-management-en.md:1-14