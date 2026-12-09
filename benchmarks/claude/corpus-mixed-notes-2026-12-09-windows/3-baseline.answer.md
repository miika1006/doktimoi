## mn-01
Answer: 5 requests per minute, limited per IP address. This limit applies to requests sent without the Digitraffic-User header. With the header set, you can make more.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Ylittäminen palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: Error code 406. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi ja on saatavilla vielä kuusi kuukautta, minkä jälkeen se poistetaan. Tänä aikana tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75; pages/ohjeita-en.md:67-80

## mn-05
Answer: 31 August 2017 (31.8.2017). The old SOAP interfaces had provided road traffic data for almost 10 years, and they were replaced by REST APIs.
Sources: _posts/2017-08-31-old-api-eol.md:14-20

## mn-06
Answer: The system shut down on 29.12.2017. These endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}`: history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: the capital region free-flow speeds have not updated since 2010 and will not update. The endpoint's LAM point data keeps updating.

Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The production applications were updated on 3.10.2017 from 10:24 to 11:02.
- Road: DPO-188, LAM station data also in Datex II format.
- Marine: DPO-196, a separate controller for the BETA APIs.

Separately, the rail page lists train data in GTFS format under 03.10.2017.
Sources: _posts/2017-10-03-release.md:1-26; pages/rautatieliikenne.md:221-222

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5.00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: Six subsectors per Sm5 unit. For comparison, an Sm1, Sm2 or Sm4 unit takes four, and one IC, P or S carriage takes one.
Sources: pages/pysahdyssektorit-en.md:26-31; pages/pysahdyssektorit.md:29-31

## mn-11
Answer: Arvoon 80. Alkuperäiset arvot 80–89 (Tankkeri) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size is fixed at 500 for now (the `limit` field), but it may change as data grows. Paging is cursor-based: add `?cursor=<nextCursor>` to get the next page, and when `nextCursor` is null or missing there are no more pages.

To get the whole dataset at once, use the snapshot, which is generated every minute:
- append `/all` to the URL, for example `/api/charging-network/v1/locations/statuses/all`, or
- set `limit=ALL`, which returns an HTTP 302 redirect to the `/all` snapshot endpoint.

Using the snapshot endpoint directly is recommended. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:46-110

## mn-14
Answer: 1.1.2027 alkaen `/api/port-call/v1/`-rajapinnoista ei tule enää uutta dataa. Rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavilla. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- **13.4.2027:** muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat.
- **13.4.2027:** DATEX II 2.2.3 -rajapinnat. Poisto siirtyi alun perin ilmoitetusta päivästä 20.10.2026.
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.

Sources: _posts/2026-10-27-road-deprecated-apis.md:15-24; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettiin, että tuki loppuu 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Korvaavat rajapinnat ovat DATEX II 3.5 ja 3.7 -muodossa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:23-24,75-79; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15-17

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (anturi-id 5122, yksikkö km/h).
Sources: pages/lam.md:50

## mn-19
Answer: No personal information (PII), such as a person's name or email address. To be identified as the owner of several apps, use a nickname, for example `Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Dokumenteissa ei ole lukuarvoa: niissä sanotaan vain, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän kuin ilman sitä ja että käyttöä voi jatkaa entiseen tapaan.
Sources: pages/ohjeita.md:136-155; _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation: true` and `Sunset: <date>`. Deprecated APIs and their sunset dates are listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups. You can subscribe to status updates through ATOM.
Sources: pages/ohjeita-en.md:82-105

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they say using the data is free and needs no contract with Fintraffic, including commercial use, as long as the source is credited.
Sources: pages/palvelun-esittely.md:45-51; pages/palvelun-esittely-en.md:50; pages/kayttoehdot-en.md:13-14

## mn-22
Answer: NOT DOCUMENTED. Dokumentit eivät kuvaa OAuth-tunnuksia: niissä mainitaan vain käyttäjähallinta ja API-avaimet kehityskohteena, ja Authorization-otsikkoa ei tueta kelikamerakuvien haussa (se aiheuttaa virheen 400).
Sources: _developments/yleinen-digitraffic-user-management-en.md:14; pages/ohjeita.md:386-390

## mn-23
Answer: NOT DOCUMENTED. No bearer-token authentication is described: requests are identified with the Digitraffic-User header, API keys are only listed as a planned development item, and an Authorization header makes weathercam requests fail with 400.
Sources: pages/ohjeita-en.md:44-57,338-342; _developments/yleinen-digitraffic-user-management-en.md:14