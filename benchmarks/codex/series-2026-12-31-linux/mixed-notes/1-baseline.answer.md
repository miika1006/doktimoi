## mn-01
Answer: 5 requests per minute per IP address.
Sources: pages/ohjeita-en.md:144-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden.
Sources: pages/ohjeita.md:143-155

## mn-03
Answer: HTTP 406. Compression is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Vanha rajapintaversio on käytettävissä vielä kuusi kuukautta uuden version julkaisusta. Tietoturva- ja virheenkorjauksia harkitaan tänä aikana tapauskohtaisesti.
Sources: pages/ohjeita.md:70-75

## mn-05
Answer: 31 August 2017.
Sources: _posts/2017-08-31-old-api-eol.md:14-16

## mn-06
Answer: The following endpoints stopped updating on 29 December 2017.

- `/api/v1/data/fluency-current`
- `/api/v1/data/fluency-current/{id}`
- `/api/v1/data/fluency-history-previous-day`
- `/api/v1/data/fluency-history-previous-day/{id}`

History at `/api/v1/data/fluency-history/{id}` ended on that date. Capital region free-flow speeds at `/api/v1/data/free-flow-speeds` had already stopped updating in 2010, while LAM station data continued updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-29

## mn-07
Answer: Road traffic LAM station data became available in DATEX II format (DPO-188), and marine traffic beta interfaces received a dedicated controller (DPO-196).
Sources: _posts/2017-10-03-release.md:14-24

## mn-08
Answer: GTFS-paketti generoidaan päivittäin noin klo 5.00. Se sisältää kaikki tulevaisuuden junat ja viimeisten seitsemän päivän junat.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: Sijaintisyöte `gtfs-rt-locations` päivittyy 10 sekunnin välein ja muutostiedot `gtfs-rt-updates` minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 train unit occupies six subsectors.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Tankkerien alustyyppiarvot 80–89 muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) suodatetaan pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, though it may change. Append `/all` to the URL (recommended) or use `?limit=ALL`, which returns an HTTP 302 redirect to the full snapshot. Snapshots are generated every minute. This also applies to DATEX II endpoints.
Sources: pages/afir-en.md:87-107

## mn-14
Answer: Uuden datan toimitus päättyy 1.1.2027. Historiatiedot ovat edelleen saatavilla, kunnes Port Call v1 -rajapinnat poistuvat käytöstä 1.7.2027.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer:
- **13.4.2027** poistuvat muut säätietojen v1-rajapinnat, kaikki liikennetiedotteiden v1-rajapinnat ja DATEX II 2.2.3 -rajapinnat. Ennusteiden v1-rajapintojen poistumispäivä oli jo 3.11.2026.
- **1.7.2027** poistuvat Port Call v1 -rajapinnat, joihin ei tule uutta dataa enää 1.1.2027 alkaen.

Sources: _posts/2026-10-27-road-deprecated-apis.md:15-24, _posts/2026-11-13-port-call-v1.md:15-22

## mn-16
Answer: DATEX II 2.2.3 -rajapinnat poistuvat 13.4.2027. Aiemmin ilmoitettua poistumispäivää 20.10.2026 siirrettiin.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24

## mn-17
Answer: Ei. SSE-rajapinta `/api/sse/v1/measurements` ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: Anturi 5122, `KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1` (km/h).
Sources: pages/lam.md:50

## mn-19
Answer: Do not include any personal information, such as a person's name or email address.
Sources: pages/ohjeita-en.md:46-57

## mn-20
Answer: NOT DOCUMENTED. Digitraffic-User-otsikon kanssa voi tehdä huomattavasti enemmän kyselyitä, mutta tarkkaa minuuttirajaa ei ilmoiteta.
Sources: pages/ohjeita.md:143-155, _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer: Deprecations are announced through the Digitraffic status service. Deprecated APIs return `Deprecation` and `Sunset` HTTP response headers. Deprecated APIs and their planned removal dates are also listed on the Support → API changes page.
Sources: pages/ohjeita-en.md:87-98, pages/ohjeita.md:82-94

## mn-21
Answer: Free of charge, including commercial use. No contract with Fintraffic is required, but the Creative Commons BY 4.0 licensing and attribution requirements apply.
Sources: pages/palvelun-esittely-en.md:46-52, pages/kayttoehdot-en.md:12-21

## mn-22
Answer: NOT DOCUMENTED. Dokumentaatiossa ohjeistetaan käyttämään Digitraffic-User-otsikkoa ja mainitaan API-avaimet kehityskohteena, mutta OAuth-tunnuksen hakemista ei kuvata.
Sources: pages/ohjeita.md:37-59, _developments/yleinen-digitraffic-user-management.md:1-15

## mn-23
Answer: NOT DOCUMENTED. The documentation describes the `Digitraffic-User` header and warns that using an `Authorization` header causes weather camera requests to fail, but gives no bearer-token acquisition procedure.
Sources: pages/ohjeita-en.md:44-64, pages/ohjeita-en.md:338-342, _developments/yleinen-digitraffic-user-management-en.md:14