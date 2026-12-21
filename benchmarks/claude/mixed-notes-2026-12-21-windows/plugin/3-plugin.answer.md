## mn-01
Answer: 5 requests per minute, limited per IP address. This limit applies only to requests without the Digitraffic-User header. With the header, you can make considerably more requests.
Sources: pages/ohjeita.md:136-155

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee vain kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: HTTP `406`. Compression is mandatory on every interface except weather camera images. To allow it, send the `Accept-Encoding: gzip` header; most libraries add it automatically.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Kun uusi versio julkaistaan, vanha rajapinta merkitään vanhentuneeksi (deprecated). Se on käytettävissä vielä kuusi kuukautta, minkä jälkeen se poistetaan palvelusta. Tänä aikana vanhan rajapinnan tietoturva- ja virhekorjauksia harkitaan tapauskohtaisesti. Uusi rajapinta julkaistaan aina ensin beta-versiona testikäyttöön.
Sources: pages/ohjeita-en.md:69-80

## mn-05
Answer: 31 August 2017. The old SOAP interfaces had provided road traffic data for almost 10 years and were replaced by REST interfaces.
Sources: _posts/2017-08-31-old-api-eol.md:12-22

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29 December 2017. The affected endpoints:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`: data stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`: data stopped updating.
- `/api/v1/data/fluency-history/{id}`: history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: the capital region free-flow speeds have not updated since 2010 and will not update. The endpoint's LAM point data keeps updating.

Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The update ran on 3.10.2017 from 10:24 to 11:02.
- Road: DPO-188, LAM station data also available in Datex II format.
- Marine: DPO-196, a separate controller for BETA interfaces.

Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5.00. Se sisältää kaikki tulevat junat ja menneet junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: Sijaintisyöte gtfs-rt-locations päivittyy 10 sekunnin välein. Muutostiedot gtfs-rt-updates (muutokset, ennusteet, toteumat, perumiset) päivittyvät minuutin välein.
Sources: pages/rautatieliikenne.md:601-604

## mn-10
Answer: Six subsectors per Sm5 unit.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Arvoon 80. Alkuperäiset arvot 80–89 (tankkeri) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size (`limit` field) is currently fixed at 500, and it may change as the amount of data grows. The documents I read describe only cursor pagination, for example on `GET /api/charging-network/v1/locations`. You follow `nextCursor` until it is `null` or missing. The excerpts I read do not show a way to get the whole dataset in one request.
Sources: pages/afir-en.md:46-90

## mn-14
Answer: Rajapinnoista `/api/port-call/v1/` ei tule enää uutta dataa 1.1.2027 alkaen. Rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on edelleen saatavilla. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer:
- 13.4.2027: tieliikenteen muut säätietojen v1-rajapinnat, kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat. DATEX II 2.2.3:n poistoa siirrettiin aiemmin ilmoitetusta päivästä 20.10.2026.
- 1.7.2027: Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.

Sources: _posts/2026-10-27-road-deprecated-apis.md:16-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin poistopäiväksi ilmoitettiin 20.10.2026, mutta poisto siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:23-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkittiin poistuvaksi 27.10.2026. Se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-18

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not send any personal data, such as your name or email address. If you want several applications linked to you, use a nickname, for example `Digitraffic-User: Junamies/FoobarApp 1.0`.
Sources: pages/ohjeita.md:47-52

## mn-20
Answer: NOT DOCUMENTED. Dokumenteissa todetaan vain, että taulukon rajat koskevat kyselyitä ilman otsikkoa ja että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän"; tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:136-155; _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer: Deprecation notices go out through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation: true` and `Sunset: <date>`. Deprecated APIs and their sunset dates are listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:84-98

## mn-21
Answer: NOT DOCUMENTED. The documents only say the data is licensed under Creative Commons Attribution 4.0; they give no per-call price.
Sources: pages/rautatieliikenne.md:2798-2805

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei mainita OAuthia; rajapintoja kutsutaan suositellun Digitraffic-User-otsikon kanssa, ja MQTT-viestejä voi kuunnella anonyymisti (tarvittaessa tunnuksella digitraffic / digitrafficPassword).
Sources: pages/ohjeita.md:24-60; pages/afir.md:194-197

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication, and they warn that sending an Authorization header makes weathercam requests fail with code 400.
Sources: pages/ohjeita-en.md:338-342; pages/ohjeita.md:24-60