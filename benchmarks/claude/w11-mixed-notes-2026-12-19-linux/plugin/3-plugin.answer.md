## mn-01
Answer: 5 requests per minute, counted per IP address. This limit applies when you don't send the Digitraffic-User header. If you go over a limit, the service returns error code 429.
Sources: pages/ohjeita-en.md:135-156

## mn-02
Answer: Ilman Digitraffic-User-otsikkoa kelikamerakuviin saa tehdä 60 kyselyä minuutissa IP-osoitetta kohden. Otsikon kanssa kyselyjä saa tehdä enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita-en.md:135-156

## mn-03
Answer: You get error code `406`. Compression is mandatory on all interfaces except weather camera images. To allow it, send the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kun uusi versio julkaistaan, vanha versio merkitään vanhentuneeksi. Se on saatavilla vielä kuusi kuukautta, minkä jälkeen se poistetaan palvelusta. Tänä aikana tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:63-76; pages/ohjeita-en.md:67-79

## mn-05
Answer: On 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:12-22

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29 December 2017. The affected endpoints were:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`: data stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/{id}`: data stopped updating.
- `/api/v1/data/fluency-history/{id}`: history ends on 29 December.
- `/api/v1/data/free-flow-speeds`: the PKS free-flow speeds there had not updated since 2010 and will not update. The TMS (LAM) station data in this endpoint keeps updating.

Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The update ran from 10:24 to 11:02. Road (TIE): DPO-188, TMS (LAM) station data also made available in Datex II format. Marine (MERI): DPO-196, a separate controller for the BETA APIs.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevat junat ja menneet junat viimeiseltä seitsemältä päivältä. Paketteja on kolme:
- gtfs-all.zip: kaikki junat
- gtfs-passenger.zip: matkustajajunat
- gtfs-passenger-stops.zip: matkustajajunat ja vain ne pysähdykset, joissa juna oikeasti pysähtyy

Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit takes up six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Alkuperäiset arvot 80–89 (tankkeri) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size (`limit`) is currently fixed at 500, but it may change as the amount of data grows. To get the whole dataset at once, set `limit=ALL` or append `/all` to the URL. Either way you get a snapshot file that is generated every minute. A `?limit=ALL` request returns an HTTP 302 redirect to `/api/charging-network/v1/locations/statuses/all`, and the docs recommend calling that snapshot endpoint directly. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:80-100

## mn-14
Answer: /api/port-call/v1/ -rajapintoihin ei tule uutta dataa 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on edelleen saatavilla. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer:
- 13.4.2027: muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat.
- 13.4.2027: DATEX II 2.2.3 -rajapinnat (siirretty alun perin ilmoitetusta 20.10.2026).
- Port Call v1 (/api/port-call/v1/): uutta dataa ei tule 1.1.2027 alkaen, ja rajapinnat poistuvat 1.7.2027.

Sources: _posts/2026-10-27-road-deprecated-apis.md:1-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Poistumispäiväksi ilmoitettiin aiemmin 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkittiin poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-18

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h): keskinopeus viimeiseltä viideltä minuutilta. Jos tarvitset prosenttiosuuden vapaasta nopeudesta, se on anturi 5158 (KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1_VVAPAAS1).
Sources: pages/lam.md:43-52

## mn-19
Answer: Don't put any personally identifiable information in it, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, e.g. `Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:35-58

## mn-20
Answer: NOT DOCUMENTED. Ohjeissa sanotaan vain, että otsikon kanssa pyyntöjä saa tehdä enemmän. Taulukon rajat koskevat pyyntöjä ilman otsikkoa: yleisraja 60, MQTT 5, kelikamerakuvat 60, V1-rajapinnat 60, infra- ja jeti-api 30 pyyntöä minuutissa.
Sources: pages/ohjeita-en.md:46-48, 135-156

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` (e.g. `true`) and `Sunset` (the planned removal date). Deprecated APIs and their sunset dates are also listed on the page Support → API changes. New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:81-98

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they say the data is licensed under CC 4.0 BY, which allows use even commercially as long as you credit the source.
Sources: pages/kayttoehdot-en.md:1-14; pages/tie-ja-katuverkko-en.md:30

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei ole OAuth-tunnusten hakuohjetta. Ne kertovat vain, että Authorization-otsikon käyttö saa kelikamerapyynnöt epäonnistumaan koodilla 400, ja MQTT-viestejä voi kuunnella anonyymisti; jos ohjelmisto vaatii tunnuksen, voi käyttää tunnusta digitraffic / digitrafficPassword.
Sources: pages/ohjeita-en.md:338-342; pages/afir.md:192-197

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; they say only that using the Authorization header makes weathercam requests fail with code 400, and that clients identify themselves with the Digitraffic-User header instead.
Sources: pages/ohjeita-en.md:338-342; pages/ohjeita-en.md:24-58