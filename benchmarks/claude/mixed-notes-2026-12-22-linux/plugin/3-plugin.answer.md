## mn-01
Answer: 5 requests per minute, counted per IP address. The limits in the table apply to requests sent without the Digitraffic-User header, and you can make more requests when the header is set. Requests over the limit get error code 429.
Sources: pages/ohjeita-en.md:122-140

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Taulukon rajoitukset koskevat kyselyitä, joissa Digitraffic-User-otsikkoa ei ole mukana. Kun raja ylittyy, palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:137-156

## mn-03
Answer: You get error code 406. Compression is required on all interfaces except weather camera images. Turn it on with the `Accept-Encoding: gzip` header; most libraries add this header automatically.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kun uusi versio julkaistaan, vanha versio merkitään vanhentuneeksi ja on saatavilla vielä kuusi kuukautta. Sen jälkeen se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:64-77

## mn-05
Answer: 31 August 2017 (31.8.2017). The old interfaces had provided road traffic data for almost 10 years, and since 2014 the same data had also been available as open data.
Sources: _posts/2017-08-31-old-api-eol.md:1-16

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29.12.2017. The affected endpoints were:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`: data stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`: data stopped updating.
- `/api/v1/data/fluency-history/{id}`: history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: its PKS free-flow speeds have not updated since 2010 and will not update. Its LAM point data keeps updating.

An extra production installation was done on 28.12.2017 from 12:00 to 13:00.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The update ran on 3.10.2017 from 10:24 to 11:02. Road: DPO-188, LAM station data also became available in Datex II format. Marine: DPO-196, beta APIs got their own Controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5.00. Se sisältää kaikki tulevat junat sekä menneet junat viimeiseltä seitsemältä päivältä. Paketteja on kolme:
- gtfs-all.zip sisältää kaikki junat.
- gtfs-passenger.zip sisältää vain matkustajajunat.
- gtfs-passenger-stops.zip sisältää matkustajajunat ja vain ne pysähdykset, joissa juna oikeasti pysähtyy.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Alkuperäiset arvot 80–89 (tankkeri) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:28-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, as shown in the `limit` field, but this may change in the future. Paging is cursor-based: add `?cursor=<nextCursor>` to get the next page, and when `nextCursor` is null or missing there are no more pages. To get the whole dataset at once, use the snapshot file, which is generated every minute. Either append `/all` to the URL (for example `/api/charging-network/v1/locations/statuses/all`) or set `limit=ALL`. A `?limit=ALL` request returns an HTTP 302 redirect to the `/all` snapshot endpoint, and the docs recommend calling `/all` directly. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:48-110

## mn-14
Answer: Uutta dataa ei tule /api/port-call/v1/-rajapintoihin enää 1.1.2027 alkaen (datan päivitys loppuu vuodenvaihteessa), mutta historiatieto on yhä saatavilla. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer:
- **13.4.2027:** muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:1-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettiin, että ne poistuvat 20.10.2026, mutta poisto siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:20-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-15; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-datan jakelu on päättynyt Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-18

## mn-18
Answer: Laskennallinen anturi 5122 KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not put personal information, such as a person's name or email address, or any other PII in the header. If you want to be identified as the owner of several apps, use a nickname, for example `Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:35-60

## mn-20
Answer: EI DOKUMENTOITU. Dokumenteissa kerrotaan vain, että taulukon rajat koskevat kyselyitä ilman otsikkoa ja että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän, mutta tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:39-45, 137-156; pages/ohjeita-en.md:47-50, 127-140

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:67-98

## mn-21
Answer: NOT DOCUMENTED. The documents say Digitraffic data is free to use (also in Road Network data) and needs no agreement with Fintraffic, but users must follow the open-data terms of use (CC 4.0 BY). They mention no per-call price.
Sources: pages/palvelun-esittely.md:45-51; pages/kayttoehdot.md:53-59; pages/tie-ja-katuverkko.md:24-31

## mn-22
Answer: EI DOKUMENTOITU. OAuth-tunnusten hakemisesta ei ole ohjetta. Dokumenteissa suositellaan Digitraffic-User-otsikkoa sovelluksen tunnistamiseen, ja kehityskohteena on piilotettu "User Management" (käyttäjähallinta ja API-avaimet, DPO-1680).
Sources: pages/ohjeita.md:24-60; _developments/yleinen-digitraffic-user-management-en.md:1-14

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication. The only related point is that using the Authorization header makes weathercam requests fail with code 400. API keys and user management appear only as a hidden development item (DPO-1680), and the documents ask users to identify themselves with the Digitraffic-User header.
Sources: pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14; pages/ohjeita-en.md:47-60