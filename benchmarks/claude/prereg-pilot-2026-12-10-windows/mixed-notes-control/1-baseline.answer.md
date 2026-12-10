## mn-01
Answer: 5 requests per minute, counted per IP address. This limit applies only to requests without the Digitraffic-User header. With the header, you can make more requests.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: Kelikamerakuviin saa tehdä 60 kyselyä minuutissa IP-osoitetta kohden ilman Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Huom: pakkaus on pakollinen kaikissa rajapinnoissa paitsi kelikamerakuvissa.
Sources: pages/ohjeita.md:116-124, pages/ohjeita.md:136-155

## mn-03
Answer: HTTP error code `406`. Compression is mandatory on all interfaces except weather camera images. To allow it, send `Accept-Encoding: gzip`.
Sources: pages/ohjeita-en.md:117-125, pages/ohjeita.md:116-124

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi ja poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana vanhan rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75, pages/ohjeita-en.md:67-80

## mn-05
Answer: 31 August 2017 (31.8.2017). The old SOAP interfaces had provided road traffic data for almost 10 years. They were replaced by REST interfaces.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29.12.2017. After that, these endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}`: its history ended on 29.12.
- `/api/v1/data/free-flow-speeds`: the PKS free-flow speeds have not updated since 2010 and will not update, but its LAM point data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The production applications were updated on 3.10.2017 from 10:24 to 11:02.
- Road: DPO-188, LAM station data also became available in Datex II format.
- Marine: DPO-196, BETA APIs got their own controller.
- Rail: the rail page's change log lists train data in GTFS format under 03.10.2017.
Sources: _posts/2017-10-03-release.md:1-26, pages/rautatieliikenne.md:221-222

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat sekä menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:578-596

## mn-09
Answer: `gtfs-rt-locations` (junien sijainnit) päivitetään 10 sekunnin välein. `gtfs-rt-updates` (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors. For comparison, Sm1, Sm2 and Sm4 units take four, and IC, P and S carriages take one.
Sources: pages/pysahdyssektorit-en.md:26-31, pages/pysahdyssektorit.md:28-31

## mn-11
Answer: Tankkerin alustyypit 80–89 muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40, pages/ais-kuvaus-en.md:26-38

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois AIS-aineistosta.
Sources: pages/ais-kuvaus.md:22-24, pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, as the `limit` field in the response shows. This may change as the data grows. Pagination is cursor-based: get the next page with `?cursor=<nextCursor>`. If `nextCursor` is null or missing, there are no more pages.

To get the whole dataset at once, use the snapshot, which is generated every minute. Either append `/all` to the URL (e.g. `/api/charging-network/v1/locations/statuses/all`) or set `limit=ALL`. `limit=ALL` returns an HTTP 302 redirect to the `/all` snapshot endpoint, so using `/all` directly is recommended. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:46-110

## mn-14
Answer: 1.1.2027 alkaen `/api/port-call/v1/`-rajapintoihin ei tule enää uutta dataa, mutta historiatieto on vielä saatavissa. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer:
- **13.4.2027:** muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä tiepuolen DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27, _posts/2026-11-13-port-call-v1.md:15-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettiin, että tuki loppuu 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Korvaavat rajapinnat ovat DATEX II 3.5 ja 3.7 -muodossa.
Sources: _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17, _posts/2026-10-27-road-deprecated-apis.md:23-24, _posts/2026-10-27-road-deprecated-apis.md:75-79

## mn-17
Answer: Ei ole. SSE-datan jakelu on päättynyt Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: Anturi 5122 `KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1` (km/h). Suunnan 2 vastine on 5125.
Sources: pages/lam.md:50

## mn-19
Answer: No personally identifiable information, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain rajat ilman otsikkoa (esim. yleisrajoitus 60/min, MQTT 5/min) ja sanovat, että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", mutta eivät anna lukua.
Sources: pages/ohjeita.md:136-155, pages/ohjeita-en.md:137-156, _posts/2024-12-03-api-throttles-turned-on-en.md:16-21

## mn-24
Answer: In four ways:
- Deprecation notices are published on the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` (e.g. `Deprecation: true`) and `Sunset` (e.g. `Sunset: Tue,1 Nov 2022 00:00:00 GMT`).
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.
- New API versions are announced on the website and in the road, marine and rail Google Groups. The status page can also be followed through an ATOM feed.
Sources: pages/ohjeita-en.md:82-105, pages/ohjeita.md:77-102

## mn-21
Answer: There is no price per call: using the data is free of charge and needs no agreement with Fintraffic. Commercial use is allowed under the Creative Commons 4.0 BY license, provided you credit the source (e.g. "Source: Fintraffic / digitraffic.fi, license CC 4.0 BY").
Sources: pages/palvelun-esittely.md:45-51, pages/kayttoehdot-en.md:12-49

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei ole OAuth-tunnistautumista. Rajapintojen käyttäjä tunnistetaan vain vapaaehtoisella Digitraffic-User-otsikolla, ja "User Management and API keys" mainitaan vain piilotettuna kehityskohteena.
Sources: pages/ohjeita.md:24-60, _developments/yleinen-digitraffic-user-management-en.md:1-14, pages/palvelun-esittely.md:45-51

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication: requests are identified only by the optional Digitraffic-User header, and API keys appear only as a hidden "User Management" development item.
Sources: pages/ohjeita-en.md:24-65, _developments/yleinen-digitraffic-user-management-en.md:1-14