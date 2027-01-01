All 24 questions are answered below. Three are not in the documentation: the rate limit when you do send the header (mn-20), pricing per call (mn-21), and OAuth or bearer tokens (mn-22, mn-23). One conflict to know about: the DATEX II 2.2.3 removal date moved from 20.10.2026 to 13.4.2027 (mn-16).

## mn-01
Answer: 5 requests per minute, counted per IP address, when you don't send the Digitraffic-User header. You can make more requests if you send the header. Going over the limit returns error code 429.
Sources: pages/ohjeita-en.md:137-156; pages/ohjeita.md:136-155

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden ilman Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155; pages/ohjeita-en.md:146-154

## mn-03
Answer: Error code 406. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125; pages/ohjeita.md:116-124; _posts/2020-04-30-release-en.md:15-27

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi ja poistetaan sen jälkeen palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75; pages/ohjeita-en.md:67-80

## mn-05
Answer: On 31 August 2017 (31.8.2017). The interfaces had provided road traffic data for almost 10 years, and the new REST interfaces replaced them.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29.12.2017. After that:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- The history in `/api/v1/data/fluency-history/{id}` ends on 29.12.
- `/api/v1/data/free-flow-speeds` still contains the PKS free-flow speeds, but they have not been updated since 2010 and will not be. The LAM points in this endpoint keep updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The update ran on 3.10.2017 from 10:24 to 11:02. It made two changes:
- Road (TIE): DPO-188, LAM station data also in Datex II format.
- Marine (MERI): DPO-196, a separate Controller for the BETA APIs.
Sources: _posts/2017-10-03-release.md:1-24

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneet junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:588-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Tankkerin alkuperäiset arvot 80–89 muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size (the `limit` field) is currently fixed at 500, but it may change as the amount of data grows. You page through the results with `nextCursor` until it is null or missing. To get the whole dataset at once, do one of these:
- Append `/all` to the URL, for example `/api/charging-network/v1/locations/statuses/all`. This is the recommended way.
- Set `limit=ALL`. This returns an HTTP 302 redirect to the snapshot endpoint.

The snapshot file is generated every minute. The same works for the Datex II endpoints.
Sources: pages/afir-en.md:60-110

## mn-14
Answer: Port Call v1 -rajapinnoista (`/api/port-call/v1/`) ei tule enää uutta dataa 1.1.2027 alkaen, mutta historiatieto on yhä saatavilla. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavien v2-rajapintojen tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: muut säätietojen v1-rajapinnat, kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (`/api/port-call/v1/`).

Ennusteiden v1-rajapinnat poistuivat jo 3.11.2026.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin poistopäiväksi ilmoitettiin 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:22-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkittiin poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (anturin tunniste 5122, yksikkö km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:41-50; pages/tieliikenne.md:267-268

## mn-19
Answer: No personally identifiable information, such as a person's name or email address. Use a nickname instead, for example `Trainguy/FoobarApp 1.0`. If you want to be contacted, for example about excessive request amounts, sign up your application on the website.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Ohjeiden mukaan otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", mutta lukua ei kerrota; taulukon rajat koskevat vain kyselyitä ilman otsikkoa.
Sources: pages/ohjeita.md:136-155; pages/ohjeita-en.md:44-48,146-156; _posts/2024-12-03-api-throttles-turned-on-en.md:16-21

## mn-24
Answer: In three ways:
- Deprecations are announced through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are also listed on the Support → API changes page.

New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98; pages/ohjeita.md:77-95

## mn-21
Answer: NOT DOCUMENTED. The documents give no price per call; they say using the data is free and needs no contract with Fintraffic, and that commercial use is allowed under CC 4.0 BY as long as you credit the source.
Sources: pages/palvelun-esittely-en.md:46-52; pages/palvelun-esittely.md:45-51; pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. Dokumentaatiossa ei mainita OAuth-tunnusta; siinä rajapinnat kuvataan avoimina ja tietojen käyttö maksuttomana ilman sopimusta, ja käyttäjää pyydetään tunnistamaan sovelluksensa Digitraffic-User-otsikolla.
Sources: pages/palvelun-esittely.md:27-51; pages/ohjeita-en.md:24-57; qmd search "OAuth" (no results)

## mn-23
Answer: NOT DOCUMENTED. No bearer token or API-key authentication is described; the APIs are described as open, and users are asked to identify their application with the Digitraffic-User header.
Sources: pages/palvelun-esittely-en.md:27-52; pages/ohjeita-en.md:24-57; qmd search "token" and "Authorization bearer API key" (no results)