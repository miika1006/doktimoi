## mn-01
Answer: Without the Digitraffic-User header you can make 5 requests per minute to MQTT, limited per IP address. If you go over the limit, the service returns error 429. Setting the header lets you make more requests.
Sources: pages/ohjeita-en.md:137-155; _posts/2024-12-03-api-throttles-turned-on-en.md:1-21

## mn-02
Answer: Ilman Digitraffic-User-otsikkoa kelikamerakuviin saa tehdä 60 kyselyä minuutissa IP-osoitetta kohden. Rajan ylittyessä palvelu palauttaa virhekoodin 429. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: You get error code 406. Compression is mandatory on all interfaces except weather camera images. To use it, include the `Accept-Encoding: gzip` header in the request. Most libraries add this header automatically.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Vanha rajapintaversio on saatavilla vielä kuusi kuukautta sen jälkeen, kun uusi versio on julkaistu ja vanha merkitty vanhentuneeksi. Sen jälkeen se poistetaan palvelusta. Tänä aikana vanhan rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:67-75; pages/ohjeita-en.md:71-80

## mn-05
Answer: The old SOAP interfaces reached end of life on 31.8.2017. They had provided road traffic data for almost 10 years, and the data had also been open data since 2014. The new REST interfaces replaced them.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29.12.2017. These endpoints stopped updating:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`
- `/api/v1/data/fluency-history/{id}`: its history ends on 29.12.

`/api/v1/data/free-flow-speeds` contains capital region free-flow speeds that have not been updated since 2010 and will not be updated. Its TMS (LAM) point data continues to update. An extra production deployment was done on 28.12.2017 between 12:00 and 13:00.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02. There were two changes:
- Road: DPO-188, TMS (LAM) station data also became available in Datex II format.
- Marine: DPO-196, BETA interfaces got their own Controller.

This comes from the Finnish-language notice; no English version was found.
Sources: _posts/2017-10-03-release.md:1-28

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä. Paketteja on kolme:
- gtfs-all.zip: kaikki junat
- gtfs-passenger.zip: matkustajajunat
- gtfs-passenger-stops.zip: matkustajajunat ja vain ne pysähdykset, joissa juna oikeasti pysähtyy
Sources: pages/rautatieliikenne.md:590-599

## mn-09
Answer: Sijaintisyöte gtfs-rt-locations päivitetään 10 sekunnin välein. Muutostiedot gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:601-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Alkuperäiset arvot 80–89 (tankkeri) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:19-24

## mn-13
Answer: The page size is currently fixed at 500, shown in the `limit` field. It may change in the future as the amount of data grows. Paging uses a cursor: you request the next page with `?cursor=<nextCursor>`, and when `nextCursor` is null or missing there are no more pages. The documents do not describe any way to get the whole dataset in one request, so you have to page through it with the cursor.
Sources: pages/afir-en.md:46-90

## mn-14
Answer: Port Call v1 -rajapinnoista (/api/port-call/v1/) ei tule enää uutta dataa 1.1.2027 alkaen. Rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen. Vuonna 2026 v2:ssa on vain pilottiorganisaatioiden dataa, ja varsinainen tuotantokäyttö alkaa 1.1.2027.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat seuraavat rajapinnat:
- 13.4.2027: säätietojen v1-rajapinnat (paitsi ennusteiden v1-rajapinnat, jotka poistuvat jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat.
- 13.4.2027: DATEX II 2.2.3 -rajapinnat. Poisto siirtyi tähän päivään aiemmin ilmoitetusta 20.10.2026.
- 1.7.2027: Port Call v1 -rajapinnat. Niihin ei tule uutta dataa enää 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-24; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Aiemmin ilmoitettiin 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-18

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:50

## mn-19
Answer: Do not put any personal information in the header, such as a person's name or email address. The Finnish guide adds that if you have several applications you want linked to you, use a nickname, for example `Junamies/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:52-58; pages/ohjeita.md:45-52

## mn-20
Answer: NOT DOCUMENTED. Dokumenteissa on rajat vain kyselyille ilman otsikkoa (esim. yleisraja 60/min, MQTT 5/min, infra- ja jeti-api 30/min). Otsikon kanssa sanotaan vain, että kyselyitä voi tehdä "huomattavasti enemmän", ilman lukuarvoa.
Sources: pages/ohjeita.md:136-155; pages/ohjeita.md:37-41; _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer: Users are told in three ways:
- Deprecation notices go out through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the page Support → API changes.

New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98; pages/ohjeita.md:82-95

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price: using the data is free and needs no contract with Fintraffic. The data is licensed under CC 4.0 BY, which allows commercial use as long as you credit the source.
Sources: pages/palvelun-esittely-en.md:46-52; pages/kayttoehdot-en.md:11-14

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnusta. Niissä suositellaan Digitraffic-User-otsikkoa ja kerrotaan, että MQTT:tä voi kuunnella anonyymisti; jos ohjelmisto vaatii tunnukset, käytetään digitraffic/digitrafficPassword.
Sources: pages/ohjeita.md:37-52; pages/afir-en.md:190-195

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer token. They only say that sending an Authorization header makes weathercam requests fail with code 400, and that MQTT can be used anonymously (or with digitraffic/digitrafficPassword if the client requires credentials).
Sources: pages/ohjeita-en.md:338-342; pages/afir-en.md:190-195