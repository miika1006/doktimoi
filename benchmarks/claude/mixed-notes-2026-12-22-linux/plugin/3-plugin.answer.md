## mn-01
Answer: Without the Digitraffic-User header, MQTT allows 5 requests per minute, counted per IP address. Setting the header lets you make more requests.
Sources: pages/ohjeita-en.md:139-158

## mn-02
Answer: Ilman Digitraffic-User-otsikkoa kelikamerakuviin saa tehdä 60 kyselyä minuutissa IP-osoitetta kohden. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:138-155

## mn-03
Answer: You get error code `406`. Compression is mandatory on all interfaces except weather camera images, so include the `Accept-Encoding: gzip` header in your request.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Kun uusi versio julkaistaan, vanha rajapintaversio merkitään vanhentuneeksi ja se on saatavilla vielä kuusi kuukautta, minkä jälkeen se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:67-75

## mn-05
Answer: Digitraffic's old SOAP interfaces reached end of life on 31.8.2017 (31 August 2017). They had provided road traffic data for almost 10 years, and the data had also been available as open data since 2014.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The system was shut down on 29.12.2017. These endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}`: the history ends on 29.12.

`/api/v1/data/free-flow-speeds` contains capital region free-flow speeds that have not been updated since 2010 and will not be updated. The LAM points in that endpoint continue to update.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02. The changes were:
- Road (TIE): DPO-188, LAM station data is also provided in DATEX II format.
- Marine (MERI): DPO-196, beta APIs got their own controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: Sijaintisyöte gtfs-rt-locations päivitetään 10 sekunnin välein. Muutostiedot gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit takes up six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkerin alkuperäiset arvot 80–89 muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, shown in the `limit` field. This may change as the amount of data grows. Pagination is cursor-based: you pass `?cursor=<nextCursor>`, and when `nextCursor` is null or missing there are no more pages.

To get the whole dataset at once, use the snapshot, which is generated every minute:
- Append `/all` to the URL, for example `/api/charging-network/v1/locations/statuses/all`.
- Or set `limit=ALL`. This returns an HTTP 302 redirect to the snapshot endpoint, so using the snapshot URL directly is recommended.

The same applies to the DATEX II endpoints, for example `.../statuses/datex2-3.6/all`.
Sources: pages/afir-en.md:46-110

## mn-14
Answer: Port Call v1 -rajapinnoista ei tule enää uutta dataa 1.1.2027 alkaen, ja rajapinnat (/api/port-call/v1/) poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa siihen asti. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen. Vuoden 2026 aikana v2:een tulee vain pilottiorganisaatioiden dataa, ja varsinainen tuotantokäyttö alkaa 1.1.2027.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: DATEX II 2.2.3 -rajapinnat poistuvat 13.4.2027. Alun perin poistopäiväksi ilmoitettiin 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:20-27; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-22

## mn-18
Answer: Laskennallinen anturi 5122 KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (yksikkö km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not put any personal information (PII) in the header, such as a person's name or email address. If you want several apps identified as yours, use a nickname instead, for example `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:36-58

## mn-20
Answer: NOT DOCUMENTED. Ohjeissa todetaan vain, että taulukon rajat (esim. yleisraja 60/min, MQTT 5/min) koskevat kyselyitä ilman otsikkoa ja että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", mutta tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:138-155; pages/ohjeita-en.md:139-158

## mn-24
Answer: Users are told in three ways:
- Deprecation notices are given through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.

New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:69-98

## mn-21
Answer: NOT DOCUMENTED. The documents give no pricing for commercial use. They describe the data as open data and only cover request limits and the Digitraffic-User header.
Sources: pages/ohjeita-en.md:36-60, 139-158; _posts/2017-08-31-old-api-eol.md:14-16

## mn-22
Answer: NOT DOCUMENTED. Ohjeissa ei kuvata OAuth-tunnuksen hakemista. Ne kertovat vain, että sovellus tunnistetaan Digitraffic-User-otsikolla, että MQTT:tä voi kuunnella anonyymisti (tarvittaessa tunnus digitraffic / salasana digitrafficPassword) ja että Authorization-otsikon käyttö saa kelikamerapyynnöt epäonnistumaan koodilla 400.
Sources: pages/ohjeita.md:39-52; pages/afir.md:194-197; pages/ohjeita-en.md:338-342

## mn-23
Answer: NOT DOCUMENTED. The documents do not describe getting a bearer token. Applications identify themselves with the Digitraffic-User header, MQTT can be used anonymously (or with user digitraffic / password digitrafficPassword if the software requires credentials), and using the Authorization header makes weathercam requests fail with code 400.
Sources: pages/ohjeita-en.md:44-52, 338-342; pages/afir.md:194-197