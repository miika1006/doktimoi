## mn-01
Answer: 5 requests per minute, counted per IP address. This limit is for requests without the Digitraffic-User header. With the header you can make more requests. If you go over the limit, the service returns error 429.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden ilman Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Jos raja ylittyy, palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: Error code 406. Compression is mandatory on all interfaces except weather camera images. To allow it, send the `Accept-Encoding: gzip` header (or use, for example, `curl --compressed`).
Sources: pages/ohjeita-en.md:117-135

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi ja poistetaan sen jälkeen palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75

## mn-05
Answer: On 31 August 2017 (31.8.2017). The old SOAP interfaces had provided road traffic data for almost 10 years. New REST interfaces replaced them.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The system shut down on 29 December 2017. These endpoints were affected:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}`: the history ends on 29 December.
- `/api/v1/data/free-flow-speeds`: its capital-region free-flow speeds have not been updated since 2010 and will not be. Its LAM point data keeps updating.

Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production update ran on 3 October 2017 from 10:24 to 11:02.
- Road: DPO-188, LAM station data also in DATEX II format.
- Marine: DPO-196, a separate controller for BETA interfaces.

Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneet junat viimeiseltä seitsemältä päivältä. Paketteja on kolme:
- gtfs-all.zip: kaikki junat.
- gtfs-passenger.zip: vain matkustajajunat.
- gtfs-passenger-stops.zip: matkustajajunat ja vain ne pysähdykset, joissa juna oikeasti pysähtyy.

Sources: pages/rautatieliikenne.md:580-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein. Reaaliaikafeediä vastaava GTFS-paketti on gtfs-passenger-stops.zip.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: Six subsectors per unit. For comparison, one IC, P or S carriage is one subsector, and one Sm1, Sm2 or Sm4 unit is four subsectors.
Sources: pages/pysahdyssektorit-en.md:26-37

## mn-11
Answer: Arvoon 80 (Tankkeri). Alkuperäiset arvot 80–89 muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size (the `limit` field) is currently fixed at 500, but this may change as the amount of data grows. To get more pages, pass the returned `nextCursor` as `?cursor=...`; when `nextCursor` is null or missing, there are no more pages.

To get the whole dataset at once, fetch the snapshot file, which is generated every minute. Either add `/all` to the URL or set `limit=ALL`:
- For example `/api/charging-network/v1/locations/statuses/all`.
- `?limit=ALL` returns an HTTP 302 redirect to that snapshot endpoint, so using the snapshot endpoint directly is recommended.
- The same works for the DATEX II endpoints, for example `.../statuses/datex2-3.6/all`.

Sources: pages/afir-en.md:60-108

## mn-14
Answer: Rajapintoihin `/api/port-call/v1/` ei tule enää uutta dataa 1.1.2027 alkaen, ja ne poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen. V2:n varsinainen tuotantokäyttö alkaa 1.1.2027.
Sources: _posts/2026-11-13-port-call-v1.md:14-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- **13.4.2027:** säätietojen v1-rajapinnat, lukuun ottamatta ennusteiden v1-rajapintoja, jotka poistuivat jo 3.11.2026.
- **13.4.2027:** kaikki liikennetiedotteiden v1-rajapinnat.
- **13.4.2027:** DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.

Korvaavat v2-rajapinnat ovat jo käytössä.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27; _posts/2026-11-13-port-call-v1.md:14-22

## mn-16
Answer: 13.4.2027. Alun perin poistumispäiväksi ilmoitettiin 20.10.2026, mutta poisto siirrettiin samaan päivään kuin liikennetiedotteiden v1-rajapintojen poisto.
Sources: _posts/2026-10-27-road-deprecated-apis.md:22-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:13-15; _posts/2026-08-18-road-datex2-3-7.md:32

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-21

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1. Se antaa keskinopeuden viimeiseltä viideltä minuutilta yksikössä km/h. Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:44-50

## mn-19
Answer: Do not put any personal information (PII), such as a person's name or email address, in the header. If you want to be identified as the owner of several apps, use a nickname, for example `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Ohjeissa sanotaan vain, että taulukon rajat koskevat kyselyitä ilman otsikkoa ja että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän; tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:37-41, 143-155; pages/ohjeita-en.md:44-48, 144-156; _posts/2024-12-03-api-throttles-turned-on-en.md:13-20

## mn-24
Answer: Users are told in four ways:
- Deprecation notices go out through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.
- New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups. You can also subscribe to the status page's ATOM feed.

Sources: pages/ohjeita-en.md:82-105

## mn-21
Answer: NOT DOCUMENTED. The terms of service say only that the data is licensed under Creative Commons 4.0 BY, which allows use "even commercially" as long as you credit the source; no price per API call is mentioned.
Sources: pages/kayttoehdot-en.md:12-52

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnuksia; ne neuvovat tunnistautumaan Digitraffic-User-otsikolla, kertovat ettei kelikamerakuvien haku tue Authorization-otsikkoa (pyyntö saa koodin 400), ja mainitsevat käyttäjähallinnan ja API-avaimet vain piilotettuna kehityssuunnitelmana.
Sources: pages/ohjeita.md:37-60, 386-390; _developments/yleinen-digitraffic-user-management.md:1-15

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; they say to identify yourself with the Digitraffic-User header, warn that an Authorization header makes weathercam requests fail with code 400, and list user management and API keys only as a hidden planned development.
Sources: pages/ohjeita-en.md:44-65, 338-342; _developments/yleinen-digitraffic-user-management-en.md:1-15