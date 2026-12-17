## mn-01
Answer: Without the Digitraffic-User header you can make 5 MQTT requests per minute, limited per IP address. If you add the header, you can make considerably more requests.
Sources: pages/ohjeita-en.md:137-156; pages/ohjeita.md:136-155

## mn-02
Answer: Ilman Digitraffic-User-otsikkoa kelikamerakuviin saa tehdä 60 kyselyä minuutissa IP-osoitetta kohden. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa koodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: You get HTTP error 406. Compression is mandatory on all interfaces except weather camera images, so add the `Accept-Encoding: gzip` header (for example with `curl --compressed`).
Sources: pages/ohjeita-en.md:117-135

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi ja poistetaan palvelusta kuuden kuukauden jälkeen. Sinä aikana vanhan rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75

## mn-05
Answer: On 31 August 2017 (31.8.2017). The documentation for the replacement REST APIs is at tie.digitraffic.fi/api/v1/metadata/documentation/swagger-ui.html.
Sources: _posts/2017-08-31-old-api-eol.md:14-20

## mn-06
Answer: The system shut down on 29.12.2017, and these endpoints were affected:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}`: its history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: its capital-region (PKS) free-flow speeds have not been updated since 2010 and will not be updated. Its LAM point data keeps updating.

An extra production installation was made on 28.12.2017 between 12:00 and 13:00.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The update ran from 10:24 to 11:02 and made two changes:
- Road: DPO-188, LAM station data is also available in DATEX II format.
- Marine: DPO-196, the BETA APIs got their own Controller.
Sources: _posts/2017-10-03-release.md:1-24

## mn-08
Answer: GTFS-paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevat junat ja menneet junat viimeiseltä seitsemältä päivältä. Paketteja on kolme:
- gtfs-all.zip sisältää kaikki junat.
- gtfs-passenger.zip sisältää matkustajajunat.
- gtfs-passenger-stops.zip sisältää matkustajajunat ja vain todelliset pysähdykset.
Sources: pages/rautatieliikenne.md:588-596

## mn-09
Answer: Sijaintisyöte gtfs-rt-locations päivitetään 10 sekunnin välein. Muutostiedot gtfs-rt-updates (muutokset, ennusteet, toteumat ja perumiset) päivitetään minuutin välein. Reaaliaikasyötettä vastaava paketti on gtfs-passenger-stops.zip.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit takes up six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkerin alkuperäiset arvot 80–89 muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, shown in the `limit` field, and may change as the amount of data grows. Paging is cursor-based: pass `?cursor=<nextCursor>`, and when `nextCursor` is null or missing there are no more pages.

To get the whole dataset at once, use the snapshot file, which is generated every minute:
- Append `/all` to the URL, for example `/api/charging-network/v1/locations/statuses/all`. This is the recommended way.
- Or set `?limit=ALL`. This returns an HTTP 302 redirect to the snapshot endpoint.

The same works for the DATEX II endpoints, for example `.../statuses/datex2-3.6/all`.
Sources: pages/afir-en.md:46-110

## mn-14
Answer: /api/port-call/v1/ -rajapinnoista ei tule uutta dataa 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen, ja v2:n varsinainen tuotantokäyttö alkaa 1.1.2027.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer: Dokumenttien mukaan vuonna 2027 poistuvat:
- **13.4.2027:** säätietojen v1-rajapinnat (paitsi ennusterajapinnat, jotka poistuvat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä tiepuolen DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa enää 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:14-26; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: Tiepuolen DATEX II 2.2.3 -rajapinnat poistuvat 13.4.2027. Alun perin poistoksi ilmoitettiin 20.10.2026, mutta se siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Korvaavat rajapinnat ovat DATEX II 3.5- ja 3.7-muodossa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:22-24, 77-81; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-16

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkittiin poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa. Jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-19

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1. Se antaa keskinopeuden viimeiseltä viideltä minuutilta yksikössä km/h. Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:50

## mn-19
Answer: Do not put any personal information in the header, such as a person's name or email address. To be identified as the owner of several apps, use a nickname, for example `Digitraffic-User: Junamies/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Dokumenteissa kerrotaan vain, että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän" kuin ilman sitä, ja otsikon lisäämällä käyttöä voi jatkaa entiseen tapaan. Numeerista rajaa ei anneta.
Sources: pages/ohjeita.md:136-155; _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer: Users are told in four ways:
- Deprecations are announced through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.
- New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98

## mn-21
Answer: NOT DOCUMENTED. The documents say using the data is free and needs no contract with Fintraffic. It is licensed under CC 4.0 BY, which allows commercial use with attribution, and no per-call price is given.
Sources: pages/palvelun-esittely-en.md:44-51; pages/kayttoehdot-en.md:11-14

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnuksen hakemista. Tietojen käyttö ei vaadi sopimusta, kelikamerakuvien haussa Authorization-otsikkoa ei tueta (se aiheuttaa virheen 400), ja käyttäjähallinta ja API-avaimet mainitaan vain piilotettuna kehityskohteena.
Sources: pages/ohjeita.md:386-390; _developments/yleinen-digitraffic-user-management.md; pages/palvelun-esittely.md:44-51

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication. Users are asked to identify themselves with the Digitraffic-User header, the Authorization header makes weathercam requests fail with code 400, and user management with API keys is listed only as a hidden development item.
Sources: pages/ohjeita-en.md:44-57, 338-342; _developments/yleinen-digitraffic-user-management-en.md