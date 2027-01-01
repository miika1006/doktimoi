## mn-01
Answer: 5 requests per minute, counted per IP address. The table of limits applies to requests that don't send the Digitraffic-User header. With the header set you can make more requests, but no number is given. Going over the limit returns error code 429.
Sources: pages/ohjeita-en.md:136-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden (Kelikamerakuvat). Taulukon rajat koskevat kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: Error code 406. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125; pages/ohjeita.md:117-124

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi ja se on saatavilla vielä kuusi kuukautta, minkä jälkeen se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:63-73

## mn-05
Answer: On 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years, and as open data from 2014.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The capital region (PKS) travel time system stopped on 29.12.2017. These endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stop updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stop updating.
- `/api/v1/data/fluency-history/{id}`: the history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: its PKS free-flow speeds have not been updated since 2010 and will not be, but its LAM point data keeps updating.

An extra production deployment was made on 28.12.2017 between 12:00 and 13:00.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The update ran on 3.10.2017 from 10:24 to 11:02. Road (TIE): DPO-188, TMS/LAM station data also made available in Datex II format. Marine (MERI): DPO-196, a separate Controller for BETA APIs.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä. Englanninkielisen sivun mukaan paketit ovat valmiita viimeistään klo 7:00, ja ne sisältävät kaikki nykyiset ja tulevat junat.
Sources: pages/rautatieliikenne.md:590-596; pages/rautatieliikenne-en.md:159-176

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein. Reaaliaikafeediä vastaava GTFS-paketti on gtfs-passenger-stops.zip.
Sources: pages/rautatieliikenne.md:598-603; pages/rautatieliikenne-en.md:159-176

## mn-10
Answer: Six subsectors per Sm5 unit. For comparison, IC, P and S carriages take one subsector each, and Sm1, Sm2 and Sm4 units take four.
Sources: pages/pysahdyssektorit-en.md:28-33

## mn-11
Answer: Tankkerin alkuperäiset arvot 80–89 muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size (the `limit` field) is currently fixed at 500, but it may change as the amount of data grows. Paging uses a cursor: pass `?cursor=<nextCursor>`, and when `nextCursor` is null or missing there are no more pages.

To get the whole dataset at once, use the snapshot, which is generated every minute. Either append `/all` to the URL (e.g. `/api/charging-network/v1/locations/statuses/all`) or set `limit=ALL`. This also works for the Datex II endpoints. A `?limit=ALL` request returns an HTTP 302 redirect to the snapshot endpoint, so calling the snapshot endpoint directly is recommended.
Sources: pages/afir-en.md:37-113

## mn-14
Answer: 1.1.2027 alkaen /api/port-call/v1/ -rajapinnoista ei tule enää uutta dataa, mutta historiatieto on vielä saatavissa. 1.7.2027 rajapinnat poistuvat käytöstä. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22; _posts/2026-11-13-port-call-v1-en.md:1-22

## mn-15
Answer:
- **13.4.2027:** muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa 1.1.2027 jälkeen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:1-25; _posts/2026-11-13-port-call-v1.md:1-22

## mn-16
Answer: 13.4.2027, samana päivänä kuin liikennetiedotteiden v1-rajapinnat. Alun perin poistopäiväksi ilmoitettiin 20.10.2026, mutta poisto siirrettiin. Korvaavat rajapinnat ovat DATEX II 3.5 ja 3.7 -muodossa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:17-22, 67-79; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (yksikkö km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:44-48

## mn-19
Answer: No personal information (PII), such as a person's name or email address. If you want several apps tied to you, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:37-62

## mn-20
Answer: NOT DOCUMENTED. Ohjeiden mukaan kyselyitä voi tehdä huomattavasti enemmän, kun Digitraffic-User-otsikko on mukana, mutta tarkkaa rajaa ei kerrota; taulukon luvut koskevat vain kyselyitä ilman otsikkoa.
Sources: pages/ohjeita.md:38-42, 136-155; pages/ohjeita-en.md:136-156

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:80-98; pages/tukikanavat-en.md:1-27

## mn-21
Answer: NOT DOCUMENTED. The documents say using the data is free and needs no contract with Fintraffic, but the licensing terms must be followed; no per-call price is mentioned.
Sources: pages/palvelun-esittely-en.md:44-52; pages/tietosuojaseloste.md:64-67

## mn-22
Answer: NOT DOCUMENTED. Dokumentit eivät kuvaa OAuth-tunnuksia. Ne ohjeistavat käyttämään Digitraffic-User-otsikkoa ja kertovat, ettei Authorization-otsikkoa tueta kelikamerakuvien haussa (vastaus 400). Kehityssuunnitelmassa mainitaan vain piilotettu käyttäjähallinta- ja API-avainhanke.
Sources: pages/ohjeita.md:38-55, 398-402; _developments/yleinen-digitraffic-user-management.md:1-15

## mn-23
Answer: NOT DOCUMENTED. No bearer-token authentication is described. The docs ask for a Digitraffic-User header, and say an Authorization header makes weathercam requests fail with code 400. A "User Management and API keys" item on the development roadmap is marked hidden.
Sources: pages/ohjeita-en.md:37-62; pages/ohjeita.md:398-402; _developments/yleinen-digitraffic-user-management-en.md:1-14