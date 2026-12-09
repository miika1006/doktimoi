## mn-01
Answer: 5 requests per minute per IP address. The limits in this table apply to requests without the Digitraffic-User header. With the header set, you can make more requests.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Rajoitus koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:137-154

## mn-03
Answer: Error code `406`. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kuusi kuukautta, minkä jälkeen vanha versio poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75

## mn-05
Answer: On 31.8.2017 (31 August 2017).
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The shutdown was on 29.12.2017. These endpoints stopped updating:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`
- `/api/v1/data/fluency-history/{id}`, whose history ends on 29.12.

`/api/v1/data/free-flow-speeds` contains the capital region (PKS) free-flow speeds. These have not updated since 2010 and will not update in future, but the endpoint's TMS (LAM) point data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The update ran on 3.10.2017 from 10:24 to 11:02.
- Road: DPO-188, TMS (LAM) station data is also available in DATEX II format.
- Marine: DPO-196, BETA APIs got their own Controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä. Englanninkielisen sivun mukaan paketit ovat valmiina viimeistään klo 7:00.
Sources: pages/rautatieliikenne.md:578-611; pages/rautatieliikenne-en.md:160-177

## mn-09
Answer: gtfs-rt-locations (sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:578-611

## mn-10
Answer: Six subsectors per Sm5 unit.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Alkuperäiset arvot 80–89 (tankkeri) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, but it may change as the amount of data grows. To get the whole dataset at once, use the snapshot, which is generated every minute: set `limit=ALL` or append `/all` to the URL, for example `/api/charging-network/v1/locations/statuses/all`. The same works for the DATEX II endpoints. A `?limit=ALL` request returns an HTTP 302 redirect to the `/all` snapshot endpoint, so using the snapshot endpoint directly is recommended.
Sources: pages/afir-en.md:60-110

## mn-14
Answer: 1.1.2027 alkaen /api/port-call/v1/-rajapinnoista ei tule enää uutta dataa. Rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on edelleen saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer:
- 13.4.2027: muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa 1.1.2027 jälkeen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:1-27; _posts/2026-11-13-port-call-v1.md:1-22

## mn-16
Answer: 13.4.2027. Poistoksi ilmoitettiin alun perin 20.10.2026, mutta se siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h).
Sources: pages/lam.md:48-58

## mn-19
Answer: Do not put any personal information in it, such as a person's name or email address. The header should identify the user organisation and/or the application.
Sources: pages/ohjeita-en.md:54-57; pages/ohjeita.md:37-45

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän kuin ilman sitä (esim. yleisrajoitus 60/min/IP ilman otsikkoa); tarkkaa lukua otsikon kanssa ei anneta.
Sources: pages/ohjeita.md:137-154; pages/ohjeita-en.md:137-156; _posts/2024-12-03-api-throttles-turned-on-en.md:1-21

## mn-24
Answer: Deprecation notices go out through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:67-98

## mn-21
Answer: NOT DOCUMENTED. The documents give no price per call; they only say the data is licensed under Creative Commons Attribution 4.0 (CC 4.0 BY) with attribution, for example "Source: Fintraffic / digitraffic.fi, license CC 4.0 BY".
Sources: pages/kayttoehdot-en.md:44-52; pages/rautatieliikenne.md:2796-2805

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei ole OAuth-tunnusten hakuohjetta. Ne mainitsevat vain, että Authorization-otsikko aiheuttaa kelikamerapyyntöjen epäonnistumisen koodilla 400, että käyttäjähallinta ja API-avaimet ovat kehityslistalla (tila "hidden") ja että MQTT:tä voi kuunnella anonyymisti.
Sources: pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14; pages/afir-en.md:190-196

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; they only say that using an Authorization header makes weather camera requests fail with code 400, and that user management with API keys is listed as a development item (status "hidden").
Sources: pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14