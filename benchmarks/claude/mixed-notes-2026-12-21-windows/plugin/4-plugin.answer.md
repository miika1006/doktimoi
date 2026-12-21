## mn-01
Answer: 5 requests per minute per IP address. This limit applies to requests that do not include the Digitraffic-User header. Going over a limit returns error `429`.
Sources: pages/ohjeita-en.md:139-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyjä, joissa ei ole Digitraffic-User-otsikkoa. Rajan ylittyessä palvelu palauttaa virhekoodin `429`.
Sources: pages/ohjeita.md:138-155

## mn-03
Answer: Error code `406`. Compression is mandatory on all interfaces except weather camera images, and you enable it with the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha versio katsotaan vanhentuneeksi (deprecated) ja se poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virhekorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita-en.md:69-80

## mn-05
Answer: On 31 August 2017 (31.8.2017). The old SOAP interfaces had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:13-22

## mn-06
Answer: The capital region (PKS) travel time system stopped on 29 December 2017. These endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- The history in `/api/v1/data/fluency-history/{id}` ended on 29 December 2017.

`/api/v1/data/free-flow-speeds` has PKS free-flow speeds that have not updated since 2010 and will not update again. Its LAM point data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The update ran from 10:24 to 11:02.
- Road: DPO-188, LAM station data also became available in DATEX II format.
- Marine: DPO-196, BETA APIs got their own Controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevat junat sekä menneet junat viimeiseltä seitsemältä päivältä.
- gtfs-all.zip sisältää kaikki junat.
- gtfs-passenger.zip sisältää vain matkustajajunat.
- gtfs-passenger-stops.zip sisältää matkustajajunat ja vain ne pysähdykset, joissa juna oikeasti pysähtyy.
Sources: pages/rautatieliikenne.md:590-599

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Arvoon 80. Alkuperäiset arvot 80–89 (tankkeri) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size is fixed at 500 for now, shown in the `limit` field, but it may change as the amount of data grows. When `nextCursor` is `null` or missing, there are no more pages.

To get the whole dataset at once, use the snapshot that is built every minute: add `/all` to the URL (e.g. `/api/charging-network/v1/locations/statuses/all`) or pass `limit=ALL`. `?limit=ALL` returns an HTTP 302 redirect to the `/all` snapshot endpoint, so calling the snapshot URL directly is recommended. The same applies to the DATEX II endpoints.
Sources: pages/afir-en.md:46-90; pages/afir.md:94-107

## mn-14
Answer: /api/port-call/v1/ -rajapintoihin ei tule enää uutta dataa 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer:
- **13.4.2027:** muut säätietojen v1-rajapinnat (paitsi ennusteiden v1-rajapinnat, jotka poistuvat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä tiepuolen DATEX II 2.2.3 -rajapinnat.
- **1.1.2027:** Port Call v1 -rajapintoihin (/api/port-call/v1/) ei tule enää uutta dataa.
- **1.7.2027:** Port Call v1 -rajapinnat poistuvat käytöstä.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettiin, että ne poistuvat 20.10.2026, mutta poisto siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-22

## mn-18
Answer: `KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1`, joka antaa keskinopeuden viimeisen viiden minuutin ajalta. Lähde on LAM-asemien DATEX II 3.5 -rajapinta.
Sources: _posts/2025-01-14-new-api-tms-datex2.md:14-23

## mn-19
Answer: Do not put any personal or personally identifiable information in the header, such as a person's name or email address. If you want several apps to be identified as yours, use a nickname, e.g. `Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:35-62

## mn-20
Answer: NOT DOCUMENTED. Dokumenteissa ei ole lukuarvoa otsikon kanssa tehtäville pyynnöille. Ne kertovat vain, että taulukon rajat (esim. yleisraja 60/min, MQTT 5/min) koskevat kyselyjä ilman otsikkoa ja että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:138-155; pages/ohjeita-en.md:139-156

## mn-24
Answer: In three ways:
- Deprecation notices are given through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` (e.g. `Deprecation: true`) and `Sunset` (e.g. `Sunset: Tue,1 Nov 2022 00:00:00 GMT`).
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.

New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:69-98

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price. They only say the data is licensed under Creative Commons Attribution 4.0 and point to the terms-of-use page.
Sources: pages/rautatieliikenne.md:2796-2805

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnuksen hakemista. Ne mainitsevat vain, että MQTT-viestejä voi kuunnella anonyymisti, ja jos ohjelmisto vaatii tunnuksen, voi käyttää tunnusta digitraffic ja salasanaa digitrafficPassword. Lisäksi Authorization-otsikko saa kelikamerapyynnöt epäonnistumaan virhekoodilla 400.
Sources: pages/afir.md:192-197; pages/ohjeita-en.md:338-342

## mn-23
Answer: NOT DOCUMENTED. The documents do not describe bearer tokens. They say that using an `Authorization` header makes weathercam requests fail with code 400, and that applications are identified with the Digitraffic-User header instead.
Sources: pages/ohjeita-en.md:338-342; pages/ohjeita-en.md:22-62