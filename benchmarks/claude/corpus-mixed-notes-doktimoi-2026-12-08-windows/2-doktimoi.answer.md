## mn-01
Answer: 5 requests per minute, limited per IP address. That limit applies to requests without the Digitraffic-User header. With the header you can make more requests. Above the limit the service returns error `429`.
Sources: pages/ohjeita-en.md:137-156; pages/ohjeita.md:136-155

## mn-02
Answer: Ilman Digitraffic-User-otsikkoa kelikamerakuviin saa tehdä enintään 60 kyselyä minuutissa, ja raja lasketaan IP-osoitteen mukaan. Otsikon kanssa kyselyitä saa tehdä huomattavasti enemmän. Jos raja ylittyy, palvelu palauttaa virhekoodin `429`.
Sources: pages/ohjeita.md:136-155; pages/ohjeita-en.md:137-156

## mn-03
Answer: Error code `406`. Compression is mandatory on all interfaces except weather camera images. To allow it, send the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:117-125; pages/ohjeita.md:116-124

## mn-04
Answer: Kun uusi versio julkaistaan, vanha versio merkitään vanhentuneeksi (deprecated). Se on käytettävissä vielä kuusi kuukautta, minkä jälkeen se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virhekorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita-en.md:67-98

## mn-05
Answer: On 31 August 2017 (31.8.2017). The old SOAP interfaces had provided road traffic data for almost 10 years. The documentation for the new REST interfaces is at the tie.digitraffic.fi swagger-ui address.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29 December 2017. These endpoints were affected:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}`: its history ends on 29.12.2017.
- `/api/v1/data/free-flow-speeds` keeps the PKS free-flow speeds, but they have not been updated since 2010 and will not be. The TMS (LAM) point data in this endpoint continues to update.

An extra production installation was made on 28.12.2017 between 12:00 and 13:00.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02. There were two changes:
- Road: DPO-188, TMS (LAM) station data also in DATEX II format.
- Marine: DPO-196, a separate controller for the BETA APIs.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: GTFS-paketti generoidaan uudelleen päivittäin noin klo 5:00; englanninkielinen sivu lisää, että paketin pitäisi olla valmis viimeistään klo 7:00. Paketti sisältää kaikki tulevat junat ja menneet junat viimeisten seitsemän päivän ajalta.
Sources: pages/rautatieliikenne.md:578-611; pages/rautatieliikenne-en.md:160-172

## mn-09
Answer: Sijaintisyöte `gtfs-rt-locations` päivittyy 10 sekunnin välein. Muutostiedot `gtfs-rt-updates` päivittyvät minuutin välein; ne sisältävät muutostiedot, ennusteet, toteumatiedot ja perumiset.
Sources: pages/rautatieliikenne.md:578-611

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:26-31; pages/pysahdyssektorit.md:26-31

## mn-11
Answer: Tankkerin alkuperäiset arvot 80–89 muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:22-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois AIS-aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, but it may change as the amount of data grows. Pagination is cursor-based and uses `nextCursor` and `?cursor=`. To get the whole dataset at once, use the snapshot, which is generated every minute:
- Add `/all` to the URL, e.g. `/api/charging-network/v1/locations/statuses/all`. This is the recommended way.
- Or set `?limit=ALL`. This returns an HTTP 302 redirect to the `/all` snapshot endpoint.

The same works for the DATEX II endpoints.
Sources: pages/afir-en.md:46-110

## mn-14
Answer: Port Call v1 -rajapintoihin (`/api/port-call/v1/`) ei tule uutta dataa 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on edelleen saatavilla. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen. Vuonna 2026 v2:ssa on vain pilottiorganisaatioiden dataa.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- **13.4.2027:** muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat ja DATEX II 2.2.3 -rajapinnat. DATEX II 2.2.3:n poistoa siirrettiin aiemmin ilmoitetusta päivästä 20.10.2026.
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:1-30; _posts/2026-11-13-port-call-v1.md:1-22

## mn-16
Answer: DATEX II 2.2.3 -rajapinnat poistuvat 13.4.2027, samana päivänä kuin liikennetiedotteiden v1-rajapinnat. Alun perin poistopäiväksi ilmoitettiin 20.10.2026.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä rajapinta enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi 5122 (KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1), yksikkönä km/h. Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-58

## mn-19
Answer: Do not send any personal data, such as your name or email address, in the header. If you want several applications linked to you, use a nickname, e.g. `Digitraffic-User: Junamies/FoobarApp 1.0`.
Sources: pages/ohjeita.md:37-60

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän kuin ilman sitä; taulukon rajat (esim. yleisraja 60/min) koskevat kyselyitä ilman otsikkoa.
Sources: pages/ohjeita.md:37-60; pages/ohjeita.md:136-155; pages/ohjeita-en.md:137-156; _posts/2024-12-03-api-throttles-turned-on.md:1-20

## mn-24
Answer: Users are told in three ways:
- Deprecation notices are published through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.

New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:67-98

## mn-21
Answer: NOT DOCUMENTED. The documents describe the data as open data (e.g. the Road Network datasets can be downloaded free of charge) and give no per-call price for any kind of use.
Sources: pages/tie-ja-katuverkko.md:29-31; pages/afir-en.md:1-35

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei ole OAuth-tunnusten hakuohjetta. Ne kertovat tähän liittyen seuraavaa:
- Käyttäjä tunnistetaan Digitraffic-User-otsikolla.
- MQTT-viestejä voi kuunnella anonyymisti.
- Authorization-otsikko kaataa kelikamerapyynnöt koodilla 400.
- Käyttäjähallinta ja API-avaimet on mainittu vain piilotettuna kehityskohteena.
Sources: pages/ohjeita.md:37-60; pages/ohjeita-en.md:338-342; pages/afir-en.md:190-236; _developments/yleinen-digitraffic-user-management-en.md:1-14

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication. Clients identify themselves with the Digitraffic-User header, MQTT can be used anonymously, an Authorization header makes weathercam requests fail with code 400, and user management with API keys is listed only as a hidden development item.
Sources: pages/ohjeita-en.md:44-52; pages/ohjeita-en.md:338-342; pages/afir-en.md:190-236; _developments/yleinen-digitraffic-user-management-en.md:1-14