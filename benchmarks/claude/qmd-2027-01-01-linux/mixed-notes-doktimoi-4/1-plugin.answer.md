## mn-01
Answer: Without the Digitraffic-User header, MQTT allows 5 requests per minute, counted per IP address. You can make more requests if you set the header.
Sources: pages/ohjeita-en.md:137-160; pages/ohjeita.md:136-155

## mn-02
Answer: Ilman Digitraffic-User-otsikkoa kelikamerakuviin saa tehdä 60 kyselyä minuutissa IP-osoitetta kohden. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155; pages/ohjeita-en.md:146-157

## mn-03
Answer: You get error code 406. Compression is mandatory on all interfaces except weather camera images. To allow it, include the `Accept-Encoding: gzip` header; most libraries add it automatically.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Kun uusi versio julkaistaan, vanha versio merkitään vanhentuneeksi ja se on saatavilla vielä kuusi kuukautta, minkä jälkeen se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-77; pages/ohjeita-en.md:71-80

## mn-05
Answer: They reached end of life on 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years, and as open data since 2014.
Sources: _posts/2017-08-31-old-api-eol.md:1-16

## mn-06
Answer: The system stopped operating on 29.12.2017. These endpoints stopped updating:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`
- `/api/v1/data/fluency-history/{id}`, whose history ends on 29.12.

Also, the capital region free-flow speeds in `/api/v1/data/free-flow-speeds` have not updated since 2010 and will not update, but the LAM point data in that endpoint keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The update ran 3.10.2017 from 10:24 to 11:02 and had two changes:
- Road: DPO-188, LAM station data also in Datex II format.
- Marine: DPO-196, a separate Controller for the BETA interfaces.

Separately, the rail page lists "train data in GTFS format" as a feature dated 03.10.2017.
Sources: _posts/2017-10-03-release.md:1-31; pages/rautatieliikenne.md:213-231

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:578-597

## mn-09
Answer: Sijaintisyöte gtfs-rt-locations päivitetään 10 sekunnin välein. Muutostiedot gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein. Englanninkielinen sivu sanoo yleisesti, että reaaliaikafeed päivittyy 10 sekunnin välein.
Sources: pages/rautatieliikenne.md:598-604; pages/rautatieliikenne-en.md:172-178

## mn-10
Answer: One Sm5 unit takes up six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkerien alkuperäiset tyyppiarvot 80–89 muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: Pagination is cursor-based, and the page size (the `limit` field) is currently fixed at 500. This may change as the amount of data grows. To get the whole dataset, fetch the snapshot file, which is generated every minute, in one of two ways:
- Append `/all` to the URL, e.g. `/api/charging-network/v1/locations/statuses/all`. This is the recommended way.
- Set `limit=ALL`. This returns an HTTP 302 redirect to the snapshot endpoint.

The same works for the Datex II endpoints.
Sources: pages/afir-en.md:46-110

## mn-14
Answer: Port Call v1 -rajapinnoista ei tule enää uutta dataa 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: muut säätietojen v1-rajapinnat, kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: /api/port-call/v1/-rajapinnat. Niihin ei tule uutta dataa 1.1.2027 alkaen.

Ennusteiden v1-rajapinnat poistuvat jo 3.11.2026.
Sources: _posts/2026-10-27-road-deprecated-apis.md:14-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: Uusin tieto on 13.4.2027. Alun perin poistumispäiväksi ilmoitettiin 20.10.2026, mutta poisto siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. DATEX II 3.5 -rajapinnat pysyvät käytössä.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17; _posts/2026-08-18-road-datex2-3-7.md:27-33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not put any personal information (PII), such as a person's name or email address, in the header. If you want to be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-38; pages/ohjeita-en.md:54-57

## mn-20
Answer: NOT DOCUMENTED. Dokumenteissa annetaan rajat vain kyselyille ilman otsikkoa (esim. yleisrajoitus 60/min IP-osoitetta kohden) ja todetaan, että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", mutta tarkkaa lukua ei kerrota.
Sources: pages/ohjeita.md:39-45; pages/ohjeita.md:136-155; _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer: Users are told in three ways:
- Deprecation notices go out through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset` (e.g. `Deprecation: true`, `Sunset: Tue,1 Nov 2022 00:00:00 GMT`).
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.

New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98; pages/tukikanavat-en.md:18-21

## mn-21
Answer: NOT DOCUMENTED. The terms of service say the open data is licensed under Creative Commons 4.0 BY and may be used even commercially as long as the source is credited; no per-call price is mentioned.
Sources: pages/kayttoehdot-en.md:1-14; pages/ilmoita-oma-sovellus-en.md:18-30

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnusten hakemista. Niissä sanotaan vain, että Digitraffic ei tue Authorization-otsikkoa kelikamerakuvien haussa (pyyntöihin vastataan koodilla 400), ja sovellus tunnistetaan Digitraffic-User-otsikolla.
Sources: pages/ohjeita.md:386-390; pages/ohjeita.md:39-52

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; they only warn that using the Authorization header makes weathercam requests fail with code 400, and they identify applications through the Digitraffic-User header.
Sources: pages/ohjeita-en.md:338-342; pages/ohjeita-en.md:22-52