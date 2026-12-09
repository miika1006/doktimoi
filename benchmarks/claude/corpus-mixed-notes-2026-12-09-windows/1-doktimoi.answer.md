## mn-01
Answer: 5 requests per minute, limited by IP address. This limit applies only to requests without the Digitraffic-User header. With the header you can make more requests.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyjä, joissa ei ole Digitraffic-User-otsikkoa. Otsikon kanssa kyselyjä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: HTTP `406`. Compression is mandatory on all interfaces except weather camera images. To allow it, send `Accept-Encoding: gzip`.
Sources: pages/ohjeita-en.md:117-135

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha rajapinta merkitään vanhentuneeksi, ja kuuden kuukauden jälkeen se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:66-76

## mn-05
Answer: 31 August 2017 (31.8.2017). They were replaced by the new REST interfaces.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The system was shut down on 29.12.2017. These endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}`: the history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: its capital-region free-flow speeds have not updated since 2010 and will not update. The endpoint's LAM point data keeps updating.

An extra production deployment was made on 28.12.2017 between 12:00 and 13:00.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production applications were updated between 10:24 and 11:02.
- Road: DPO-188, LAM station data is also provided in Datex II format.
- Marine: DPO-196, BETA interfaces got their own Controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan päivittäin noin klo 5:00. Se sisältää kaikki tulevat junat ja menneet junat viimeiseltä seitsemältä päivältä. Englanninkielisen sivun mukaan paketit ovat valmiina viimeistään klo 7:00.
Sources: pages/rautatieliikenne.md:578-611; pages/rautatieliikenne-en.md:160-180

## mn-09
Answer: `gtfs-rt-locations` (junien sijainnit) päivitetään 10 sekunnin välein. `gtfs-rt-updates` (muutostiedot, ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:578-611

## mn-10
Answer: Six subsectors per Sm5 unit.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Arvoon 80. Alkuperäiset arvot 80–89 (tankkeri) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, as shown by the `limit` field. It may change as the amount of data grows. Paging is cursor-based: send `?cursor=<nextCursor>` until `nextCursor` is null or missing.

To get the whole dataset at once, use the snapshot, which is generated every minute. Either append `/all` to the URL or set `limit=ALL`. `?limit=ALL` returns an HTTP 302 redirect to the snapshot endpoint, for example `/api/charging-network/v1/locations/statuses/all`, so using `/all` directly is recommended. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:46-110

## mn-14
Answer: 1.1.2027 alkaen `/api/port-call/v1/`-rajapintoihin ei tule enää uutta dataa, mutta historiatieto on vielä saatavissa. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer:
- 13.4.2027: säätietojen v1-rajapinnat (paitsi ennusteiden v1-rajapinnat, jotka poistuivat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 jälkeen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:1-27; _posts/2026-11-13-port-call-v1.md:1-22

## mn-16
Answer: 13.4.2027. Aiemmin ilmoitettu poistopäivä oli 20.10.2026, mutta poisto siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-58

## mn-19
Answer: Do not put any personal information (PII), such as a person's name or email address, in the header. To be identified as the owner of several apps, use a nickname, for example `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-42; pages/ohjeita-en.md:54-57

## mn-20
Answer: NOT DOCUMENTED. Dokumenteissa kerrotaan vain, että otsikon kanssa kyselyjä voi tehdä huomattavasti enemmän; lukuarvoa ei anneta (taulukon rajat koskevat kyselyjä ilman otsikkoa).
Sources: pages/ohjeita.md:37-42; pages/ohjeita.md:136-155

## mn-24
Answer: New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups. Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are listed on the Support → API changes page.
Sources: pages/ohjeita-en.md:67-98

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they say the data is licensed under Creative Commons Attribution 4.0 with attribution "Fintraffic / digitraffic.fi", and the road network datasets are open data that can be downloaded free of charge.
Sources: pages/kayttoehdot.md:49-59; pages/rautatieliikenne.md:2796-2805; pages/tie-ja-katuverkko.md:29-31

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei mainita OAuth-tunnuksia; käyttäjä tunnistetaan Digitraffic-User-otsikolla, MQTT:tä voi kuunnella anonyymisti (tai tunnuksella digitraffic / digitrafficPassword), Authorization-otsikko saa kelikamerapyynnöt epäonnistumaan koodilla 400, ja käyttäjähallinta ja API-avaimet ovat vain kehityskohteena tilassa "hidden".
Sources: pages/ohjeita.md:37-60; pages/afir.md:192-196; pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; apps identify themselves with the Digitraffic-User header, and sending an Authorization header makes weathercam requests fail with code 400, while user management and API keys appear only as a development item with status "hidden".
Sources: pages/ohjeita-en.md:44-52; pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14