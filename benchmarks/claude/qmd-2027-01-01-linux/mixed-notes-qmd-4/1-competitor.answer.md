## mn-01
Answer: 5 requests per minute, limited per IP address. This limit applies when the Digitraffic-User header is not sent. With the header you can make more requests.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa (rajaus IP-osoitteen mukaan). Raja koskee kelikamerakuvia ilman Digitraffic-User-otsikkoa, ja otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:143-155

## mn-03
Answer: Error code `406`. Compression is required on all interfaces except weather camera images. To allow it, send the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Vielä kuusi kuukautta, minkä jälkeen se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:67-75

## mn-05
Answer: On 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years. The new REST APIs replaced them.
Sources: _posts/2017-08-31-old-api-eol.md:14-20

## mn-06
Answer: The system was shut down on 29 December 2017. After that:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}` history ends on 29 December.
- `/api/v1/data/free-flow-speeds` contains capital region free-flow speeds that have not updated since 2010 and will not update. Its TMS (LAM) point data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The production applications were updated on 3 October 2017 between 10:24 and 11:02.
- Road: DPO-188, TMS (LAM) station data also in Datex II format.
- Marine: DPO-196, a separate Controller for the BETA APIs.
Sources: _posts/2017-10-03-release.md:1-26

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:580-595

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:597-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Alkuperäiset arvot 80–89 (tankkeri) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size (`limit`) is currently fixed at 500, but this may change as the amount of data grows. To get the whole dataset, use the snapshot file, which is generated every minute. Either add `/all` to the URL (e.g. `/api/charging-network/v1/locations/statuses/all`) or set `limit=ALL`. A `limit=ALL` request returns an HTTP 302 redirect to the snapshot endpoint, so calling the snapshot endpoint directly is recommended. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:75-110

## mn-14
Answer: /api/port-call/v1/ -rajapinnoista ei tule enää uutta dataa 1.1.2027, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavilla. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer:
- 13.4.2027: muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat.
- 13.4.2027: DATEX II 2.2.3 -rajapinnat.
- Port Call v1 (/api/port-call/v1/): uutta dataa ei tule 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-24; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin poistopäiväksi ilmoitettiin 20.10.2026, mutta poisto siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Korvaavat rajapinnat ovat DATEX II 3.5- ja 3.7-muodossa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:22-24, 75-79; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026. Se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-18

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:44-50

## mn-19
Answer: Do not put any personally identifiable information in the header, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain, että taulukon rajat koskevat kyselyitä ilman otsikkoa ja että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", mutta tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:37-41, 143-155; pages/ohjeita-en.md:144-156

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price: they say using the data is free and needs no contract with Fintraffic, and that it is licensed under CC 4.0 BY, which allows commercial use as long as the source is credited.
Sources: pages/palvelun-esittely-en.md:49-52; pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei ole OAuth-tunnusmenettelyä: data on avointa, tunnistautumiseen suositellaan Digitraffic-User-otsikkoa, Authorization-otsikkoa ei tueta kelikamerakuvien haussa, ja käyttäjähallinta ja API-avaimet ovat vain piilotettu kehityskohde.
Sources: pages/ohjeita.md:37-52, 386-390; _developments/yleinen-digitraffic-user-management.md:1-15

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication: APIs are open and identified with the Digitraffic-User header, an Authorization header makes weathercam requests fail with code 400, and user management with API keys is only a hidden development item.
Sources: pages/ohjeita-en.md:44-52, 338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14; pages/palvelun-esittely-en.md:49-52