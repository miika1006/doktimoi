## mn-01
Answer: 5 requests per minute per IP address. The limits in the table apply to requests sent without the Digitraffic-User header. If you exceed a limit, the service returns error code 429.
Sources: pages/ohjeita-en.md:134-155; pages/ohjeita.md:136-157

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Taulukon rajat koskevat kyselyitä, joissa Digitraffic-User-otsikkoa ei ole mukana. Kun raja ylittyy, palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-157

## mn-03
Answer: You get error code `406`. Compression is mandatory on all interfaces except weather camera images. To allow it, send the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Vanha versio on saatavilla vielä kuusi kuukautta uuden version julkaisun jälkeen. Sen jälkeen se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:64-77; pages/ohjeita-en.md:71-80

## mn-05
Answer: On 31 August 2017 (31.8.2017). The old SOAP interfaces had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:12-22

## mn-06
Answer: The capital region (PKS) travel time system stopped on 29 December 2017. After that, these endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}` history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: the PKS free-flow speeds had not been updated since 2010 and will not be updated. The TMS (LAM) station data in this endpoint keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production applications were updated on 3 October 2017 between 10:24 and 11:02.
- Road: DPO-188, TMS (LAM) station data also made available in DATEX II format.
- Marine: DPO-196, BETA interfaces got their own controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5.00. Se sisältää kaikki tulevat junat ja menneet junat viimeiseltä seitsemältä päivältä.
- gtfs-all.zip sisältää kaikki junat.
- gtfs-passenger.zip sisältää vain matkustajajunat.
- gtfs-passenger-stops.zip sisältää matkustajajunat ja vain ne pysähdykset, joissa juna oikeasti pysähtyy.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: Sijaintisyöte gtfs-rt-locations päivitetään 10 sekunnin välein. Muutostiedot gtfs-rt-updates päivitetään minuutin välein; se sisältää muutostiedot, ennusteet, toteumat ja perumiset. Reaaliaikasyötettä vastaava GTFS-paketti on gtfs-passenger-stops.zip.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkerin alkuperäiset arvot 80–89 muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:20-24

## mn-13
Answer: The page size (`limit`) is currently fixed at 500, but it may change as the amount of data grows. Paging continues with `nextCursor` until it is null or missing.

To get the whole dataset at once, fetch the snapshot file, which is generated every minute:
- Append `/all` to the URL, e.g. `/api/charging-network/v1/locations/statuses/all`, or
- Set `limit=ALL`. This returns an HTTP 302 redirect to the snapshot endpoint, so using `/all` directly is recommended.

The same applies to the DATEX II endpoints, e.g. `/datex2-3.6/all`.
Sources: pages/afir-en.md:60-110

## mn-14
Answer: Uutta dataa ei enää tule 1.1.2027 alkaen, ja rajapinnat (/api/port-call/v1/) poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavilla. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat.
- 13.4.2027: DATEX II 2.2.3 -rajapinnat. Poisto siirtyi tähän päivään alun perin ilmoitetusta 20.10.2026.
- 1.7.2027: Port Call v1 -rajapinnat. Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:16-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin poistumispäiväksi ilmoitettiin 20.10.2026, mutta poisto siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:20-27; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026. Se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä. Jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-22

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not put any personal information in it, such as a person's name or email address. The header should identify the user party and/or the application, e.g. `Fintraffic/Liikennetilanne`.
Sources: pages/ohjeita-en.md:46-57

## mn-20
Answer: NOT DOCUMENTED. Ohjeissa sanotaan vain, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän; taulukon rajat (esim. yleisrajoitus 60/min) koskevat kyselyitä ilman otsikkoa.
Sources: pages/ohjeita.md:39-45, 136-157

## mn-24
Answer: Users are told in three ways:
- Deprecation notices go out through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.

New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98; pages/ohjeita.md:79-95

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they say the data is open and free to use without a contract with Fintraffic, under the open data terms (CC 4.0 BY attribution).
Sources: pages/palvelun-esittely.md:44-51; pages/kayttoehdot.md:53-59

## mn-22
Answer: NOT DOCUMENTED. Ohjeissa ei mainita OAuth-tunnuksia; rajapintoja käytetään ilman tunnistautumista (sovellus tunnistetaan Digitraffic-User-otsikolla), ja käyttäjähallinta ja API-avaimet ovat vain piilotettuna kehityskohteena.
Sources: pages/ohjeita.md:39-60; _developments/yleinen-digitraffic-user-management.md:1-15; pages/afir.md:194-197

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer tokens; the APIs are used without authentication with only the optional Digitraffic-User header (MQTT also works anonymously, or with the public login digitraffic/digitrafficPassword), and API keys appear only as a hidden planned development item.
Sources: pages/ohjeita-en.md:40-64; pages/afir.md:194-197; _developments/yleinen-digitraffic-user-management.md:1-15