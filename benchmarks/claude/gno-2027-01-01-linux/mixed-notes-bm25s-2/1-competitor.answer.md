## mn-01
Answer: 5 requests per minute per IP address. This limit applies to requests without the Digitraffic-User header, and you can make more requests when the header is set. If you go over the limit, the service returns error code 429.
Sources: pages/ohjeita-en.md:137-153; pages/ohjeita.md:145-152

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden (Kelikamerakuvat). Rajoitus koskee kyselyitä ilman Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-153; pages/ohjeita-en.md:146-154

## mn-03
Answer: Error code 406. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125; pages/ohjeita.md:116-124

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha rajapinta merkitään vanhentuneeksi, ja se poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:67-75; pages/ohjeita-en.md:71-80

## mn-05
Answer: 31 August 2017. The old SOAP interfaces had provided road traffic data for almost 10 years. The new REST APIs replaced them.
Sources: _posts/2017-08-31-old-api-eol.md:14-20

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29.12.2017. The affected endpoints were:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`: stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`: stopped updating.
- `/api/v1/data/fluency-history/{id}`: history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: its PKS free-flow speeds had not been updated since 2010 and will not be updated. The LAM point data in this endpoint continues to update.

An extra production installation was done on 28.12.2017 between 12:00 and 13:00.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The production update ran on 3.10.2017 from 10:24 to 11:02.
- Road: DPO-188, LAM station data also in Datex II format.
- Marine: DPO-196, a separate controller for BETA APIs.

The rail page also lists 03.10.2017 as the date train data became available in GTFS format.
Sources: _posts/2017-10-03-release.md:2-24; pages/rautatieliikenne.md:221-222

## mn-08
Answer: Paketti generoidaan päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä. Englanninkielisen sivun mukaan paketit ovat valmiita viimeistään klo 7:00.
Sources: pages/rautatieliikenne.md:595-596; pages/rautatieliikenne-en.md:162-163

## mn-09
Answer: Sijaintisyöte (gtfs-rt-locations) päivitetään 10 sekunnin välein. Muutostiedot (gtfs-rt-updates) päivitetään minuutin välein; syöte sisältää muutostiedot, ennusteet, toteumatiedot ja perumiset. Englanninkielinen sivu sanoo yleisesti, että reaaliaikasyöte päivittyy 10 sekunnin välein.
Sources: pages/rautatieliikenne.md:601-604; pages/rautatieliikenne-en.md:176-177

## mn-10
Answer: Six subsectors per unit. For comparison, Sm1, Sm2 and Sm4 units take four subsectors, and IC, P and S carriages take one.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Arvot 80–89 muunnetaan arvoksi 80 (Tankkeri).
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md (hakutulos: "All fishing vessels (vessel type 30) are filtered out")

## mn-13
Answer: The page size is currently fixed at 500, shown in the `limit` field, but it may change as the amount of data grows. Paging is cursor-based: you pass `?cursor=<nextCursor>`.

To get the whole dataset at once, use the snapshot file, which is generated every minute. Either append `/all` to the URL (for example `/api/charging-network/v1/locations/statuses/all`) or set `limit=ALL`. A `?limit=ALL` request returns an HTTP 302 redirect to the snapshot endpoint, so the docs recommend calling the snapshot endpoint directly. This also works for the Datex II endpoints.
Sources: pages/afir-en.md:46-110

## mn-14
Answer: Uutta dataa ei tule enää 1.1.2027 alkaen. Rajapinnat `/api/port-call/v1/` poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer:
- **13.4.2027:** muut säätietojen v1-rajapinnat (ne, jotka eivät poistuneet 3.11.2026 ennusteiden mukana), kaikki liikennetiedotteiden v1-rajapinnat sekä tien DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`).

Sources: _posts/2026-10-27-road-deprecated-apis.md:15-24; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettiin poistumispäiväksi 20.10.2026, mutta poisto siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Korvaavat rajapinnat ovat DATEX II 3.5- ja 3.7-muodossa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:22-24, 73-77; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not put any personally identifiable information in it, such as a person's name or email address. If you want several apps linked to you, use a nickname, for example `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-38, 54-57

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain rajat ilman otsikkoa ja sanovat, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän; tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:143-155; pages/ohjeita-en.md:146-148; _posts/2024-12-03-api-throttles-turned-on-en.md:16-21

## mn-24
Answer: Users are told in three ways:
- Deprecation notices go out through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.

New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98; pages/ohjeita.md:77-95

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they say the data is free, needs no contract with Fintraffic, and is licensed under CC BY 4.0, which allows commercial use as long as you credit the source.
Sources: pages/kayttoehdot-en.md:12-14; pages/palvelun-esittely-en.md:98-104

## mn-22
Answer: NOT DOCUMENTED. Dokumentit eivät kuvaa OAuth-tunnusta; niissä sanotaan vain, että Authorization-otsikkoa ei tueta kelikamerakuvien haussa ja se aiheuttaa virhekoodin 400.
Sources: pages/ohjeita.md:386-390; pages/ohjeita-en.md:338-342

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; they only say that using the Authorization header makes weathercam requests fail with code 400, and that apps identify themselves with the Digitraffic-User header.
Sources: pages/ohjeita-en.md:44-48, 338-342