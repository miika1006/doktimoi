## mn-01
Answer: 5 requests per minute, limited per IP address. This limit applies only to requests that do not include the Digitraffic-User header.
Sources: pages/ohjeita.md:136-156; pages/ohjeita-en.md:146-155

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden ilman Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-156

## mn-03
Answer: HTTP error code `406`. Compression is mandatory on all interfaces except weather camera images, and you enable it with the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:119-125; pages/ohjeita.md:119-126

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi ja poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-77

## mn-05
Answer: 31 August 2017 (31.8.2017). The old SOAP interfaces had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:12-22

## mn-06
Answer: The system was shut down on 29.12.2017. These endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`: stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`: stopped updating.
- `/api/v1/data/fluency-history/{id}`: history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: the capital region free-flow speeds had not been updated since 2010 and would not be updated in future. The TMS (LAM) station data in this endpoint keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:13-32

## mn-07
Answer: The update ran on 3.10.2017 from 10:24 to 11:02.
- Road (TIE): DPO-188, TMS (LAM) station data also offered in Datex II format.
- Marine (MERI): DPO-196, a separate controller for the BETA APIs.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5.00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
- gtfs-all.zip: kaikki junat.
- gtfs-passenger.zip: matkustajajunat.
- gtfs-passenger-stops.zip: matkustajajunat ja vain ne pysähdykset, joissa juna oikeasti pysähtyy.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: Sijaintisyöte gtfs-rt-locations päivitetään 10 sekunnin välein. Muutostiedot gtfs-rt-updates (muutostiedot, ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit takes up six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkerin alustyypit 80–89 muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-39; pages/ais-kuvaus-en.md:26-38

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois AIS-aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size (the `limit` field) is currently fixed at 500, but this may change as the amount of data grows. Paging is cursor-based: you fetch the next page with `?cursor=<nextCursor>`.

To get the whole dataset at once, either set `limit=ALL` or append `/all` to the URL. This returns a snapshot file that is generated every minute. A `?limit=ALL` request returns an HTTP 302 redirect to the snapshot endpoint (e.g. `/api/charging-network/v1/locations/statuses/all`), and calling the snapshot endpoint directly is recommended. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:46-100

## mn-14
Answer: 1.1.2027 alkaen /api/port-call/v1/ -rajapintoihin ei tule enää uutta dataa, mutta historiatieto on vielä saatavissa. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer:
- **13.4.2027:** säätietojen v1-rajapinnat (paitsi ennusteiden v1-rajapinnat, jotka poistuivat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa 1.1.2027 jälkeen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:1-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Poistumisen ilmoitettiin aiemmin tapahtuvan 20.10.2026, mutta 27.10.2026 julkaistussa tiedotteessa poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17; _posts/2026-08-18-road-datex2-3-7.md:27-33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi, ja `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026. Rajapinta ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not put any personally identifiable information in it, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:36-58

## mn-20
Answer: NOT DOCUMENTED. Dokumentit antavat rajat vain kyselyille ilman otsikkoa (esim. yleisraja 60/min, MQTT 5/min) ja sanovat, että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", mutta eivät anna lukua.
Sources: pages/ohjeita.md:136-156; pages/ohjeita.md:39-45; pages/ohjeita-en.md:146-151

## mn-24
Answer:
- Deprecations are announced through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, which give the deprecation and the planned removal date (e.g. `Deprecation: true`, `Sunset: Tue,1 Nov 2022 00:00:00 GMT`).
- Deprecated APIs and their sunset dates are also listed on the Support → API changes page.
- New API versions are announced on the website and in the road, marine and rail Google groups.
Sources: pages/ohjeita-en.md:87-98; pages/ohjeita.md:78-95

## mn-21
Answer: NOT DOCUMENTED. The documents do not mention any per-call price or commercial-use pricing; "price" only shows up as a field in the app sign-up form and in the AFIR charging tariff data.
Sources: pages/ilmoita-oma-sovellus-en.md:20-30; pages/afir-en.md:139-143

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnistusta. Niissä mainitaan vain, että Authorization-otsikon käyttö saa kelikamerapyynnöt epäonnistumaan koodilla 400, ja että MQTT:tä voi kuunnella anonyymisti (tarvittaessa tunnuksella digitraffic / digitrafficPassword).
Sources: pages/ohjeita-en.md:338-342; pages/afir.md:194-197

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication. Requests are identified with the Digitraffic-User header, and sending an Authorization header makes weathercam requests fail with code 400.
Sources: pages/ohjeita-en.md:338-342; pages/ohjeita-en.md:46-52