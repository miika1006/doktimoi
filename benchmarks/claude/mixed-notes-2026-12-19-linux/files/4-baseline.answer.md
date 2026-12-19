## mn-01
Answer: 5 requests per minute, counted per IP address. The table limits apply to requests sent without the Digitraffic-User header. Going over the limit returns error code 429.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Jos raja ylittyy, palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: Error code `406`. Compression is mandatory on all interfaces except weather camera images. To allow it, send the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:117-125; pages/ohjeita.md:116-124

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi ja on saatavilla vielä kuusi kuukautta, minkä jälkeen se poistetaan. Tänä aikana tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75; pages/ohjeita-en.md:67-80

## mn-05
Answer: On 31 August 2017 (31.8.2017). The old SOAP interfaces had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:14-16

## mn-06
Answer: The capital region travel time system stopped on 29.12.2017, and these endpoints changed as follows:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}` history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: its capital region free-flow speeds have not been updated since 2010 and will not be updated. Its LAM station data continues to update.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-31

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02. There were two changes:
- Road: DPO-188, LAM station data also in Datex II format.
- Marine: DPO-196, a separate Controller for BETA interfaces.
Sources: _posts/2017-10-03-release.md:1-24

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat sekä menneet junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:578-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: Six subsectors per Sm5 unit.
Sources: pages/pysahdyssektorit-en.md:27-31

## mn-11
Answer: Tankkerit (alkuperäiset arvot 80–89) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500 (the `limit` field), but it may change as the amount of data grows. Paging is cursor-based: add `?cursor=<nextCursor>` to get the next page.

To get the whole dataset at once, use the snapshot file, which is generated every minute. Either append `/all` to the URL (e.g. `/api/charging-network/v1/locations/statuses/all`) or set `limit=ALL`. A `limit=ALL` request returns an HTTP 302 redirect to the `/all` snapshot endpoint, so calling the snapshot endpoint directly is recommended. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:46-110

## mn-14
Answer: 1.1.2027 alkaen `/api/port-call/v1/` -rajapinnoista ei tule enää uutta dataa, mutta historiatieto on vielä saatavissa. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22; _posts/2026-11-13-port-call-v1-en.md:17-22

## mn-15
Answer: Vuonna 2027 poistuvat seuraavat:
- **13.4.2027**: muut säätietojen v1-rajapinnat (paitsi ennusteiden v1-rajapinnat, jotka poistuivat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat ja tiepuolen DATEX II 2.2.3 -rajapinnat.
- **1.7.2027**: Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:14-24; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Aiemmin ilmoitettiin poistumispäiväksi 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:19-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-16

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä. Syynä ovat Väyläviraston järjestelmämuutokset.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-17

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:50

## mn-19
Answer: No personally identifiable information, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Ohjeiden mukaan kyselyitä voi tehdä huomattavasti enemmän, kun otsikko on mukana, mutta tarkkaa rajaa ei kerrota; taulukon rajat koskevat vain kyselyitä ilman otsikkoa.
Sources: pages/ohjeita.md:136-155; _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` (e.g. `Deprecation: true`) and `Sunset` (the planned removal date). Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98; pages/ohjeita.md:82-95

## mn-21
Answer: There is no per-call price because using the data is free and does not require a contract with Fintraffic. Commercial use is allowed under the Creative Commons 4.0 BY licence, as long as the source is credited.
Sources: pages/palvelun-esittely-en.md:46-52; pages/palvelun-esittely.md:44-50; pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnistautumista; käyttäjä tunnistetaan Digitraffic-User-otsikolla, ja kehityssuunnitelmassa mainitaan vain piilotettu kohde "User Management and API keys" (DPO-1680).
Sources: pages/ohjeita.md:24-60; _developments/yleinen-digitraffic-user-management-en.md:1-14

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; users identify themselves with the Digitraffic-User header, and the development plan lists only a hidden item, "User Management and API keys" (DPO-1680).
Sources: pages/ohjeita-en.md:24-65; _developments/yleinen-digitraffic-user-management-en.md:1-14