## mn-01
Answer: 5 requests per minute, counted per IP address. This limit applies to requests sent without the Digitraffic-User header. If you go over it, the service returns error 429.
Sources: pages/ohjeita-en.md:137-157

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyjä, joissa ei ole Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:138-155

## mn-03
Answer: Error code `406`. Compression is mandatory on all interfaces except weather camera images, and you enable it with the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Vielä kuusi kuukautta, minkä jälkeen se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75

## mn-05
Answer: On 31 August 2017 (31.8.2017). The notice asks anyone who still needs the old interface to get in touch quickly.
Sources: _posts/2017-08-31-old-api-eol.md:12-22

## mn-06
Answer: The capital region (PKS) travel time system was shut down on 29.12.2017. These endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`: data stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`: data stopped updating.
- `/api/v1/data/fluency-history/{id}`: history ends on 29.12.

`/api/v1/data/free-flow-speeds` still contains the PKS free-flow speeds, which have not been updated since 2010 and will not be. Its TMS (LAM) point data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The update ran on 3.10.2017 from 10:24 to 11:02. Road: DPO-188, TMS (LAM) station data also made available in DATEX II format. Marine: DPO-196, a separate Controller for the BETA APIs.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat sekä menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-599

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:599-604

## mn-10
Answer: Six subsectors per Sm5 unit.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Alkuperäiset arvot 80–89 muunnetaan arvoksi 80 (Tankkeri).
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500 (shown in the `limit` field), but it may change as the amount of data grows. To get the whole dataset at once, use the snapshot, which is generated every minute: either append `/all` to the URL or set `limit=ALL`. With `?limit=ALL` the service returns an HTTP 302 redirect to the snapshot endpoint (for example `/api/charging-network/v1/locations/statuses/all`), so calling the snapshot URL directly is recommended. The same applies to the DATEX II endpoints.
Sources: pages/afir-en.md:87-110

## mn-14
Answer: 1.1.2027 alkaen `/api/port-call/v1/`-rajapintoihin ei tule enää uutta dataa, ja 1.7.2027 rajapinnat poistuvat käytöstä. Historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- **13.4.2027:** säätietojen v1-rajapinnat (paitsi ennusteiden v1-rajapinnat, jotka poistuivat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Poistumispäiväksi ilmoitettiin alun perin 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:20-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17; _posts/2026-08-18-road-datex2-3-7.md:27-33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h).
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not send any personal information, such as a person's name or email address. The header should identify the user organisation and/or application, for example `TMFG/Liikennetilanne`.
Sources: pages/ohjeita-en.md:54-57; pages/ohjeita.md:39-45

## mn-20
Answer: NOT DOCUMENTED. Dokumenteissa annetaan vain rajat ilman otsikkoa (esim. yleisrajoitus 60/min, MQTT 5/min) ja todetaan, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän, mutta numeerista rajaa ei kerrota.
Sources: pages/ohjeita.md:138-155; pages/ohjeita-en.md:137-157; _posts/2024-12-03-api-throttles-turned-on-en.md:1-21

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:69-98

## mn-21
Answer: NOT DOCUMENTED. The documents do not mention any per-call price for commercial use; "price" appears only as a field when registering your own application and in the AFIR charging tariff API.
Sources: pages/ilmoita-oma-sovellus-en.md:20-30; pages/afir-en.md:139-143

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei ole OAuth-ohjetta. Niissä todetaan, että Authorization-otsikon käyttö saa kelikamerapyynnöt epäonnistumaan koodilla 400, ja käyttäjänhallinta ja API-avaimet mainitaan vain piilotettuna kehityskohteena.
Sources: pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication. They identify users with the Digitraffic-User header, state that an Authorization header makes weathercam requests fail with code 400, and mention user management and API keys only as a hidden development item.
Sources: pages/ohjeita-en.md:54-57; pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14