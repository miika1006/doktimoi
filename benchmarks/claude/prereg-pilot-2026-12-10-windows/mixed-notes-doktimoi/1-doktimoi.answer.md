I've finished the searches and am writing up all 24 answers now.

## mn-01
Answer: 5 requests per minute, limited per IP address. This limit applies to requests sent without the Digitraffic-User header; with the header you can make more requests. If you go over the limit, the service returns error 429.
Sources: pages/ohjeita-en.md:137-156; pages/ohjeita.md:136-155

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyjä, joissa ei ole Digitraffic-User-otsikkoa. Otsikon kanssa kyselyjä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155; pages/ohjeita-en.md:137-156

## mn-03
Answer: HTTP 406. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-135

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi ja poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-95; pages/ohjeita-en.md:67-98

## mn-05
Answer: 31 August 2017 (31.8.2017). The REST interfaces replaced them.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29.12.2017. These endpoints stopped updating:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`
- `/api/v1/data/fluency-history/{id}`: its history ends on 29.12.

`/api/v1/data/free-flow-speeds` still contains the PKS free-flow speeds, but those have not been updated since 2010 and will not be updated. The endpoint's TMS (LAM) point data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production applications were updated on 3.10.2017 from 10:24 to 11:02:
- Road: DPO-188, TMS (LAM) station data also in DATEX II format.
- Marine: DPO-196, a separate controller for the BETA APIs.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä. Englanninkielisen sivun mukaan paketit ovat valmiita viimeistään klo 7:00.
Sources: pages/rautatieliikenne.md:578-611; pages/rautatieliikenne-en.md:160-180

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:578-611

## mn-10
Answer: Six subsectors per Sm5 unit.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Arvoon 80 (Tankkeri). Alkuperäiset arvot 80–89 muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, but it may change as the amount of data grows. Pages are followed with `nextCursor`; when it is null or missing, there are no more pages. To get the whole dataset at once, append `/all` to the URL or set `limit=ALL`; this also works for the DATEX II endpoints. The `/all` snapshot is generated every minute. `?limit=ALL` returns an HTTP 302 redirect to the `/all` snapshot endpoint, so calling the snapshot endpoint directly is recommended.
Sources: pages/afir-en.md:60-110

## mn-14
Answer: 1.1.2027 alkaen /api/port-call/v1/ -rajapintoihin ei tule enää uutta dataa. Rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on edelleen saatavissa, ja korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer:
- **13.4.2027:** muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuvat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat ja DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:1-27; _posts/2026-11-13-port-call-v1.md:1-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettu poistumispäivä oli 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa. Jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-58

## mn-19
Answer: Do not put any personal information (PII), such as a person's name or email address, in the header. To be identified as the owner of several apps, use a nickname, for example `Digitraffic-User: Trainguy/FoobarApp 1.0`. If you want to be contacted, sign up your application on the Digitraffic website instead.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain, että taulukon rajat (esim. yleisraja 60/min, MQTT 5/min) koskevat kyselyjä ilman otsikkoa ja että otsikon kanssa kyselyjä voi tehdä "huomattavasti enemmän"; tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:20-60; pages/ohjeita.md:136-155; _posts/2024-12-03-api-throttles-turned-on.md:1-20

## mn-24
Answer: Deprecation notices are given through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:67-98

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they say the open data is licensed under CC BY 4.0, which allows use "even commercially" as long as the source is credited.
Sources: pages/kayttoehdot-en.md:1-30; pages/kayttoehdot.md:16

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnuksia; MQTT-viestejä voi kuunnella anonyymisti (tarvittaessa tunnus digitraffic / salasana digitrafficPassword), kelikamerapyynnöt epäonnistuvat koodilla 400, jos niissä on Authorization-otsikko, ja käyttäjänhallinta ja API-avaimet on mainittu vain kehityskohteena.
Sources: pages/afir.md:192-198; pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; access is identified with the Digitraffic-User header, using the Authorization header makes weathercam requests fail with 400, and user management with API keys appears only as a planned development item.
Sources: pages/ohjeita-en.md:44-52; pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14