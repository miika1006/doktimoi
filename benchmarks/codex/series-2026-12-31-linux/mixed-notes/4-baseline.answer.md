## mn-01
Answer: 5 requests per minute per IP address.
Sources: pages/ohjeita-en.md:144-156

## mn-02
Answer: Enintään 60 kyselyä minuutissa IP-osoitetta kohden.
Sources: pages/ohjeita.md:143-155

## mn-03
Answer: HTTP 406. Compression is mandatory for all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Vanha rajapintaversio on käytettävissä vielä kuusi kuukautta uuden version julkaisemisen jälkeen.
Sources: pages/ohjeita.md:69-75

## mn-05
Answer: 31 August 2017.
Sources: _posts/2017-08-31-old-api-eol.md:14-16

## mn-06
Answer: `/api/v1/data/fluency-current`, `/api/v1/data/fluency-current/{id}`, `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating. History for `/api/v1/data/fluency-history/{id}` ended on 29 December 2017. For `/api/v1/data/free-flow-speeds`, capital region speeds remained unchanged since 2010, while LAM station data continued updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-29

## mn-07
Answer: Road traffic LAM station data became available in DATEX II format (DPO-188), and marine traffic beta interfaces received their own controller (DPO-196).
Sources: _posts/2017-10-03-release.md:14-24

## mn-08
Answer: Paketti generoidaan päivittäin noin klo 5.00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: Sijaintisyöte `gtfs-rt-locations` päivittyy 10 sekunnin välein ja muutostiedot `gtfs-rt-updates` minuutin välein.
Sources: pages/rautatieliikenne.md:598-603

## mn-10
Answer: Six subsectors per Sm5 unit.
Sources: pages/pysahdyssektorit-en.md:31

## mn-11
Answer: Tankkerien alustyyppiarvot 80–89 muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Ei. Kaikki kalastusalukset (alustyyppi 30) suodatetaan pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500. Retrieve the full dataset by appending `/all` to the URL (recommended) or using `?limit=ALL`, which returns an HTTP 302 redirect to the snapshot endpoint. Snapshots are generated every minute. This also applies to DATEX II endpoints.
Sources: pages/afir-en.md:87-109

## mn-14
Answer: Uuden datan päivitys loppuu 1.1.2027, mutta historiatiedot säilyvät saatavilla. Port Call v1 -rajapinnat poistuvat käytöstä 1.7.2027.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer: 13.4.2027 poistuvat säätietojen muut v1-rajapinnat kuin jo 3.11.2026 poistuneet ennusterajapinnat, kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat. Port Call v1 -rajapinnat poistuvat 1.7.2027.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-24, _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: DATEX II 2.2.3 -rajapinnat poistuvat 13.4.2027. Poisto siirrettiin aiemmin ilmoitetusta päivämäärästä 20.10.2026.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24

## mn-17
Answer: Ei. SSE-rajapinnalle `/api/sse/v1/measurements` ei ole korvaavaa tietolähdettä, eikä rajapinta enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: Anturi 5122 (`KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1`), jonka mittayksikkö on km/h.
Sources: pages/lam.md:50

## mn-19
Answer: Do not include any personally identifiable information, such as a person's name or email address. Use a nickname if you want to identify yourself as the owner of multiple applications.
Sources: pages/ohjeita-en.md:34-38, pages/ohjeita-en.md:44-57

## mn-20
Answer: NOT DOCUMENTED. Digitraffic-User-otsikon kanssa voi tehdä huomattavasti enemmän kyselyitä, mutta tarkkaa minuuttikohtaista rajaa ei ilmoiteta.
Sources: pages/ohjeita.md:136-155, _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer: Deprecations are announced through the Digitraffic status service. Deprecated APIs also return `Deprecation` and `Sunset` HTTP response headers. Deprecated APIs and their sunset dates are listed on the Support → API changes page.
Sources: pages/ohjeita-en.md:87-98

## mn-21
Answer: Free of charge, including commercial use. No agreement with Fintraffic is required, but users must comply with the CC BY 4.0 licence and attribution requirements.
Sources: pages/palvelun-esittely.md:45-51, pages/kayttoehdot-en.md:12-21

## mn-22
Answer: NOT DOCUMENTED. Ohjeissa kuvataan sovelluksen yksilöivä Digitraffic-User-otsikko ja kehityskohteissa mainitaan API-avaimet, mutta OAuth-tunnuksen hakemiseen ei anneta ohjeita.
Sources: pages/ohjeita.md:24-45, _developments/yleinen-digitraffic-user-management.md:14-15

## mn-23
Answer: NOT DOCUMENTED. The documentation describes the `Digitraffic-User` identification header and warns that using the `Authorization` header causes weather camera requests to fail, but gives no bearer token acquisition procedure.
Sources: pages/ohjeita-en.md:44-57, pages/ohjeita-en.md:338-342, _developments/yleinen-digitraffic-user-management-en.md:14