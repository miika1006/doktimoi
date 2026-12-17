## mn-01
Answer: 5 requests per minute, limited per IP address. This limit applies to requests sent without the Digitraffic-User header. You can make more requests when the header is set.
Sources: pages/ohjeita-en.md:137-157

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:145-156

## mn-03
Answer: Error code `406`. Compression is mandatory on all interfaces except weather camera images. You enable it by sending the `Accept-Encoding: gzip` header, which most libraries add automatically.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha rajapinta merkitään vanhentuneeksi ja se poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-76

## mn-05
Answer: On 31 August 2017 (31.8.2017). The old SOAP interfaces had provided road traffic data for almost 10 years, and the data was also available as open data from 2014 onward.
Sources: _posts/2017-08-31-old-api-eol.md:12-22

## mn-06
Answer: The capital region (PKS) travel time system stopped on 29 December 2017. After that:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}` history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: the PKS free-flow speeds had not been updated since 2010 and will not be updated. The LAM station data in this endpoint continues to update.

An extra production installation was made on 28.12.2017 at 12:00–13:00.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The update ran on 3.10.2017 from 10:24 to 11:02.
- Road: DPO-188 – LAM station data also provided in Datex II format.
- Marine: DPO-196 – a separate Controller for the BETA APIs.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat sekä menneisyyden junat viimeiseltä seitsemältä päivältä.
- gtfs-all.zip sisältää kaikki junat.
- gtfs-passenger.zip sisältää vain matkustajajunat.
- gtfs-passenger-stops.zip sisältää matkustajajunat ja vain ne pysähdykset, joissa juna oikeasti pysähtyy.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein. Molemmat ovat protobuf-muodossa, ja niitä vastaava GTFS-paketti on gtfs-passenger-stops.zip.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors. For comparison, Sm1, Sm2 and Sm4 units take four subsectors, and IC, P and S carriages take one each.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Alkuperäiset arvot 80–89 muunnetaan arvoksi 80 (Tankkeri).
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size (`limit`) is currently fixed at 500, but it may change as the amount of data grows. Pagination is cursor-based: you pass `?cursor=<nextCursor>`, and a `null` or missing `nextCursor` means there are no more pages.

To get the full dataset at once, set `limit=ALL` or append `/all` to the URL. This returns a snapshot file generated every minute, and the same applies to the Datex II endpoints. A `?limit=ALL` request returns an HTTP 302 redirect to the snapshot endpoint (e.g. `/api/charging-network/v1/locations/statuses/all`), so calling the snapshot endpoint directly is recommended.
Sources: pages/afir-en.md:46-100

## mn-14
Answer: Port Call v1 (`/api/port-call/v1/`) -rajapintoihin ei tule enää uutta dataa 1.1.2027 alkaen, mutta historiatieto on vielä saatavissa. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Dokumenteissa on kaksi tiedotetta, jotka koskevat vuoden 2027 poistoja:
- **13.4.2027:** muut säätietojen v1-rajapinnat (ennusteiden v1 poistuu jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 jälkeen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin poistumispäiväksi ilmoitettiin 20.10.2026, mutta 27.10.2026 julkaistun tiedotteen mukaan poisto siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Suunnitteilla on tuki DATEX II -versioille 3.7 ja 4.0.
Sources: _posts/2026-10-27-road-deprecated-apis.md:20-25; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-datan jakelu on päättynyt Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi 5122 KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h) antaa keskinopeuden viimeiseltä viideltä minuutilta. Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:41-51

## mn-19
Answer: Do not send any personal information, such as a person's name or email address. If you have several applications you want linked to you, use a nickname instead, e.g. `Digitraffic-User: Junamies/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:54-57; pages/ohjeita.md:47-52

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain, että taulukon rajat (esim. yleisraja 60/min, MQTT 5/min) koskevat kyselyitä ilman otsikkoa ja että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän"; tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:39-45; pages/ohjeita.md:145-156; _posts/2024-12-03-api-throttles-turned-on.md:15-20

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset` with the planned removal date, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their removal dates are also listed on the Support → API changes page (Tuki → Rajapintojen muutokset). New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita.md:78-95

## mn-21
Answer: NOT DOCUMENTED. The terms of service say only that the open data is licensed under Creative Commons 4.0 BY, which allows use even commercially as long as the source is credited; no per-call price is given.
Sources: pages/kayttoehdot-en.md:11-14

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnusta. Niissä sovellus tunnistetaan Digitraffic-User-otsikolla, ja käyttäjähallinta ja API-avaimet on vasta piilotettu kehityskohde. Ohjeiden mukaan Authorization-otsikko saa kelikamerapyynnöt epäonnistumaan koodilla 400.
Sources: pages/ohjeita.md:39-45; _developments/yleinen-digitraffic-user-management.md:1-15; pages/ohjeita-en.md:338-342

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication. The application is identified with the Digitraffic-User header, and using an Authorization header makes weathercam requests fail with code 400; user management and API keys appear only as a hidden development item.
Sources: pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management.md:1-15; pages/ohjeita.md:39-45