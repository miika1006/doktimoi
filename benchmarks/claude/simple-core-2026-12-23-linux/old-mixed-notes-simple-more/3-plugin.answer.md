## mn-01
Answer: 5 requests per minute, counted per IP address. Requests over the limit get error code 429. You can make more requests when you send the Digitraffic-User header.
Sources: pages/ohjeita-en.md:137-155; _posts/2024-12-03-api-throttles-turned-on-en.md:1-21

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Kun raja ylittyy, palvelu palauttaa virhekoodin 429. Digitraffic-User-otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-157

## mn-03
Answer: Error code 406. Compression is mandatory on all interfaces except weather camera images. To allow it, send the `Accept-Encoding: gzip` header; most libraries include it automatically.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Vielä kuusi kuukautta, jonka jälkeen se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:67-76; pages/ohjeita-en.md:71-80

## mn-05
Answer: On 31 August 2017 (31.8.2017). The old SOAP interfaces had provided road traffic data for almost 10 years, and their replacement is the new REST APIs.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The capital region (PKS) system shut down on 29.12.2017. These endpoints were affected:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`: stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`: stopped updating.
- `/api/v1/data/fluency-history/{id}`: history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: its PKS free-flow speeds have not updated since 2010 and will not update, but the LAM point data in this endpoint keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The update ran 3.10.2017 from 10:24 to 11:02. Road: DPO-188, TMS (LAM) station data is now also available in Datex II format. Marine: DPO-196, BETA APIs got their own Controller.
Sources: _posts/2017-10-03-release.md:1-28

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat sekä menneet junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-599

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:601-604

## mn-10
Answer: Six subsectors per unit. For comparison, one Sm1, Sm2 or Sm4 unit takes four subsectors, and one IC, P or S carriage takes one.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Arvoon 80 (Tankkeri). Kaikki alkuperäiset arvot 80–89 muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:18-24

## mn-13
Answer: The page size is currently fixed at 500, shown in the `limit` field, but it may change as the amount of data grows. Paging is cursor-based: add `?cursor=<nextCursor>` to get the next page, and when `nextCursor` is null or missing there are no more pages.

To get the whole dataset at once, use the snapshot file, which is generated every minute:
- Append `/all` to the URL, for example `/api/charging-network/v1/locations/statuses/all`.
- Or set `?limit=ALL`. This returns an HTTP 302 redirect to the snapshot endpoint, so calling the snapshot endpoint directly is recommended.

The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:46-110

## mn-14
Answer: /api/port-call/v1/ -rajapintoihin ei tule enää uutta dataa 1.1.2027, ja ne poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer:
- **13.4.2027:** säätietojen v1-rajapinnat (paitsi ennusteiden v1-rajapinnat, jotka poistuvat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa enää 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:1-24; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettiin poistopäiväksi 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17; _posts/2026-08-18-road-datex2-3-7.md:25-33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. SSE-rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-18

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1, yksikkö km/h. Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:50

## mn-19
Answer: Do not put any personal information in it, such as a person's name or email address. It should identify the user party and/or application. The Finnish version adds that you can use a nickname, for example `Junamies/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:44-64; pages/ohjeita.md:47-53

## mn-20
Answer: NOT DOCUMENTED. Ohjeissa on rajat vain kyselyille ilman otsikkoa, ja otsikon kanssa kerrotaan ainoastaan, että kyselyitä voi tehdä "huomattavasti enemmän" ja käyttöä voi jatkaa entiseen tapaan.
Sources: pages/ohjeita.md:37-45, 136-157; _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are listed on the Support → API changes page. New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98; pages/ohjeita.md:82-95; pages/tukikanavat.md:18-21

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they say the data is free to use without a contract, licensed under Creative Commons 4.0 BY, which allows commercial use as long as you credit the source.
Sources: pages/kayttoehdot-en.md:1-14; pages/palvelun-esittely-en.md:43-52

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnuksia; ne neuvovat käyttämään Digitraffic-User-otsikkoa, ja ohjeiden mukaan Authorization-otsikko saa kelikamerapyynnöt epäonnistumaan virhekoodilla 400.
Sources: pages/ohjeita.md:37-60; pages/ohjeita-en.md:338-342

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; they only say that sending an Authorization header makes weathercam requests fail with code 400, and they recommend the Digitraffic-User header to identify your application.
Sources: pages/ohjeita-en.md:44-52, 338-342