## mn-01
Answer: 5 requests per minute, limited per IP address. This limit applies only to requests without the Digitraffic-User header. With the header you can make more requests.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Taulukon rajat koskevat kyselyitä, joissa Digitraffic-User-otsikkoa ei ole mukana. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: HTTP 406. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kuusi kuukautta sen jälkeen, kun uusi versio on julkaistu ja vanha merkitty vanhentuneeksi. Sen jälkeen vanha versio poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75

## mn-05
Answer: 31 August 2017 (31.8.2017). The old SOAP interfaces had served road traffic data for almost 10 years, and since 2014 as open data. The new REST APIs replaced them.
Sources: _posts/2017-08-31-old-api-eol.md:14-22

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29.12.2017. After that, these endpoints stopped updating:
- `/api/v1/data/fluency-current`
- `/api/v1/data/fluency-current/{id}`
- `/api/v1/data/fluency-history-previous-day`
- `/api/v1/data/fluency-history-previous-day/{id}`
- `/api/v1/data/fluency-history/{id}`: the history ends on 29.12.

`/api/v1/data/free-flow-speeds` still contains the PKS free-flow speeds, but these have not updated since 2010 and will not update. Its LAM point data continues to update.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-33

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02.
- Road: DPO-188, LAM station data also in DATEX II format.
- Marine: DPO-196, a separate Controller for the BETA APIs.

The rail page also lists train data in GTFS format under 03.10.2017.
Sources: _posts/2017-10-03-release.md:1-25; pages/rautatieliikenne.md:221-222

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä. Paketteja on kolme:
- gtfs-all.zip: kaikki junat
- gtfs-passenger.zip: matkustajajunat
- gtfs-passenger-stops.zip: matkustajajunat ja vain todelliset pysähdykset
Sources: pages/rautatieliikenne.md:578-604

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivittyy 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumat ja perumiset) päivittyy minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: Six subsectors per Sm5 unit. For comparison, Sm1, Sm2 and Sm4 units take 4, and IC, P and S carriages take 1.
Sources: pages/pysahdyssektorit-en.md:26-31; pages/pysahdyssektorit.md:31

## mn-11
Answer: Arvoon 80. Alkuperäiset tankkerin tyyppiarvot ovat 80–89.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size (`limit`) is currently fixed at 500, but it may change as the amount of data grows. You page forward with `?cursor=<nextCursor>`.

To get the whole dataset, use the snapshot, which is generated every minute:
- Append `/all` to the URL, e.g. `/api/charging-network/v1/locations/statuses/all`.
- Or set `?limit=ALL`. This returns an HTTP 302 redirect to the `/all` snapshot endpoint, so using `/all` directly is recommended.

The same works for the DATEX II endpoints, e.g. `.../statuses/datex2-3.6/all`.
Sources: pages/afir-en.md:49-110

## mn-14
Answer: 1.1.2027 alkaen /api/port-call/v1/ -rajapintoihin ei tule enää uutta dataa, mutta historiatieto on vielä saatavissa. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: säätietojen v1-rajapinnat (paitsi ennusteiden v1-rajapinnat, jotka poistuivat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:17-25; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin poistumispäiväksi ilmoitettiin 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Tilalle suunnitellaan tukea versioille 3.7 ja 4.0.
Sources: _posts/2026-10-27-road-deprecated-apis.md:20-25; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15-17

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-20

## mn-18
Answer: Anturi KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (tunnus 5122, yksikkö km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:50

## mn-19
Answer: No personally identifiable information, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Dokumenteissa on vain rajat ilman otsikkoa (esim. yleisraja 60/min, MQTT 5/min) ja maininta, että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", ilman lukuarvoa.
Sources: pages/ohjeita.md:143-155; pages/ohjeita-en.md:144-156; _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer: Deprecations are announced in three ways:
- Notices on the Digitraffic status service (status.digitraffic.fi), which you can follow via its ATOM feed.
- Deprecated APIs return the HTTP headers `Deprecation: true` and `Sunset: <date>`.
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.

New API versions are announced on the Digitraffic website and the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-105

## mn-21
Answer: NOT DOCUMENTED. The documents state that using the data is free of charge and needs no contract with Fintraffic. Commercial use is allowed under CC 4.0 BY with attribution, and no per-call price is mentioned.
Sources: pages/palvelun-esittely.md:45-51; pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnuksia. Tunnistautumiseen käytetään Digitraffic-User-otsikkoa, Authorization-otsikkoa ei tueta kelikamerakuvien haussa, ja käyttäjähallinta ja API-avaimet mainitaan vain piilotettuna kehityskohteena.
Sources: pages/ohjeita.md:37-59, 386-390; _developments/yleinen-digitraffic-user-management.md:1-15

## mn-23
Answer: NOT DOCUMENTED. No bearer-token authentication is described. Users identify themselves with the Digitraffic-User header, and an Authorization header makes weathercam requests fail with code 400.
Sources: pages/ohjeita-en.md:44-57, 338-342; _developments/yleinen-digitraffic-user-management.md:1-15