## mn-01
Answer: 5 requests per minute per IP address.
Sources: pages/ohjeita-en.md:139-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: HTTP `406`. Compression is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Vanha rajapintaversio on käytettävissä vielä kuusi kuukautta uuden version julkaisemisen jälkeen.
Sources: pages/ohjeita.md:67-75

## mn-05
Answer: 31 August 2017.
Sources: _posts/2017-08-31-old-api-eol.md:1-16

## mn-06
Answer: The following endpoints were affected:

- `/api/v1/data/fluency-current`
- `/api/v1/data/fluency-current/{id}`
- `/api/v1/data/fluency-history-previous-day`
- `/api/v1/data/fluency-history-previous-day/{id}`
- `/api/v1/data/fluency-history/{id}` — history ended on 29 December 2017.
- `/api/v1/data/free-flow-speeds` — capital region speeds remained unchanged since 2010, while LAM station data continued updating.

Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: Road traffic LAM station data became available in DATEX II format (DPO-188), and marine beta APIs received their own controller (DPO-196).
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: GTFS-paketti generoidaan päivittäin noin klo 5.00. Se sisältää kaikki tulevaisuuden junat ja viimeisten seitsemän päivän junat.
Sources: pages/rautatieliikenne.md:590-606

## mn-09
Answer: Sijaintisyöte `gtfs-rt-locations` päivittyy 10 sekunnin välein ja muutostiedot `gtfs-rt-updates` minuutin välein.
Sources: pages/rautatieliikenne.md:601-603

## mn-10
Answer: One Sm5 train unit occupies six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkerien alustyypit 80–89 muunnetaan arvoon `80`.
Sources: pages/ais-kuvaus.md:28-29, pages/ais-kuvaus.md:39-39

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) suodatetaan pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500. To retrieve the entire dataset, append `/all` to the endpoint URL (recommended) or use `?limit=ALL`, which returns an HTTP 302 redirect to the snapshot. Snapshots are generated every minute. This also applies to DATEX II endpoints.
Sources: pages/afir-en.md:48-90, pages/afir-en.md:92-115

## mn-14
Answer: Port Call v1 -rajapintoihin ei tule enää uutta dataa 1.1.2027 alkaen. Historiatiedot ovat saatavilla, kunnes rajapinnat poistuvat käytöstä 1.7.2027.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer:
- **13.4.2027:** Säätietojen muut v1-rajapinnat, kaikki liikennetiedotteiden v1-rajapinnat ja DATEX II 2.2.3 -rajapinnat. Ennusteiden v1-rajapinnat poistuvat jo 3.11.2026.
- **1.7.2027:** Port Call v1 -rajapinnat. Uuden datan jakelu päättyy jo 1.1.2027.

Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27, _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettua poistumispäivää 20.10.2026 siirrettiin myöhemmäksi.
Sources: _posts/2026-10-27-road-deprecated-apis.md:20-27, _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15-17

## mn-17
Answer: Ei. SSE-rajapinta `/api/sse/v1/measurements` ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-22

## mn-18
Answer: Anturi `5122`, nimeltään `KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1`. Yksikkö on km/h.
Sources: pages/lam.md:48-52

## mn-19
Answer: Do not include any personal information, such as a person's name or email address.
Sources: pages/ohjeita-en.md:56-57

## mn-20
Answer: NOT DOCUMENTED. Digitraffic-User-otsikon kanssa voi tehdä huomattavasti enemmän kyselyitä, mutta tarkkaa minuuttikohtaista rajaa ei ilmoiteta.
Sources: pages/ohjeita.md:39-45, pages/ohjeita.md:136-155

## mn-24
Answer: Deprecations are announced through the Digitraffic status service. Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`. Deprecated APIs and their sunset dates are listed on the Support → API changes page.
Sources: pages/ohjeita-en.md:87-98

## mn-21
Answer: Use is free of charge, including commercial use, provided that the source is credited under the CC BY 4.0 licence. No separate per-call fee is specified.
Sources: pages/palvelun-esittely.md:45-51, pages/kayttoehdot-en.md:11-14

## mn-22
Answer: NOT DOCUMENTED. Dokumentaatio kuvaa avoimet rajapinnat ja sovelluksen yksilöivän Digitraffic-User-otsikon, mutta siinä ei anneta ohjeita OAuth-tunnuksen hakemiseen.
Sources: pages/palvelun-esittely.md:27-31, pages/ohjeita.md:39-45

## mn-23
Answer: NOT DOCUMENTED. The documentation describes the `Digitraffic-User` identification header and warns that using an `Authorization` header causes weather camera requests to fail with HTTP 400.
Sources: pages/ohjeita-en.md:46-52, pages/ohjeita-en.md:338-342