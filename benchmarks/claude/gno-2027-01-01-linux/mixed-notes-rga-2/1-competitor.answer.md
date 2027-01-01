## mn-01
Answer: 5 requests per minute, counted per IP address. This limit applies only to requests without the Digitraffic-User header. With the header set, you can make more requests. Requests over the limit get error code 429.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-157

## mn-03
Answer: Error code 406. Compression is mandatory on all interfaces except weather camera images. To allow it, send the `Accept-Encoding: gzip` header; most libraries add it automatically.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kun uusi versio julkaistaan, vanha versio merkitään vanhentuneeksi ja se on saatavilla vielä kuusi kuukautta. Sen jälkeen se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-74 (vastaava kohta: pages/ohjeita-en.md:71-80)

## mn-05
Answer: On 31 August 2017. The old interfaces had provided road traffic data for almost 10 years. The new REST interfaces replaced them.
Sources: _posts/2017-08-31-old-api-eol.md:14-20

## mn-06
Answer: The system was shut down on 29 December 2017. These endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}`: the history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: its capital-region free-flow speeds had not been updated since 2010 and will not be, but the LAM point data in this endpoint keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The update ran from 10:24 to 11:02.
- Road: DPO-188, LAM station data is now also available in Datex II format.
- Marine: DPO-196, BETA interfaces got their own Controller.
Sources: _posts/2017-10-03-release.md:1-25

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneet junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:578-596

## mn-09
Answer: Sijaintisyöte gtfs-rt-locations päivitetään 10 sekunnin välein. Muutostiedot gtfs-rt-updates (muutokset, ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:26-31 (also pages/pysahdyssektorit.md:31)

## mn-11
Answer: Tankkeri-alustyypit 80–89 muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24 (myös pages/ais-kuvaus-en.md:22-24)

## mn-13
Answer: The page size is currently fixed at 500, as shown in the `limit` field, but it may change as the amount of data grows. Paging is cursor-based (`?cursor=<nextCursor>`). To get the whole dataset, use the snapshot generated every minute: set `limit=ALL` or append `/all` to the URL, e.g. `/api/charging-network/v1/locations/statuses/all`. The same works for the Datex II endpoints. `?limit=ALL` returns an HTTP 302 redirect to the snapshot endpoint, so calling the snapshot directly is recommended.
Sources: pages/afir-en.md:48-51, 86-110

## mn-14
Answer: Port Call v1 -rajapinnoista ei tule uutta dataa 1.1.2027 alkaen, mutta historiatieto on vielä saatavissa. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: muut säätietojen v1-rajapinnat, kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat. Ennusteiden v1-rajapinnat poistuivat jo 3.11.2026.
- 1.7.2027: Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:14-26; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Aiemmin ilmoitettu päivä oli 20.10.2026, mutta poisto siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:21-23; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026. Se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-17

## mn-18
Answer: Anturi 5122 KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1, yksikkö km/h. Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:50

## mn-19
Answer: Do not put any personal information (PII), such as a person's name or email address, in the header. If you want to be identified as the owner of several apps, use a nickname, e.g. `Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-38, 54-57

## mn-20
Answer: NOT DOCUMENTED. Ohjeiden mukaan otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", mutta tarkkaa rajaa ei kerrota; taulukko koskee vain kyselyitä ilman otsikkoa (esim. yleisrajoitus 60/min).
Sources: pages/ohjeita.md:37-41, 136-157; pages/ohjeita-en.md:137-156

## mn-24
Answer: Deprecation notices are given through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98

## mn-21
Answer: NOT DOCUMENTED. The documents say using the data is free and needs no contract, and the CC 4.0 BY license allows commercial use as long as you credit the source; no per-call price is mentioned.
Sources: pages/palvelun-esittely-en.md:49-52; pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. Aineistossa ei ole OAuth-ohjetta; käyttäjähallinta ja API-avaimet mainitaan vain piilotettuna kehityskohteena, ja ohjeiden mukaan Authorization-otsikko saa kelikamerapyynnöt epäonnistumaan koodilla 400.
Sources: _developments/yleinen-digitraffic-user-management.md:1-15; pages/ohjeita-en.md:338-342

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication: requests are identified with the Digitraffic-User header, API keys appear only as a hidden planned development, and an Authorization header makes weathercam requests fail with code 400.
Sources: pages/ohjeita-en.md:44-48, 338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14