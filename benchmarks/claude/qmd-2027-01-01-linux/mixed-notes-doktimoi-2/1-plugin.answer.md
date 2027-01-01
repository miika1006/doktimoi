## mn-01
Answer: 5 requests per minute per IP address. This limit applies only to requests sent without the Digitraffic-User header. With the header you can make more requests. If you go over the limit, the service returns error code 429.
Sources: pages/ohjeita-en.md:137-157

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Jos raja ylittyy, palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: Error code `406`. Compression is mandatory on all interfaces except weather camera images. To allow it, send the header `Accept-Encoding: gzip`.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha rajapinta merkitään vanhentuneeksi, ja se poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana vanhan rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-77; pages/ohjeita-en.md:71-77

## mn-05
Answer: On 31 August 2017 (31.8.2017). The old SOAP interfaces had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:1-16

## mn-06
Answer: The capital region (PKS) travel time system stopped on 29.12.2017. These endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}`: its history ends on 29.12.

`/api/v1/data/free-flow-speeds` contains PKS free-flow speeds, which had not been updated since 2010 and will not be updated. Its LAM-point data continues to update.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The update ran from 10:24 to 11:02. It made two changes:
- Road (TIE): DPO-188, LAM (TMS) station data also in Datex II format.
- Marine (MERI): DPO-196, a separate controller for BETA APIs.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä. Pakettivaihtoehdot ovat:
- gtfs-all.zip: kaikki junat
- gtfs-passenger.zip: matkustajajunat
- gtfs-passenger-stops.zip: matkustajajunat ja vain ne pysähdykset, joissa juna oikeasti pysähtyy
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-606

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkerin alkuperäiset tyyppiarvot 80–89 muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, shown in the `limit` field. It may change in the future as the amount of data grows. Paging is cursor-based: repeat the request with `?cursor=<nextCursor>` until `nextCursor` is null or missing.

To get the whole dataset at once, use the snapshot that is generated every minute. Either add `/all` to the URL (for example `/api/charging-network/v1/locations/statuses/all`) or pass `limit=ALL`. `?limit=ALL` returns an HTTP 302 redirect to the `/all` snapshot endpoint, so calling the snapshot URL directly is recommended. The same applies to the Datex II APIs.
Sources: pages/afir.md:45-104; pages/afir-en.md:75-90

## mn-14
Answer: Uutta dataa ei tule enää 1.1.2027 alkaen, mutta historiatieto on vielä saatavissa. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: säätietojen v1-rajapinnat (paitsi ennusteiden v1-rajapinnat, jotka poistuivat jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat.
- 13.4.2027: tiepuolen DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:16-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettu poistopäivä oli 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkittiin poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (yksikkö km/h). Vastaava anturi suunnalle 2 on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not send any personal information, such as a person's name or email address. If you want several apps linked to you, use a nickname, for example `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-38; pages/ohjeita-en.md:54-57

## mn-20
Answer: NOT DOCUMENTED. Ohjeiden mukaan taulukon rajat koskevat kyselyitä ilman otsikkoa, ja otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", mutta tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:136-155; pages/ohjeita.md:39-45; _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer: Deprecation notices are given in three ways:
- Through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` (e.g. `true`) and `Sunset` (the planned removal date).
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.

New API versions are also announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:87-98; pages/ohjeita.md:79-95; pages/tukikanavat-en.md:18-21

## mn-21
Answer: NOT DOCUMENTED. The terms of service only say the open data is licensed under Creative Commons 4.0 BY, which allows use even commercially as long as the source is credited; no price per API call is given.
Sources: pages/kayttoehdot-en.md:1-14

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnistautumista; englanninkielinen kehityssivu mainitsee vain piilotetun suunnitelman käyttäjähallinnasta ja API-avaimista, ja rajapintoja kutsutaan Digitraffic-User-otsikon kanssa.
Sources: _developments/yleinen-digitraffic-user-management-en.md:1-14; pages/ohjeita.md:39-52

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; they say to identify yourself with the Digitraffic-User header, and that sending an Authorization header makes weathercam requests fail with code 400.
Sources: pages/ohjeita-en.md:44-52; pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14