All 24 questions are answered below. Five aren't covered by the documents: mn-20 (the limit when the header is used), mn-21 (pricing), mn-22 and mn-23 (OAuth/bearer tokens), and mn-24 only partly, since the corpus gives the methods but no channel for the "update" mn-13 doesn't need. For mn-16 there are two dates, because a later notice moved the removal date.

## mn-01
Answer: Without the Digitraffic-User header, MQTT allows at most 5 requests per minute, counted per IP address. Going over the limit returns error 429. You can make more requests when the header is set.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: Ilman Digitraffic-User-otsikkoa kelikamerakuviin saa tehdä enintään 60 kyselyä minuutissa IP-osoitetta kohden. Rajan ylittyessä palvelu palauttaa virhekoodin 429. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: You get HTTP error code `406`. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi ja poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:67-75; pages/ohjeita-en.md:71-80

## mn-05
Answer: On 31 August 2017. The old SOAP interfaces had provided road traffic data for almost 10 years and were replaced by REST interfaces.
Sources: _posts/2017-08-31-old-api-eol.md:1-9

## mn-06
Answer: When the system was shut down on 29 December 2017:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}` history ends on 29 December.
- `/api/v1/data/free-flow-speeds` keeps the capital region free-flow speeds, which have not been updated since 2010 and will not be. Its LAM point data continues to update.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:13-28

## mn-07
Answer: Production applications were updated on 3 October 2017 between 10:24 and 11:02.
- Road: DPO-188, LAM station data also in DATEX II format.
- Marine: DPO-196, a separate Controller for BETA interfaces.
Sources: _posts/2017-10-03-release.md:1-23

## mn-08
Answer: Paketti generoidaan päivittäin noin klo 5:00. Englanninkielisen sivun mukaan se on valmis viimeistään klo 7:00. Paketti sisältää kaikki tulevaisuuden junat ja menneet junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:595-596; pages/rautatieliikenne-en.md:160-163

## mn-09
Answer: Sijaintisyöte `gtfs-rt-locations` päivittyy 10 sekunnin välein. Muutostiedot `gtfs-rt-updates` (ennusteet, toteumat ja perumiset) päivittyvät minuutin välein. Englanninkielinen sivu sanoo yleisesti, että reaaliaikasyöte päivittyy 10 sekunnin välein.
Sources: pages/rautatieliikenne.md:598-604; pages/rautatieliikenne-en.md:176-177

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31; pages/pysahdyssektorit.md:31

## mn-11
Answer: Alkuperäiset arvot 80–89 (Tankkeri) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, shown in the `limit` field. It may change as the data grows. Pagination uses `nextCursor`; when it is `null` or missing there are no more pages.

To get the whole dataset at once, use the snapshot file, which is generated every minute:
- Append `/all` to the URL, e.g. `/api/charging-network/v1/locations/statuses/all`, or
- Set `limit=ALL`. This returns an HTTP 302 redirect to the snapshot endpoint, so using `/all` directly is recommended.

The same applies to the DATEX II endpoints.
Sources: pages/afir-en.md:60-110

## mn-14
Answer: 1.1.2027 alkaen `/api/port-call/v1/` -rajapintoihin ei tule enää uutta dataa. Rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:14-21

## mn-15
Answer: Vuonna 2027 poistuvat:
- **13.4.2027:** säätietojen muut v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-24; _posts/2026-11-13-port-call-v1.md:14-21

## mn-16
Answer: 13.4.2027. Alun perin poistumispäiväksi ilmoitettiin 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:23-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14; _posts/2026-08-18-road-datex2-3-7.md:32

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-17

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Don't put any personally identifiable information in it, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Ohjeiden mukaan otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän" kuin taulukon rajat (esim. yleisrajoitus 60/min), mutta tarkkaa lukua ei kerrota.
Sources: pages/ohjeita.md:145-155; _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset` (e.g. `Deprecation: true`, `Sunset: Tue,1 Nov 2022 00:00:00 GMT`). Deprecated APIs and their sunset dates are listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98

## mn-21
Answer: NOT DOCUMENTED. The terms of service only say the data is licensed under Creative Commons 4.0 BY, which allows commercial use with attribution; no per-call price is mentioned.
Sources: pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. Dokumentaatio ei kuvaa OAuth-tunnusta. Se kertoo vain, että sovellus tunnistetaan Digitraffic-User-otsikolla ja että Authorization-otsikkoa ei tueta kelikamerakuvien haussa (vastaus 400).
Sources: pages/ohjeita.md:37-52, 386-390

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication. They only describe the Digitraffic-User identification header and warn that an Authorization header makes weathercam requests fail with code 400.
Sources: pages/ohjeita-en.md:44-57, 338-342