I found answers to 20 of the 24 questions. Four are not documented: mn-20 (the rate limit with the header), mn-21 (price per call), mn-22 (OAuth token) and mn-23 (bearer token).

## mn-01
Answer: 5 requests per minute per IP address. Sending the Digitraffic-User header raises the limit. Going over the limit returns error code 429.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Digitraffic-User-otsikon kanssa kyselyitä saa tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: HTTP 406. Compression is mandatory on all interfaces except weather camera images. Turn it on with the `Accept-Encoding: gzip` header, for example `curl --compressed`.
Sources: pages/ohjeita-en.md:117-133

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi, ja se poistetaan kuuden kuukauden jälkeen. Tänä aikana tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75; pages/ohjeita-en.md:72-83

## mn-05
Answer: On 31 August 2017. They had provided road traffic data for almost 10 years, and the replacement is the REST APIs.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The system shut down on 29 December 2017.
- These stopped updating: `/api/v1/data/fluency-current`, `/api/v1/data/fluency-current/{id}`, `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`.
- The history in `/api/v1/data/fluency-history/{id}` ends on 29 December.
- `/api/v1/data/free-flow-speeds` holds capital region free-flow speeds that have not updated since 2010. Its LAM station data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The update ran on 3 October 2017 from 10:24 to 11:02.
- Road: LAM station data also became available in Datex II format (DPO-188).
- Marine: BETA APIs got their own Controller (DPO-196).
Sources: _posts/2017-10-03-release.md:1-26

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5.00. Se sisältää kaikki tulevat junat ja menneet junat viimeisen seitsemän päivän ajalta.
Sources: pages/rautatieliikenne.md:578-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivittyy 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumat ja perumiset) päivittyy minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: Six subsectors per unit.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Arvoon 80. Alkuperäiset arvot 80–89 muunnetaan arvoksi 80 (Tankkeri).
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, given in the `limit` field. It may change as the amount of data grows.
- Paging uses a cursor: pass `?cursor=<nextCursor>`. When `nextCursor` is null or missing, there are no more pages.
- For the whole dataset, append `/all` to the URL, e.g. `/api/charging-network/v1/locations/statuses/all`. This returns a snapshot generated every minute.
- `?limit=ALL` also works but gives an HTTP 302 redirect to the snapshot, so calling the snapshot directly is recommended.
- The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:46-110

## mn-14
Answer: Uutta dataa ei tule enää 1.1.2027 alkaen, ja rajapinnat (/api/port-call/v1/) poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavilla. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer:
- 13.4.2027: muut säätietojen v1-rajapinnat, kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- 1.1.2027: Port Call v1 -rajapintoihin (/api/port-call/v1/) ei tule enää uutta dataa.
- 1.7.2027: Port Call v1 -rajapinnat poistuvat.

Ennusteiden v1-rajapinnat poistuivat jo 3.11.2026.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27; _posts/2026-11-13-port-call-v1.md:15-22

## mn-16
Answer: 13.4.2027. Poistoksi ilmoitettiin alun perin 20.10.2026, mutta se siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Versioille 3.7 ja 4.0 on suunnitteilla tuki.
Sources: _posts/2026-10-27-road-deprecated-apis.md:23-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15-17

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (anturin tunniste 5122, yksikkö km/h).
Sources: pages/lam.md:41-50

## mn-19
Answer: No personally identifiable information, such as a person's name or email address. To show that you own several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:32-56

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän ja käyttöä voi jatkaa entiseen tapaan. Numeerista rajaa ei anneta.
Sources: pages/ohjeita.md:143-155; _posts/2024-12-03-api-throttles-turned-on.md:16-20; _posts/2021-03-30-digitraffic-user-header.md:17-20

## mn-24
Answer: Through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are also listed on Support → API changes.
- New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:72-102; pages/ohjeita.md:77-95

## mn-21
Answer: NOT DOCUMENTED. The documents give no price: the data is licensed under CC 4.0 BY and may be used commercially as long as the source is credited.
Sources: pages/kayttoehdot-en.md:12-49

## mn-22
Answer: NOT DOCUMENTED. OAuth-tunnuksista ei puhuta. Dokumentit suosittelevat tunnistamiseen Digitraffic-User-otsikkoa, ja kehityslistalla on piilotettu suunnitelma käyttäjähallinnasta ja API-avaimista.
Sources: pages/ohjeita.md:1-60; _developments/yleinen-digitraffic-user-management.md:1-15

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication: they recommend the Digitraffic-User header for identification and say an Authorization header makes weathercam requests fail with code 400.
Sources: pages/ohjeita-en.md:23-56, 338-342; _developments/yleinen-digitraffic-user-management-en.md:14