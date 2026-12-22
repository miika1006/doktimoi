All 24 answers are below. Two questions aren't covered by the docs: mn-20 (the exact limit with the Digitraffic-User header) and mn-22/mn-23 (OAuth or bearer tokens). mn-21 is not documented as asked, because the docs say using the data is free.

## mn-01
Answer: 5 requests per minute per IP address. Going over the limit returns HTTP 429. You can make considerably more requests if you send the header.
Sources: pages/ohjeita-en.md:137-155; pages/ohjeita.md:136-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Rajan ylittyessä palvelu palauttaa virhekoodin 429. Digitraffic-User-otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-156; pages/ohjeita-en.md:137-155

## mn-03
Answer: Error code 406. Compression is mandatory on all interfaces except weather camera images; send `Accept-Encoding: gzip`.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Vanha versio on saatavilla vielä kuusi kuukautta, minkä jälkeen se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:67-75; pages/ohjeita-en.md:69-80

## mn-05
Answer: 31 August 2017 (31.8.2017). The old interfaces had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:1-16

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29.12.2017. After that:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- The history in `/api/v1/data/fluency-history/{id}` ends on 29.12.
- `/api/v1/data/free-flow-speeds` still contains the PKS free-flow speeds, but they have not been updated since 2010 and will not be. The endpoint's LAM point data keeps updating.

Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The update ran on 3.10.2017, 10:24–11:02, and made two changes:
- Road: DPO-188, LAM station data also made available in Datex II format.
- Marine: DPO-196, a separate Controller for the BETA APIs.

Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:597-604

## mn-10
Answer: One Sm5 unit takes up six subsectors.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Alkuperäiset arvot 80–89 (tankkeri) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is fixed at 500 for now, but it may change as the amount of data grows. Pagination is cursor-based: use `?cursor=<nextCursor>` until `nextCursor` is null or missing.

To get the whole dataset at once, fetch the snapshot file, which is generated every minute:
- Append `/all` to the URL, for example `/api/charging-network/v1/locations/statuses/all`.
- Or set `limit=ALL`. This returns an HTTP 302 redirect to the snapshot endpoint, so using the `/all` endpoint directly is recommended.

The same applies to the Datex II endpoints.

Sources: pages/afir-en.md:46-115

## mn-14
Answer: Uutta dataa ei tule /api/port-call/v1/-rajapintoihin enää 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen, ja v2:n varsinainen tuotantokäyttö alkaa 1.1.2027.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer:
- 13.4.2027: tiepuolen muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuvat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa 1.1.2027 alkaen.

Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin poistopäiväksi ilmoitettiin 20.10.2026, mutta poisto siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:20-27; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17; _posts/2026-08-18-road-datex2-3-7.md:27-33

## mn-17
Answer: Ei ole. SSE-datan jakelu on päättynyt Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not put any personal information (PII) in the header, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, for example `Digitraffic-User: Junamies/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:36-60; pages/ohjeita.md:47-52

## mn-20
Answer: NOT DOCUMENTED. Ohjeiden mukaan otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", mutta tarkkaa lukua ei anneta; taulukon rajat (esim. yleisraja 60/min) koskevat vain pyyntöjä ilman otsikkoa.
Sources: pages/ohjeita.md:39-45, 136-156

## mn-24
Answer: Users are told in three ways:
- Deprecation notices go out through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.

New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.

Sources: pages/ohjeita-en.md:69-98

## mn-21
Answer: NOT DOCUMENTED. The documents do not give a price per API call; they say using the data is free and needs no agreement with Fintraffic, but users must follow the open-data terms of use (CC 4.0 BY attribution).
Sources: pages/palvelun-esittely.md:45-51; pages/kayttoehdot.md:53-59

## mn-22
Answer: NOT DOCUMENTED. Aineistossa ei kuvata OAuth-tunnuksia; tietojen käyttö ei edellytä sopimusta, ja kelikamerakuvien haussa Authorization-otsikkoa ei tueta (sen käyttö johtaa virheeseen 400).
Sources: pages/ohjeita.md:388-390; pages/palvelun-esittely.md:45-51

## mn-23
Answer: NOT DOCUMENTED. The documents do not describe bearer tokens; they say an Authorization header makes weathercam requests fail with code 400, and you identify yourself with the Digitraffic-User header instead.
Sources: pages/ohjeita-en.md:340-342; pages/ohjeita-en.md:47-55