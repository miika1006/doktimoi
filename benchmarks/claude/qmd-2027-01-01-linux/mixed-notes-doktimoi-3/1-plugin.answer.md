## mn-01
Answer: 5 requests per minute per IP address. This limit applies to requests without the Digitraffic-User header, and the API returns HTTP 429 when it is exceeded.
Sources: pages/ohjeita.md:136-153; pages/ohjeita-en.md:137-148

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Kun raja ylittyy, palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-153

## mn-03
Answer: HTTP 406. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:119-125; pages/ohjeita.md:117-124

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi ja poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana vanhan rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75; pages/ohjeita-en.md:71-80

## mn-05
Answer: 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:1-16

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29.12.2017, and these endpoints were affected:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}` history ended on 29.12.
- `/api/v1/data/free-flow-speeds` keeps its PKS free-flow speeds, which have not updated since 2010. Its LAM-point data continues to update.

An extra production installation was done on 28.12.2017 from 12:00 to 13:00.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: Production applications were updated on 3.10.2017 between 10:24 and 11:02:
- Road (TIE): DPO-188, LAM station data also in Datex II format.
- Marine (MERI): DPO-196, a separate Controller for BETA APIs.

The rail page also lists train data in GTFS format as a feature added on 03.10.2017.
Sources: _posts/2017-10-03-release.md:1-31; pages/rautatieliikenne.md:221-222

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä. Paketit ovat gtfs-all.zip, gtfs-passenger.zip ja gtfs-passenger-stops.zip.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein. Englanninkielinen sivu sanoo yleisemmin, että reaaliaikafeed päivittyy 10 sekunnin välein.
Sources: pages/rautatieliikenne.md:598-604; pages/rautatieliikenne-en.md:172-177

## mn-10
Answer: Six subsectors per Sm5 unit. For comparison, Sm1/Sm2/Sm4 units take four, and IC, P and S carriages take one.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkerin alkuperäiset arvot 80–89 muunnetaan arvoksi 80 (Tankkeri).
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, shown in the `limit` field, but it may change as data grows. Pagination is cursor-based (`?cursor=<nextCursor>`), and there are no more pages when `nextCursor` is null or missing.

To get the whole dataset at once, use the snapshot generated every minute. Either add `/all` to the URL (e.g. `/api/charging-network/v1/locations/statuses/all`) or set `limit=ALL`. `?limit=ALL` returns an HTTP 302 redirect to the snapshot endpoint, so calling the snapshot endpoint directly is recommended. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:48-110; pages/afir.md:46-107

## mn-14
Answer: Uutta dataa ei tule enää 1.1.2027 alkaen, ja rajapinnat (/api/port-call/v1/) poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:14-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: säätietojen v1-rajapinnat (paitsi ennusteiden v1-rajapinnat, jotka poistuivat jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat.
- 13.4.2027: DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa 1.1.2027 jälkeen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:16-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin poistumispäiväksi ilmoitettiin 20.10.2026, mutta 27.10.2026 julkaistu tiedote siirsi poiston samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:20-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-15; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-18

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not put any personal information (PII), such as a person's name or email address, in the header. If you want several apps linked to you, use a nickname, e.g. `Digitraffic-User: Junamies/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-38, 54-57

## mn-20
Answer: NOT DOCUMENTED. Ohjeiden mukaan taulukon rajat koskevat vain kyselyjä ilman Digitraffic-User-otsikkoa, ja otsikon kanssa kyselyjä voi tehdä "huomattavasti enemmän", mutta tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:39-45, 136-153; _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer: Users are told in three ways:
- Deprecations are announced through the Digitraffic status service (status.digitraffic.fi), which also offers an ATOM feed.
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.

New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98; pages/ohjeita.md:77-95; pages/tukikanavat-en.md:18-21

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they say using the data is free of charge and needs no contract, and that the CC 4.0 BY licence allows commercial use if the source is credited.
Sources: pages/palvelun-esittely.md:45-51; pages/kayttoehdot-en.md:12-14; pages/kayttoehdot.md:13-16

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei ole OAuth-tunnuksen hakuohjetta: Authorization-otsikkoa ei tueta kelikamerakuvien haussa (se aiheuttaa virheen 400), ja käyttäjähallinta ja API-avaimet on vain piilotettu kehityskohde.
Sources: pages/ohjeita.md:386-390; _developments/yleinen-digitraffic-user-management.md:1-15

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; they say an Authorization header makes weathercam requests fail with code 400, and that user management and API keys are only a hidden development item.
Sources: pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14