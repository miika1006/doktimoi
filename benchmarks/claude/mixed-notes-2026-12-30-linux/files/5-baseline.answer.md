## mn-01
Answer: At most 5 requests per minute, limited per IP address. This applies to requests without the Digitraffic-User header. Exceeding the limit returns error code 429, and you can make more requests when the header is set.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: Enintään 60 kyselyä minuutissa IP-osoitetta kohden. Rajan ylittyessä palvelu palauttaa virhekoodin 429. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: Error code `406`. Compression is mandatory on all interfaces except weather camera images, so include the header `Accept-Encoding: gzip`.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Vanha versio merkitään vanhentuneeksi ja on saatavilla vielä kuusi kuukautta, minkä jälkeen se poistetaan palvelusta. Tänä aikana sen tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:70-75

## mn-05
Answer: 31 August 2017.
Sources: _posts/2017-08-31-old-api-eol.md:14-16

## mn-06
Answer: The system was shut down on 29 December 2017. The notice lists these endpoints as ceasing to provide up-to-date travel time data:
- `/api/v1/data/fluency-current` – data stops updating
- `/api/v1/data/fluency-current/{id}` – data stops updating
- `/api/v1/data/fluency-history-previous-day` – data stops updating
- `/api/v1/data/fluency-history-previous-day/{id}` – data stops updating
- `/api/v1/data/fluency-history/{id}` – history ends on 29 December
- `/api/v1/data/free-flow-speeds` – only the capital region free flow speeds are affected. They had not been updated since 2010 and will not be updated in future, but the endpoint's LAM (TMS) station data continues to update.

Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-29

## mn-07
Answer: The production applications were updated on 3 October 2017 between 10:24 and 11:02, with two changes:
- Road: DPO-188 – LAM (TMS) station data also available in Datex II format.
- Marine: DPO-196 – a separate Controller for the BETA APIs.

Sources: _posts/2017-10-03-release.md:2, 14-24

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä. Englanninkielisen sivun mukaan paketit ovat valmiina viimeistään klo 7:00. Siinä sisällöksi mainitaan vain nykyiset ja tulevat junat.
Sources: pages/rautatieliikenne.md:590-596, pages/rautatieliikenne-en.md:160-163

## mn-09
Answer: Sijaintisyöte (`gtfs-rt-locations`) päivitetään 10 sekunnin välein. Muutostiedot (`gtfs-rt-updates`: muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein. Englanninkielinen sivu sanoo syötteitä erittelemättä, että reaaliaikasyöte päivittyy 10 sekunnin välein.
Sources: pages/rautatieliikenne.md:598-604, pages/rautatieliikenne-en.md:176-177

## mn-10
Answer: Six subsectors per Sm5 unit.
Sources: pages/pysahdyssektorit-en.md:26-31, pages/pysahdyssektorit.md:31

## mn-11
Answer: Arvolle 80: alkuperäiset tankkeriarvot 80–89 muunnetaan kaikki arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, but this may change as the amount of data increases. To get the full dataset at once, fetch the snapshot file, which is generated every minute, in one of two ways:
- Append `/all` to the URL, e.g. `/api/charging-network/v1/locations/statuses/all`. This is the recommended way.
- Set `?limit=ALL`, which returns an HTTP 302 redirect to the snapshot endpoint.

The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:46-110

## mn-14
Answer: `/api/port-call/v1/`-rajapinnat poistuvat käytöstä 1.7.2027. Uutta dataa niihin ei tule enää 1.1.2027 alkaen, mutta historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen. Vuonna 2026 v2:ssa on vain pilottiorganisaatioiden dataa, ja varsinainen tuotantokäyttö alkaa 1.1.2027.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer: Dokumenttien mukaan vuonna 2027 poistuvat:
- **13.4.2027**: säätietojen v1-rajapinnat, lukuun ottamatta ennusteiden v1-rajapintoja, joiden poistumispäivä oli jo 3.11.2026
- **13.4.2027**: kaikki liikennetiedotteiden v1-rajapinnat
- **13.4.2027**: DATEX II 2.2.3 -rajapinnat (siirretty aiemmin ilmoitetusta päivästä 20.10.2026)
- **1.7.2027**: Port Call v1 -rajapinnat (`/api/port-call/v1/`); uutta dataa ei tule enää 1.1.2027 alkaen

Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27, _posts/2026-11-13-port-call-v1.md:15-22

## mn-16
Answer: 13.4.2027. Aiemmin ilmoitettu päivä oli 20.10.2026, mutta 27.10.2026 julkaistu tiedote siirsi poiston samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24, _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15, _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-datan jakelu on päättynyt Väyläviraston järjestelmämuutosten johdosta. Rajapinta `/api/sse/v1/measurements` ei enää vastaanota uutta dataa, ja se merkitään poistuvaksi 27.10.2026.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: Anturi 5122, `KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1` (yksikkö km/h).
Sources: pages/lam.md:41-50

## mn-19
Answer: Do not put any personal information (PII) in it, such as a person's name or email address. To be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED
Dokumenteissa on lukuarvot vain kyselyille ilman otsikkoa (esim. yleisrajoitus 60/min), ja otsikon kanssa kyselyitä kerrotaan voivan tehdä "huomattavasti enemmän" ilman tarkkaa rajaa.
Sources: pages/ohjeita.md:37-41, 136-155, _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer: Through these channels:
- Deprecation notices are given via the Digitraffic status service (https://status.digitraffic.fi), which can be followed as an ATOM feed.
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the page Support → API changes (`/en/support/api-changes/`).

Sources: pages/ohjeita-en.md:87-105, pages/tukikanavat-en.md:18-21

## mn-21
Answer: There is no per-call price: using the data is free and does not require a contract with Fintraffic. Commercial use is allowed under the Creative Commons 4.0 BY licence, as long as you credit the source and follow the licence terms.
Sources: pages/palvelun-esittely-en.md:49-52, pages/kayttoehdot-en.md:12-21

## mn-22
Answer: NOT DOCUMENTED
Dokumenteissa ei mainita OAuthia: rajapintojen data on avointa, käyttäjää pyydetään vain yksilöimään sovelluksensa Digitraffic-User-otsikolla, ja kelikamerakuvien haussa Authorization-otsikkoa ei tueta.
Sources: pages/ohjeita.md:24-60, 386-390, pages/palvelun-esittely.md:45-51, _developments/yleinen-digitraffic-user-management.md:10-15

## mn-23
Answer: NOT DOCUMENTED
The documents describe no bearer tokens: the data is distributed through open APIs, users are only asked to identify their application with the Digitraffic-User header, and using an Authorization header makes weathercam requests fail with code 400.
Sources: pages/ohjeita-en.md:24-65, 338-342, pages/palvelun-esittely-en.md:27-31, 49-52, _developments/yleinen-digitraffic-user-management-en.md:10-14