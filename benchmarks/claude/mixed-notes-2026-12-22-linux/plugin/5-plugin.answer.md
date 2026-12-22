Here are the answers to all 24 questions. Four aren't covered by the documents: mn-20, mn-21, mn-22 and mn-23.

## mn-01
Answer: 5 requests per minute, counted per IP address. This is the limit for requests without the Digitraffic-User header. Going over a limit returns error code 429.
Sources: pages/ohjeita-en.md:139-156; pages/ohjeita.md:138-155

## mn-02
Answer: Ilman Digitraffic-User-otsikkoa kelikamerakuviin saa tehdä 60 kyselyä minuutissa IP-osoitetta kohden. Kun raja ylittyy, palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:138-155

## mn-03
Answer: You get HTTP error 406. Compression is mandatory on all interfaces except weather camera images. To allow it, send the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Vanha versio on saatavilla vielä kuusi kuukautta uuden version julkaisusta, ja sen jälkeen se poistetaan. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:67-75

## mn-05
Answer: They reached end of life on 31 August 2017. They had provided road traffic data for almost 10 years, and since 2014 the data had also been available as open data.
Sources: _posts/2017-08-31-old-api-eol.md:1-16

## mn-06
Answer: The system shut down on 29 December 2017. These endpoints were affected:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- The history in `/api/v1/data/fluency-history/{id}` ended on 29 December.
- `/api/v1/data/free-flow-speeds` holds capital-region free-flow speeds that have not been updated since 2010 and will not be. Its TMS (LAM) station data continues to update.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The update ran from 10:24 to 11:02. There were two changes:
- Road: DPO-188, TMS (LAM) station data is also available in Datex II format.
- Marine: DPO-196, BETA interfaces got their own controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5.00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: Sijaintisyöte gtfs-rt-locations päivitetään 10 sekunnin välein. Muutostiedot gtfs-rt-updates (muutokset, ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: AIS-tyypit 80–89 (tankkeri) muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:28-39

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, shown in the `limit` field, but it may change as the amount of data grows. Paging is cursor-based: you pass `?cursor=<nextCursor>` to get the next page.

To get the whole dataset at once, use the snapshot, which is generated every minute. Either set `limit=ALL` or add `/all` to the URL, for example `/api/charging-network/v1/locations/statuses/all`. The same works for the Datex II endpoints. A `?limit=ALL` request returns an HTTP 302 redirect to the snapshot endpoint, so calling the snapshot endpoint directly is recommended.
Sources: pages/afir-en.md:46-100

## mn-14
Answer: 1.1.2027 alkaen /api/port-call/v1/ -rajapintoihin ei tule enää uutta dataa, ja 1.7.2027 ne poistuvat käytöstä. Historiatieto on edelleen saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa 1.1.2027 jälkeen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:1-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin poistopäiväksi ilmoitettiin 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:20-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkittiin poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-18

## mn-18
Answer: Laskennallinen anturi 5122 KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Don't put any personal information in it, such as a person's name or email address. If you want several apps linked to you, use a nickname, for example `Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:35-38, 55-58

## mn-20
Answer: NOT DOCUMENTED. Dokumenteissa kerrotaan vain, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän; taulukon rajat (esim. yleisrajoitus 60/min/IP) koskevat kyselyitä ilman otsikkoa.
Sources: pages/ohjeita.md:37-45, 138-155; pages/ohjeita-en.md:139-156

## mn-24
Answer: Users are told in three ways:
- Deprecation notices go out through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.

New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:69-98

## mn-21
Answer: NOT DOCUMENTED. The documents say using the data is free and needs no agreement with Fintraffic; it is open data under CC BY 4.0, and no per-call price is mentioned.
Sources: pages/palvelun-esittely.md:45-51; pages/rautatieliikenne.md:2798-2805; pages/kayttoehdot.md:53-59

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnistautumista. Rajapintoja käytetään ilman tunnusta, ja suositeltu tunniste on Digitraffic-User-otsikko. Authorization-otsikkoa ei tueta kelikamerakuvien haussa (se aiheuttaa virheen 400). MQTT-viestejä voi kuunnella anonyymisti tai yleisellä tunnuksella digitraffic / digitrafficPassword.
Sources: pages/ohjeita.md:37-45, 386-390; pages/afir.md:194-197

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; the APIs are used with the optional Digitraffic-User header, and using the Authorization header in weather camera requests makes them fail with code 400.
Sources: pages/ohjeita-en.md:44-58, 338-342