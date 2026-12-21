## mn-01
Answer: 5 requests per minute, limited per IP address. This limit only applies to requests sent without the Digitraffic-User header.
Sources: pages/ohjeita.md:136-156; pages/ohjeita-en.md:146-148

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa.
Sources: pages/ohjeita.md:145-156

## mn-03
Answer: The service returns error code `406`. Compression is mandatory on all interfaces except weather camera images. To use it, send the header `Accept-Encoding: gzip`.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Vanha rajapintaversio on saatavilla vielä kuusi kuukautta, minkä jälkeen se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-76

## mn-05
Answer: On 31 August 2017 (31.8.2017). The documentation for the new REST interfaces was published as the replacement.
Sources: _posts/2017-08-31-old-api-eol.md:12-22

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29.12.2017. After that:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}` history ends on 29.12.
- `/api/v1/data/free-flow-speeds` keeps its PKS free-flow speeds, which have not updated since 2010, but its LAM point data continues to update.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:12-32

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02.
- Road: DPO-188, LAM station data is also provided in DATEX II format.
- Marine: DPO-196, BETA interfaces got their own Controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneet junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Alkuperäiset arvot 80–89 muunnetaan arvoksi 80 (Tankkeri).
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) suodatetaan pois aineistosta.
Sources: pages/ais-kuvaus.md:24; pages/ais-kuvaus-en.md:24

## mn-13
Answer: The page size is currently fixed at 500, shown in the response's `limit` field, and it may change in the future. Pagination is cursor-based: pass `?cursor=<nextCursor>` to get the next page.

For the whole dataset, use the snapshots, which are built once a minute:
- Add `/all` to the URL, e.g. `/api/charging-network/v1/locations/statuses/all`.
- Or use `limit=ALL`, which returns an HTTP 302 redirect to the snapshot. Calling the snapshot URL directly is recommended.

The same applies to the DATEX II endpoints.
Sources: pages/afir.md:47-90; pages/afir.md:92-110

## mn-14
Answer: 1.1.2027 alkaen /api/port-call/v1/-rajapintoihin ei tule enää uutta dataa, mutta historiatieto on edelleen saatavilla. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:14-22

## mn-15
Answer:
- **13.4.2027:** muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat.
- **13.4.2027:** tiepuolen DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:14-27; _posts/2026-11-13-port-call-v1.md:21-22

## mn-16
Answer: 13.4.2027. Alun perin poistopäiväksi ilmoitettiin 20.10.2026, mutta poisto siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:20-27; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkittiin poistuvaksi 27.10.2026. Se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-18

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:41-50

## mn-19
Answer: Do not send any personal information, such as a person's name or email address. If you want several apps linked to you, use a nickname instead, e.g. `Digitraffic-User: Junamies/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:56-57; pages/ohjeita.md:49-52

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain, että otsikon kanssa kyselyitä voi tehdä ”huomattavasti enemmän” kuin taulukon rajat (esim. yleisrajoitus 60/min), ja että ylityksestä palautuu koodi 429.
Sources: pages/ohjeita.md:136-156; pages/ohjeita-en.md:46-52; _posts/2024-12-03-api-throttles-turned-on.md:15-20

## mn-24
Answer: There are four channels:
- Deprecations are announced through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, which give the planned removal date (e.g. `Deprecation: true`, `Sunset: Tue,1 Nov 2022 00:00:00 GMT`).
- Deprecated APIs and their removal dates are also listed on the "Rajapintojen muutokset" (API changes) page.
- New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita.md:62-95

## mn-21
Answer: NOT DOCUMENTED. The documents say using Digitraffic data is free of charge and needs no agreement with Fintraffic, but users must follow the open-data terms of use (CC 4.0 BY attribution).
Sources: pages/palvelun-esittely.md:45-51; pages/kayttoehdot.md:53-59

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnusta. Niissä kerrotaan, että kelikamerakuvien haussa Authorization-otsikkoa ei tueta (pyyntö saa koodin 400) ja että MQTT:tä voi käyttää anonyymisti tai tunnuksella digitraffic / digitrafficPassword.
Sources: pages/ohjeita.md:386-390; pages/afir.md:192-197

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer token flow. They only say weathercam requests that use the Authorization header fail with code 400, and that clients identify themselves with the Digitraffic-User header.
Sources: pages/ohjeita-en.md:338-342; pages/ohjeita-en.md:46-52