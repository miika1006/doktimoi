I've found answers for all but the last few questions, which turned out to be undocumented. Writing up the answers now.

## mn-01
Answer: 5 requests per minute per IP address. This limit applies to requests sent without the Digitraffic-User header. With the header you can make more requests. Requests over the limit get error code 429.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: Error code 406. Compression is mandatory on all interfaces except weather camera images. To allow it, send the `Accept-Encoding: gzip` header (for example with `curl --compressed`).
Sources: pages/ohjeita-en.md:117-135

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha versio merkitään vanhentuneeksi ja poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75

## mn-05
Answer: 31 August 2017. The old SOAP interfaces had provided road traffic data for almost 10 years. The new REST interfaces replaced them.
Sources: _posts/2017-08-31-old-api-eol.md:14-21

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29 December 2017. These endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}`: the history ends on 29 December.
- `/api/v1/data/free-flow-speeds`: its PKS free-flow speeds had not been updated since 2010 and will not be. Its LAM point data continues to update.

An extra production installation was done on 28 December 2017, 12:00–13:00.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-34

## mn-07
Answer: The update was made on 3 October 2017 between 10:24 and 11:02. It had two changes:
- Road: DPO-188, LAM station data also in DATEX II format.
- Marine: DPO-196, a separate Controller for the BETA APIs.
Sources: _posts/2017-10-03-release.md:1-23

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat sekä menneisyyden junat viimeiseltä seitsemältä päivältä. Paketit ovat gtfs-all.zip, gtfs-passenger.zip ja gtfs-passenger-stops.zip.
Sources: pages/rautatieliikenne.md:578-604

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein. Reaaliaikasyötettä vastaava GTFS-paketti on gtfs-passenger-stops.zip.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors. For comparison, Sm1, Sm2 and Sm4 units take four subsectors, and IC, P and S carriages take one.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Tankkerin alkuperäiset arvot 80–89 muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:20-24

## mn-13
Answer: The page size (`limit`) is currently fixed at 500, but it may change as the amount of data grows. To get the whole dataset at once, use the snapshot file, which is generated every minute:
- Append `/all` to the URL, for example `/api/charging-network/v1/locations/statuses/all`, or
- Set `limit=ALL`. This returns an HTTP 302 redirect to the `/all` snapshot endpoint, so using `/all` directly is recommended.

The same applies to the DATEX II endpoints, for example `.../statuses/datex2-3.6/all`.
Sources: pages/afir-en.md:75-110

## mn-14
Answer: 1.1.2027 alkaen /api/port-call/v1/-rajapinnoista ei tule enää uutta dataa, mutta historiatieto on vielä saatavilla. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer:
- **13.4.2027:** muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuvat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- **1.1.2027:** Port Call v1 -rajapinnoista ei tule enää uutta dataa.
- **1.7.2027:** /api/port-call/v1/-rajapinnat poistuvat käytöstä.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettiin, että tuki loppuu 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Tuki versioille 3.7 ja 4.0 on suunnitteilla.
Sources: _posts/2026-10-27-road-deprecated-apis.md:22-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-16

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-18

## mn-18
Answer: KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (anturi-id 5122, yksikkö km/h). Suunnan 2 vastaava anturi on KESKINOPEUS_5MIN_LIUKUVA_SUUNTA2 (5125).
Sources: pages/lam.md:50

## mn-19
Answer: Do not put any personally identifiable information in it, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, for example `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Dokumenteissa sanotaan vain, että rajoitustaulukko koskee kyselyitä ilman Digitraffic-User-otsikkoa ja että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän; tarkkaa rajaa ei kerrota.
Sources: pages/ohjeita.md:136-155; _posts/2024-12-03-api-throttles-turned-on-en.md:16-21

## mn-24
Answer: Users are told in three ways:
- Deprecation notices are given through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.

New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they say using the data is free of charge and needs no agreement with Fintraffic, and that it may be used commercially under the CC 4.0 BY license with attribution.
Sources: pages/palvelun-esittely.md:46-50; pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnusten hakemista; ne sanovat vain, että kelikamerakuvien haussa ei tueta Authorization-otsikkoa, ja käyttäjähallinta ja API-avaimet mainitaan piilotettuna kehityskohteena.
Sources: pages/ohjeita.md:386-390; _developments/yleinen-digitraffic-user-management.md:1-17

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; they say only that an Authorization header makes weathercam requests fail with code 400, and API keys appear only as a hidden planned development item.
Sources: pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14