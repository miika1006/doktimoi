## mn-01
Answer: 5 requests per minute, counted per IP address. This limit applies to requests sent without the Digitraffic-User header. Going over it returns error code 429.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa Digitraffic-User-otsikkoa ei ole. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: Error code 406. Compression is mandatory on all interfaces except weather camera images, and you enable it with the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Vielä kuusi kuukautta. Sen jälkeen vanha versio poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:67-76; pages/ohjeita-en.md:71-77

## mn-05
Answer: On 31 August 2017 (31.8.2017). The old SOAP interfaces had provided road traffic data for almost 10 years, and the new REST APIs replace them.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29.12.2017. After that:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- The history in `/api/v1/data/fluency-history/{id}` ends on 29.12.
- The PKS free-flow speeds in `/api/v1/data/free-flow-speeds` have not updated since 2010 and will not update. The TMS (LAM) point data in that endpoint keeps updating.

An extra production installation was done on 28.12.2017, 12:00–13:00.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02. The changes were:
- Road: DPO-188, TMS (LAM) station data also in Datex II format.
- Marine: DPO-196, a separate Controller for BETA APIs.

This comes from the Finnish post; I found no English version.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-599

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:601-604

## mn-10
Answer: One Sm5 unit takes up six subsectors. For comparison, one Sm1, Sm2 or Sm4 unit takes four, and one IC, P or S carriage takes one.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: NOT DOCUMENTED. Dokumentit kertovat, että alustyypit muunnetaan taulukon mukaan yleisiksi tyypeiksi (esim. 20–29 → 20, 40–49 → 40). Lukemastani taulukon osasta (riveille 31–37 asti) tankkerien rivi ei löytynyt, eikä taulukon loppua tarkistettu.
Sources: pages/ais-kuvaus.md:26-37

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:19-24

## mn-13
Answer: The page size (`limit`) is currently fixed at 500, but it may change as the amount of data grows. Paging uses a cursor: add `?cursor=<nextCursor>` to get the next page.

To get the whole dataset at once, use the snapshot file, which is generated every minute. Either:
- append `/all` to the URL, e.g. `/api/charging-network/v1/locations/statuses/all`, or
- set `?limit=ALL`, which returns an HTTP 302 redirect to the snapshot endpoint.

Using the snapshot endpoint directly is recommended. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:46-110

## mn-14
Answer: /api/port-call/v1/ -rajapinnoista ei tule enää uutta dataa 1.1.2027, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen, ja tuotantokäyttö alkaa 1.1.2027.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer:
- 13.4.2027: muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026).
- 13.4.2027: kaikki liikennetiedotteiden v1-rajapinnat.
- 13.4.2027: DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat. Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Aiemmin ilmoitettiin poistumispäiväksi 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15-17

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1, yksikkö km/h. Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:50

## mn-19
Answer: No personal information (PII), such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, e.g. `Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Dokumentit sanovat vain, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän kuin ilman sitä (rajat ilman otsikkoa: yleisesti 60/min, MQTT 5/min).
Sources: pages/ohjeita.md:136-155; _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer: Through three channels:
- Notices on the Digitraffic status service (status.digitraffic.fi).
- HTTP headers returned by deprecated APIs: `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- The Support → API changes page, which lists deprecated APIs and their sunset dates.

New API versions are also announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:87-98; pages/ohjeita.md:76-95

## mn-21
Answer: NOT DOCUMENTED. The documents say the data is free to use without a contract with Fintraffic, and that its CC 4.0 BY licence allows commercial use if you credit the source; no per-call price is given.
Sources: pages/palvelun-esittely-en.md:43-52; pages/kayttoehdot-en.md:1-21

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei ole OAuth-tunnusten hakua. Tunnistautumiseen ne neuvovat käyttämään Digitraffic-User-otsikkoa, jossa on käyttäjätaho ja/tai sovellus.
Sources: pages/ohjeita.md:37-45; pages/ohjeita-en.md:338-342

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer token; they recommend the Digitraffic-User header and say sending an Authorization header makes weathercam requests fail with code 400.
Sources: pages/ohjeita-en.md:338-342; pages/ohjeita-en.md:44-57