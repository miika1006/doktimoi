## mn-01
Answer: 5 requests per minute per IP address. This is the MQTT limit for requests without the Digitraffic-User header. With the header you can make more requests. If you go over the limit, the service returns `429`.
Sources: pages/ohjeita-en.md:137-156, _posts/2024-12-03-api-throttles-turned-on-en.md:15-20

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Kun Digitraffic-User-otsikko on mukana, kyselyitä voi tehdä huomattavasti enemmän. Jos raja ylittyy, palvelu palauttaa koodin `429`.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: `406`. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha versio merkitään vanhentuneeksi ja poistetaan kuuden kuukauden jälkeen. Tänä aikana sen tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75

## mn-05
Answer: 31 August 2017 (31.8.2017). The new REST interfaces replaced them.
Sources: _posts/2017-08-31-old-api-eol.md:13-19

## mn-06
Answer: The system stopped on 29.12.2017. These endpoints stopped updating:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`
- `/api/v1/data/fluency-history/{id}`: its history ends on 29.12.

`/api/v1/data/free-flow-speeds` still contains capital-region (PKS) free-flow speeds, but they have not updated since 2010. The LAM point data in that endpoint keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-34

## mn-07
Answer: The update ran from 10:24 to 11:02.
- Road: DPO-188, LAM station data is also available in Datex II format.
- Marine: DPO-196, a separate Controller for the BETA APIs.
Sources: _posts/2017-10-03-release.md:14-24

## mn-08
Answer: Paketti generoidaan päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneet junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:588-596

## mn-09
Answer: Sijaintisyöte `gtfs-rt-locations` päivittyy 10 sekunnin välein. Muutostiedot `gtfs-rt-updates` (muutokset, ennusteet, toteumat, perumiset) päivittyvät minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: Six subsectors per Sm5 unit.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Arvoon 80. Alkuperäiset arvot 80–89 (tankkeri) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-39

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, but it may change in the future. Pagination is cursor-based (`?cursor=<nextCursor>`).

To get the whole dataset, fetch the snapshot, which is generated every minute. Either append `/all` to the URL (e.g. `/api/charging-network/v1/locations/statuses/all`) or set `limit=ALL`. `limit=ALL` returns an HTTP 302 redirect to the `/all` endpoint, so using `/all` directly is recommended. The same works for the Datex II endpoints.
Sources: pages/afir-en.md:48-51, 86-110

## mn-14
Answer: 1.1.2027 alkaen `/api/port-call/v1/` -rajapinnoista ei tule enää uutta dataa. Historiatieto on edelleen saatavilla. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer:
- **13.4.2027:** säätietojen v1-rajapinnat (paitsi ennusteiden v1-rajapinnat, jotka poistuivat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27, _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Aiemmin ilmoitettiin, että tuki loppuu 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Korvaavat rajapinnat ovat DATEX II 3.5- ja 3.7-muodossa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:20-24, 74-78, _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15-17

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-20

## mn-18
Answer: KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (anturi 5122, km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:45-50

## mn-19
Answer: Do not put any personal information (PII), such as a person's name or email address, in the header. If you want to be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Ohjeiden mukaan otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", mutta lukuarvoa ei anneta; taulukon rajat koskevat vain kyselyitä ilman otsikkoa.
Sources: pages/ohjeita.md:136-155, pages/ohjeita-en.md:137-156, _posts/2024-12-03-api-throttles-turned-on.md

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset` (e.g. `Deprecation: true`, `Sunset: Tue,1 Nov 2022 00:00:00 GMT`). Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they say use of the data is free of charge, needs no agreement, and commercial use is allowed under CC BY 4.0 if the source is credited.
Sources: pages/kayttoehdot-en.md:12-14, pages/palvelun-esittely.md:44-50

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnuksia; ne neuvovat jättämään Authorization-otsikon pois kelikamerakuvien hauista (muuten tulee virhe 400), ja käyttäjänhallinta/API-avaimet mainitaan vain piilotettuna kehityskohteena.
Sources: pages/ohjeita.md:386-389, _developments/yleinen-digitraffic-user-management-en.md:1-14, pages/afir.md:192-197

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; they say a request with an Authorization header makes weathercam requests fail with 400, and the only login mentioned is an optional AFIR MQTT login (`digitraffic` / `digitrafficPassword`), since MQTT can be used anonymously.
Sources: pages/ohjeita-en.md:338-342, pages/afir.md:192-197, _developments/yleinen-digitraffic-user-management-en.md:1-14