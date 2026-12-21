I answered 22 of the 24 questions from the documents. Two are not documented: mn-20 (the request limit when the Digitraffic-User header is sent) and mn-22/mn-23 (getting an OAuth or bearer token). The Port Call v1 and road v1/DATEX II 2.2.3 announcements are quoted from the Finnish posts; their English versions (`-en.md`) give the same dates.

## mn-01
Answer: 5 requests per minute, counted per IP address. This limit applies to requests without the Digitraffic-User header; with the header you can make more requests.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa; otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: HTTP `406`. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125; pages/ohjeita.md:116-124

## mn-04
Answer: Kuusi kuukautta uuden version julkaisusta, minkä jälkeen vanha versio poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75; pages/ohjeita-en.md:67-80

## mn-05
Answer: 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years, and they were replaced by REST interfaces.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The capital region (PKS) travel time system was shut down on 29.12.2017, and these endpoints stopped providing current travel time data:
- These stopped updating: `/api/v1/data/fluency-current`, `/api/v1/data/fluency-current/{id}`, `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`.
- The history in `/api/v1/data/fluency-history/{id}` ends on 29.12.
- `/api/v1/data/free-flow-speeds` contains PKS free-flow speeds that have not been updated since 2010 and will not be updated. Its LAM point data keeps updating.

Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02:
- Road: DPO-188, LAM (TMS) station data also in Datex II format.
- Marine: DPO-196, a separate Controller for BETA interfaces.

Sources: _posts/2017-10-03-release.md:1-26

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:588-596

## mn-09
Answer: `gtfs-rt-locations` (junien sijainnit) päivitetään 10 sekunnin välein. `gtfs-rt-updates` (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31; pages/pysahdyssektorit.md:28-31

## mn-11
Answer: Alkuperäiset arvot 80–89 (tankkeri) muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, given in the `limit` field, but it may change as the data volume grows. There are no more pages when `nextCursor` is `null` or missing.

To get the whole dataset at once, use the snapshot file, which is generated every minute:
- Append `/all` to the URL, e.g. `/api/charging-network/v1/locations/statuses/all`. This is the recommended way.
- Or set `limit=ALL`. This returns an HTTP 302 redirect to the `/all` snapshot endpoint.

The same applies to the Datex II endpoints, e.g. `.../statuses/datex2-3.6/all`.

Sources: pages/afir-en.md:80-110

## mn-14
Answer: `/api/port-call/v1/`-rajapinnoista ei tule enää uutta dataa 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer: Vuonna 2027 poistuvat seuraavat rajapinnat:
- 13.4.2027: muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat.
- 13.4.2027: tiepuolen DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.

Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27; _posts/2026-11-13-port-call-v1.md:15-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettiin, että tuki loppuu 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15; _posts/2026-10-27-road-deprecated-apis.md:22-24

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: Anturi `KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1` (anturi-id 5122), yksikkö km/h. Suunnan 2 vastine on 5125.
Sources: pages/lam.md:50; pages/lam-en.md:49

## mn-19
Answer: Do not put any personal information (PII), such as a person's name or email address, in the header. To be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain, että taulukon rajat koskevat kyselyitä ilman otsikkoa ja että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän, mutta tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:136-155; pages/ohjeita-en.md:137-156; _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer: Users are told in four ways:
- Deprecation notices go out through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the page Support → API changes.
- New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.

Sources: pages/ohjeita-en.md:67-98; pages/ohjeita.md:77-95

## mn-21
Answer: There is no per-call price. Using the data is free and needs no contract with Fintraffic. The data is under the Creative Commons 4.0 BY license, which allows commercial use as long as the source is credited (e.g. "Source: Fintraffic / digitraffic.fi, license CC 4.0 BY").
Sources: pages/palvelun-esittely-en.md:46-52; pages/palvelun-esittely.md:45-51; pages/kayttoehdot-en.md:12-49

## mn-22
Answer: NOT DOCUMENTED. Dokumentit eivät kuvaa OAuth-tunnuksia. Kehityssuunnitelmassa on piilotettu kohde "Käyttäjähallinta ja API-avaimet", ja ohjeiden mukaan sovellus tunnistetaan Digitraffic-User-otsikolla. Authorization-otsikko saa kelikamerapyynnöt epäonnistumaan koodilla 400.
Sources: _developments/yleinen-digitraffic-user-management.md:1-15; pages/ohjeita.md:24-60; pages/ohjeita-en.md:338-342

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication. Applications identify themselves with the Digitraffic-User header, using the data needs no contract, and sending an Authorization header makes weathercam requests fail with code 400. User management and API keys appear only as a hidden roadmap item.
Sources: pages/ohjeita-en.md:24-65; pages/ohjeita-en.md:338-342; pages/palvelun-esittely-en.md:46-52; _developments/yleinen-digitraffic-user-management-en.md:14