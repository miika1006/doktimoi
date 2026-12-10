## mn-01
Answer: 5 requests per minute, limited per IP address. This limit applies to requests without the Digitraffic-User header. You can make more requests if you send the header.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: HTTP `406`. Compression is mandatory on all interfaces except weather camera images. To enable it, send the `Accept-Encoding: gzip` header (for example with `curl --compressed`).
Sources: pages/ohjeita-en.md:117-135

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha versio merkitään vanhentuneeksi ja se poistetaan palvelusta kuuden kuukauden kuluttua. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75

## mn-05
Answer: 31 August 2017 (31.8.2017). The old SOAP interfaces had provided road traffic data for almost 10 years. They were replaced by the new REST APIs.
Sources: _posts/2017-08-31-old-api-eol.md:14-20

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29.12.2017, with these effects:
- These endpoints stopped updating: `/api/v1/data/fluency-current`, `/api/v1/data/fluency-current/{id}`, `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`.
- The history in `/api/v1/data/fluency-history/{id}` ends on 29.12.
- `/api/v1/data/free-flow-speeds` keeps PKS free-flow speeds that have not updated since 2010 and will not update. Its LAM point data continues to update.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The production update ran on 3.10.2017 from 10:24 to 11:02.
- Road: DPO-188, LAM station data also in DATEX II format.
- Marine: DPO-196, a separate Controller for the BETA APIs.

The rail page also lists train data in GTFS format on 03.10.2017.
Sources: _posts/2017-10-03-release.md:1-24; pages/rautatieliikenne.md:221-222

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
- gtfs-all.zip sisältää kaikki junat.
- gtfs-passenger.zip sisältää matkustajajunat.
- gtfs-passenger-stops.zip sisältää matkustajajunat ja vain ne pysähdykset, joissa juna oikeasti pysähtyy.
Sources: pages/rautatieliikenne.md:578-604

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein. Molemmat ovat protobuf-muodossa.
Sources: pages/rautatieliikenne.md:598-611

## mn-10
Answer: Six subsectors per Sm5 unit. For comparison, Sm1, Sm2 and Sm4 units take four subsectors, and IC, P and S carriages take one each.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Arvoon 80: alkuperäiset arvot 80–89 (Tankkeri) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, shown in the `limit` field, but it may change as the data grows. To get the whole dataset, use the snapshot file, which is generated every minute.
- Append `/all` to the URL, e.g. `/api/charging-network/v1/locations/statuses/all`, or set `limit=ALL`.
- `?limit=ALL` returns an HTTP 302 redirect to the `/all` snapshot endpoint, so using `/all` directly is recommended.
- The same applies to the DATEX II endpoints.
Sources: pages/afir-en.md:85-109

## mn-14
Answer: 1.1.2027 alkaen `/api/port-call/v1/` -rajapinnoista ei tule enää uutta dataa, mutta historiatieto on yhä saatavissa. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- **13.4.2027:** muut säätietojen v1-rajapinnat (eli muut kuin 3.11.2026 poistuneet ennusteiden v1-rajapinnat).
- **13.4.2027:** kaikki liikennetiedotteiden v1-rajapinnat.
- **13.4.2027:** tiepuolen DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27; _posts/2026-11-13-port-call-v1.md:15-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettiin, että tuki loppuu 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15-17; _posts/2026-10-27-road-deprecated-apis.md:22-24

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026. Se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä. Jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnassa 2 vastaava anturi on 5125.
Sources: pages/lam.md:50

## mn-19
Answer: Do not put any personally identifiable information in the header, such as a person's name or email address. To be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`. To be contacted, for example about excessive request amounts, sign up your application on the website instead.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Ohjeissa sanotaan vain, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Taulukon raja-arvot (esim. yleisrajoitus 60/min) koskevat vain kyselyitä ilman otsikkoa.
Sources: pages/ohjeita.md:37-41, 143-155; _posts/2024-12-03-api-throttles-turned-on-en.md:16-21

## mn-24
Answer: Users are told in four ways:
- Deprecation notices are given via the Digitraffic status service (status.digitraffic.fi), which can be subscribed to via ATOM.
- Deprecated APIs return the HTTP headers `Deprecation: true` and `Sunset: <date>`.
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.
- New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-105

## mn-21
Answer: NOT DOCUMENTED. No per-call price is given. The documents say the data is free to use and needs no contract, under CC 4.0 BY, which allows commercial use with attribution.
Sources: pages/palvelun-esittely.md:45-51; pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. OAuth-tunnuksen hakemisesta ei ole ohjetta. Dokumenteissa mainitaan vain piilotettu kehityskohde "Käyttäjähallinta ja API-avaimet", ja käyttäjät tunnistetaan Digitraffic-User-otsikolla.
Sources: _developments/yleinen-digitraffic-user-management.md:1-15; pages/ohjeita.md:37-52, 389

## mn-23
Answer: NOT DOCUMENTED. No bearer-token authentication is described. Users identify themselves with the Digitraffic-User header, and sending an Authorization header makes weathercam requests fail with code 400. User management with API keys appears only as a hidden development item.
Sources: pages/ohjeita-en.md:44-52, 338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14