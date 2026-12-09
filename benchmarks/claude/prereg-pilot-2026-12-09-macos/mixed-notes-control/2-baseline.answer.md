## mn-01
Answer: 5 requests per minute, counted per IP address. This limit applies only to requests sent without the Digitraffic-User header. With the header you can make more requests.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: HTTP 406. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kuusi kuukautta, minkä jälkeen vanha versio poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75

## mn-05
Answer: 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:14-16

## mn-06
Answer: The system shut down on 29.12.2017. Affected endpoints:
- These stopped updating: `/api/v1/data/fluency-current`, `/api/v1/data/fluency-current/{id}`, `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`.
- The history in `/api/v1/data/fluency-history/{id}` ends on 29.12.
- `/api/v1/data/free-flow-speeds` contains the capital region (PKS) free-flow speeds, which have not been updated since 2010 and will not be updated. Its LAM point data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-29

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02.
- Road: DPO-188, LAM station data is also available in DATEX II format.
- Marine: DPO-196, BETA interfaces got their own Controller.
Sources: _posts/2017-10-03-release.md:1-24

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: Sijaintisyöte (gtfs-rt-locations) päivitetään 10 sekunnin välein. Muutostiedot (gtfs-rt-updates: muutokset, ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: Six subsectors per Sm5 unit.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Alkuperäiset arvot 80–89 (tankkeri) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-41

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:20-24

## mn-13
Answer: The page size is currently fixed at 500, but it may change as the amount of data grows. Paging uses a cursor: you pass `?cursor=<nextCursor>`. To get the whole dataset at once:
- Use the snapshot file, which is generated every minute, by appending `/all` to the URL (e.g. `/api/charging-network/v1/locations/statuses/all`).
- Or set `limit=ALL`. This returns an HTTP 302 redirect to the snapshot endpoint, so calling the snapshot endpoint directly is recommended.
- The same applies to the DATEX II endpoints.
Sources: pages/afir-en.md:46-104

## mn-14
Answer: 1.1.2027 alkaen `/api/port-call/v1/` -rajapinnoista ei tule enää uutta dataa, mutta historiatieto on vielä saatavissa. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: säätietojen muut v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat ja DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (`/api/port-call/v1/`), joihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27; _posts/2026-11-13-port-call-v1.md:15-22

## mn-16
Answer: 13.4.2027, samana päivänä kuin liikennetiedotteiden v1-rajapinnat. Alun perin poistumispäiväksi ilmoitettiin 20.10.2026, mutta poistoa siirrettiin. Korvaavat rajapinnat ovat DATEX II 3.5- ja 3.7-muodossa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:22-24,75-79; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15-17

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026. Se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä. Syynä ovat Väyläviraston järjestelmämuutokset.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (anturi 5122), yksikkö km/h. Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:50

## mn-19
Answer: Do not put any personal information (PII), such as a person's name or email address, in the header. If you want to be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-38,54-57

## mn-20
Answer: NOT DOCUMENTED. Ohjeiden mukaan taulukon rajat koskevat vain kyselyitä ilman Digitraffic-User-otsikkoa, ja otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", mutta tarkkaa lukua ei kerrota.
Sources: pages/ohjeita.md:37-41,143-155; _posts/2024-12-03-api-throttles-turned-on.md

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98

## mn-21
Answer: NOT DOCUMENTED. The documents say there is no per-call price: using the data is free and needs no agreement with Fintraffic. It is licensed under CC BY 4.0, which allows commercial use as long as the source is credited.
Sources: pages/palvelun-esittely.md:45-50; pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. Aineistossa ei ole OAuth-ohjetta. Siinä mainitaan vain käyttäjähallinta ja API-avaimet piilotettuna kehityskohteena, ja kelikamerakuvien haussa Authorization-otsikkoa ei tueta (sen käyttö aiheuttaa koodin 400). Tunnistautumiseen ohjataan käyttämään Digitraffic-User-otsikkoa.
Sources: _developments/yleinen-digitraffic-user-management.md:1-15; pages/ohjeita.md:37-41,386-390

## mn-23
Answer: NOT DOCUMENTED. The documents do not describe any bearer-token authentication. They list user management and API keys only as a hidden development item, and say the Authorization header must not be used for weathercam requests (it causes 400 errors). Clients identify themselves with the Digitraffic-User header instead.
Sources: _developments/yleinen-digitraffic-user-management-en.md:1-14; pages/ohjeita-en.md:44-48,338-342