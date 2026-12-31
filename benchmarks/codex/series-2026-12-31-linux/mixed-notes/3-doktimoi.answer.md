## mn-01
Answer: 5 requests per minute per IP address.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: HTTP 406. Compression is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Vanha rajapintaversio on käytettävissä vielä kuusi kuukautta uuden version julkaisemisen jälkeen.
Sources: pages/ohjeita-en.md:69-80

## mn-05
Answer: 31 August 2017.
Sources: _posts/2017-08-31-old-api-eol.md:1-16

## mn-06
Answer: The affected endpoints were `/api/v1/data/fluency-current`, `/api/v1/data/fluency-current/{id}`, `/api/v1/data/fluency-history-previous-day`, `/api/v1/data/fluency-history-previous-day/{id}` and `/api/v1/data/fluency-history/{id}`. Capital region data in `/api/v1/data/free-flow-speeds` also remained outdated, but its LAM station data continued updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-29

## mn-07
Answer: Road traffic LAM station data became available in DATEX II format (DPO-188), and marine beta APIs received their own controller (DPO-196).
Sources: _posts/2017-10-03-release.md:14-24

## mn-08
Answer: GTFS-paketti generoidaan päivittäin noin klo 5.00. Se sisältää kaikki tulevaisuuden junat ja viimeisten seitsemän päivän junat.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: Sijaintisyöte `gtfs-rt-locations` päivittyy 10 sekunnin välein ja muutostiedot `gtfs-rt-updates` minuutin välein.
Sources: pages/rautatieliikenne.md:601-603

## mn-10
Answer: Six subsectors per Sm5 unit.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkerien alustyypit 80–89 muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:28-29, pages/ais-kuvaus.md:39

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) suodatetaan pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500. Retrieve the full dataset by appending `/all` to the URL (recommended) or using `?limit=ALL`, which returns an HTTP 302 redirect to the snapshot endpoint. Snapshots are generated every minute. This also applies to DATEX II endpoints.
Sources: pages/afir-en.md:86-105

## mn-14
Answer: Uuden datan päivitys loppuu 1.1.2027. Historiatiedot ovat saatavilla siihen asti, kun Port Call v1 -rajapinnat poistuvat käytöstä 1.7.2027.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer: 13.4.2027 poistuvat säätietojen muut v1-rajapinnat kuin jo 3.11.2026 poistuneet ennusterajapinnat, kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat. Port Call v1 -rajapinnat poistuvat 1.7.2027.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27, _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Aiemmin ilmoitettua poistumispäivää 20.10.2026 siirrettiin.
Sources: _posts/2026-10-27-road-deprecated-apis.md:22-24

## mn-17
Answer: Ei. SSE-rajapinnalle `/api/sse/v1/measurements` ei ole korvaavaa tietolähdettä, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: Anturi 5122, `KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1` (km/h).
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not include personal information, such as your name or email address. You can use a nickname instead.
Sources: pages/ohjeita.md:47-52

## mn-20
Answer: NOT DOCUMENTED. Dokumentaatio kertoo, että Digitraffic-User-otsikkoa käytettäessä kyselyitä voi tehdä huomattavasti enemmän, mutta tarkkaa minuuttirajaa ei ilmoiteta.
Sources: pages/ohjeita.md:136-155, pages/ohjeita-en.md:137-156

## mn-24
Answer: Deprecations are announced through the Digitraffic status service. Deprecated APIs return `Deprecation` and `Sunset` HTTP headers, and their removal dates are listed on the Support → API changes page.
Sources: pages/ohjeita-en.md:85-98

## mn-21
Answer: Free of charge, including commercial use. The CC BY 4.0 licence requires attribution to the original source.
Sources: pages/palvelun-esittely.md:45-51, pages/kayttoehdot-en.md:11-21

## mn-22
Answer: NOT DOCUMENTED. Dokumentaatiossa kuvataan avoimet rajapinnat ja sovelluksen yksilöivä Digitraffic-User-otsikko, mutta OAuth-tunnuksen hakemiseen ei anneta ohjeita.
Sources: pages/palvelun-esittely.md:26-31, pages/ohjeita.md:37-45, _developments/yleinen-digitraffic-developer-portal.md:1-14

## mn-23
Answer: NOT DOCUMENTED. The documentation gives no bearer token acquisition procedure and warns that using the `Authorization` header causes weather camera requests to fail with HTTP 400.
Sources: pages/ohjeita-en.md:338-342, pages/ohjeita.md:37-45