## mn-01
Answer: Without the Digitraffic-User header, MQTT allows at most 5 requests per minute, counted per IP address. If you send the header, you can make more requests. Going over the limit returns error code 429.
Sources: pages/ohjeita-en.md:137-155; pages/ohjeita.md:136-155

## mn-02
Answer: Ilman Digitraffic-User-otsikkoa kelikamerakuviin saa tehdä enintään 60 kyselyä minuutissa IP-osoitetta kohden. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: The service returns error code `406`. Compression is mandatory on all interfaces except weather camera images. To allow it, send the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Vanha rajapintaversio on saatavilla vielä kuusi kuukautta uuden version julkaisun jälkeen, ja sitten se poistetaan palvelusta. Vanha versio merkitään vanhentuneeksi, kun uusi julkaistaan. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:67-75; pages/ohjeita-en.md:71-81

## mn-05
Answer: The old SOAP interfaces reached end of life on 31 August 2017. They had provided road traffic data for almost 10 years, and since 2014 the data had also been available as open data.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The capital region (PKS) travel time system stopped on 29 December 2017. These endpoints were affected:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`: data stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`: data stopped updating.
- `/api/v1/data/fluency-history/{id}`: history ends on 29 December.
- `/api/v1/data/free-flow-speeds`: the capital region free-flow speeds have not updated since 2010 and will not update. The endpoint's LAM station data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production applications were updated on 3 October 2017 from 10:24 to 11:02. There were two changes:
- Road: DPO-188, LAM station data is also available in Datex II format.
- Marine: DPO-196, beta APIs got their own Controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: GTFS-paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-595

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein. Molemmat feedit ovat protobuf-muodossa.
Sources: pages/rautatieliikenne.md:597-604

## mn-10
Answer: One Sm5 unit takes up six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Alkuperäiset arvot 80–89 muunnetaan arvoksi 80 (Tankkeri).
Sources: pages/ais-kuvaus.md:28-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size is shown in the `limit` field and is currently fixed at 500. This may change as the amount of data grows. Pagination uses a cursor: you get the next page with `?cursor=<nextCursor>`.

To get the whole dataset at once, use the snapshot file, which is generated every minute. Either append `/all` to the URL (for example `/api/charging-network/v1/locations/statuses/all`) or set `limit=ALL`. A request with `?limit=ALL` returns an HTTP 302 redirect to the `/all` snapshot endpoint, so calling the snapshot endpoint directly is recommended. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:46-110

## mn-14
Answer: Port Call v1 -rajapinnoista (`/api/port-call/v1/`) ei tule enää uutta dataa 1.1.2027 alkaen, mutta historiatieto on vielä saatavissa. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- **13.4.2027:** muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat.
- **13.4.2027:** DATEX II 2.2.3 -rajapinnat. Aiemmin poistopäiväksi oli ilmoitettu 20.10.2026.
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:14-27; _posts/2026-11-13-port-call-v1.md:15-22

## mn-16
Answer: DATEX II 2.2.3 -rajapinnat poistuvat 13.4.2027. Alun perin poistopäiväksi ilmoitettiin 20.10.2026, mutta 27.10.2026 julkaistun tiedotteen mukaan poisto siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17; _posts/2026-08-18-road-datex2-3-7.md:27-33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-22

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (yksikkö km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:43-51

## mn-19
Answer: Do not send any personal information, such as a person's name or email address, in the header. The Finnish version adds that if you have several applications you want linked to you, you can use a nickname, for example `Digitraffic-User: Junamies/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:54-57; pages/ohjeita.md:47-52

## mn-20
Answer: NOT DOCUMENTED. Dokumenteissa ei ole numeerista rajaa otsikon kanssa tehdyille kyselyille. Niissä sanotaan vain, että taulukon rajat koskevat kyselyitä ilman Digitraffic-User-otsikkoa ja että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-155; pages/ohjeita-en.md:137-155

## mn-24
Answer: Users are told in three ways:
- Deprecation notices are given through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.

New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:69-98

## mn-21
Answer: NOT DOCUMENTED. No per-call price is given anywhere. The terms of service say Fintraffic's open data is licensed under Creative Commons 4.0 BY, which allows use even commercially as long as you credit the source. Road Network datasets can be downloaded free of charge.
Sources: pages/kayttoehdot-en.md:1-14; pages/tie-ja-katuverkko-en.md:30

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnuksen hakemista. Ne kertovat, että rajapintojen kutsuissa suositellaan Digitraffic-User-otsikkoa ja että MQTT-viestejä voi kuunnella anonyymisti. Jos MQTT-ohjelmisto vaatii tunnuksen, voi käyttää tunnusta `digitraffic` ja salasanaa `digitrafficPassword`.
Sources: pages/ohjeita.md:39-52; pages/afir.md:192-197

## mn-23
Answer: NOT DOCUMENTED. The documents do not describe getting a bearer token. The only authentication-related note is that sending an Authorization header makes weathercam requests fail with code 400. Requests are otherwise identified with the Digitraffic-User header.
Sources: pages/ohjeita-en.md:338-342; pages/ohjeita-en.md:46-57