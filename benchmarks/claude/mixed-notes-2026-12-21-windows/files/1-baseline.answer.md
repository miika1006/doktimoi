The user-management page under `_developments` is marked as hidden. All 24 questions are answered below. Five of them have no documented answer: mn-20, mn-21, mn-22, mn-23 and mn-17 (mn-17 is documented as "no replacement").

## mn-01
Answer: 5 requests per minute per IP address. That limit applies to requests without the Digitraffic-User header. With the header you can make considerably more.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: HTTP `406`. Compression is mandatory on all interfaces except weather camera images. To use it, send `Accept-Encoding: gzip`.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi ja poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:67-75

## mn-05
Answer: 31 August 2017 (31.8.2017). The SOAP interfaces had provided road traffic data for almost 10 years. The new REST APIs replaced them.
Sources: _posts/2017-08-31-old-api-eol.md:14-22

## mn-06
Answer: The system was shut down on 29.12.2017. The following endpoints were affected:
- These stopped updating: `/api/v1/data/fluency-current`, `/api/v1/data/fluency-current/{id}`, `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`.
- The history of `/api/v1/data/fluency-history/{id}` ended on 29.12.
- `/api/v1/data/free-flow-speeds` contains capital-region free-flow speeds that have not been updated since 2010 and will not be updated. Its LAM point data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02, with these changes:
- Road: DPO-188, LAM station data is now also available in Datex II format.
- Marine: DPO-196, beta APIs got their own Controller.
Sources: _posts/2017-10-03-release.md:1-25

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevat junat sekä menneet junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:578-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: Six subsectors per Sm5 unit.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Arvoon 80. Alkuperäiset arvot 80–89 (tankkeri) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-41

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500. It may change as the amount of data grows. Pagination is cursor-based (`?cursor=<nextCursor>`).

To get the whole dataset at once, fetch the snapshot file, which is generated every minute. Either set `limit=ALL` or append `/all` to the URL; the same works for the Datex II endpoints. `?limit=ALL` returns an HTTP 302 redirect to the snapshot endpoint (e.g. `/api/charging-network/v1/locations/statuses/all`). Calling the snapshot endpoint directly is recommended.
Sources: pages/afir-en.md:46-100

## mn-14
Answer: `/api/port-call/v1/` -rajapinnoista ei tule uutta dataa 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on saatavilla siihen asti. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:14-24

## mn-15
Answer: Vuonna 2027 poistuvat seuraavat rajapinnat:
- **13.4.2027:** säätietojen v1-rajapinnat (paitsi ennusteiden v1-rajapinnat, jotka poistuivat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä tiepuolen DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:14-27; _posts/2026-11-13-port-call-v1.md:14-24

## mn-16
Answer: 13.4.2027. Alun perin poistumispäiväksi ilmoitettiin 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-16; _posts/2026-10-27-road-deprecated-apis.md:19-24

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkittiin poistuvaksi 27.10.2026. Se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä, koska SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-19

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: No personal information (PII), such as a person's name or email address. If you want several apps to be linked to you, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-38, 54-57

## mn-20
Answer: NOT DOCUMENTED. Dokumenteissa on taulukoitu vain rajat ilman otsikkoa. Otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", ja käyttöä voi jatkaa entiseen tapaan.
Sources: pages/ohjeita.md:143-155; _posts/2024-12-03-api-throttles-turned-on.md

## mn-24
Answer: Through four channels:
- Deprecation notices are given via the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` (e.g. `true`) and `Sunset` (the planned removal date).
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.
- New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they say using the data is free, needs no contract with Fintraffic, and commercial use is allowed under CC BY 4.0 with attribution.
Sources: pages/palvelun-esittely-en.md:46-52; pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnuksia. Rajapintojen käyttäjä tunnistetaan Digitraffic-User-otsikolla, ja kelikamerakuvien haussa ei tueta Authorization-otsikkoa (pyynnöt saavat vastauksen 400). Käyttäjähallinta ja API-avaimet on mainittu vain kehityskohteena.
Sources: pages/ohjeita.md:37-60, 386-390; _developments/yleinen-digitraffic-user-management.md

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; they say to identify yourself with the Digitraffic-User header, and that an Authorization header makes weather camera requests fail with 400. User management and API keys appear only as a development item marked hidden.
Sources: pages/ohjeita-en.md:44-65, 338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14