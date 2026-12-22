## mn-01
Answer: 5 requests per minute, counted per IP. This limit applies to requests without the Digitraffic-User header. If you go over a limit, the service returns error 429.
Sources: pages/ohjeita-en.md:137-160

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä ilman Digitraffic-User-otsikkoa, ja otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-157

## mn-03
Answer: Error code `406`. Compression is mandatory on all interfaces except weather camera images. You turn it on with the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Kuusi kuukautta. Sen jälkeen vanha versio poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75

## mn-05
Answer: 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years, and since 2014 the data had also been open data.
Sources: _posts/2017-08-31-old-api-eol.md:12-22

## mn-06
Answer: The system shut down on 29.12.2017. After that:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}` history ends on 29.12.
- `/api/v1/data/free-flow-speeds` still exists. Its capital region (PKS) free-flow speeds have not been updated since 2010 and will not be, but its TMS (LAM) point data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The update ran from 10:24 to 11:02. Road (TIE) got DPO-188, which made TMS (LAM) station data available also in DATEX II format. Marine (MERI) got DPO-196, which gave the BETA APIs their own Controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä. Paketteja on kolme: gtfs-all.zip, gtfs-passenger.zip ja gtfs-passenger-stops.zip.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit takes up six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Alkuperäiset arvot 80–89 (tankkeri) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size (`limit`) is currently fixed at 500, but it may change as the amount of data grows. To get the whole dataset, set `limit=ALL` or add `/all` to the URL. The same works for the Datex II endpoints. A `?limit=ALL` request returns an HTTP 302 redirect to the snapshot endpoint, for example `/api/charging-network/v1/locations/statuses/all`. The snapshot is generated every minute, and the docs recommend calling it directly.
Sources: pages/afir-en.md:80-102

## mn-14
Answer: Uutta dataa ei enää tule 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavilla. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen. Varsinainen tuotantokäyttö v2:ssa alkaa 1.1.2027.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer:
- 1.1.2027: Port Call v1 -rajapinnoista (/api/port-call/v1/) ei tule enää uutta dataa.
- 13.4.2027: muut säätietojen v1-rajapinnat (ei ennusteiden v1, jotka poistuvat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat poistuvat.
- 1.7.2027: Port Call v1 -rajapinnat poistuvat käytöstä.
Sources: _posts/2026-10-27-road-deprecated-apis.md:16-24; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettiin poistumispäiväksi 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:23-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-15

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-18

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1, yksikkö km/h. Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not put any personally identifiable information in it, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, e.g. `Trainguy/FoobarApp 1.0`. To be contacted about things like excessive request amounts, sign up your application on the Digitraffic website instead.
Sources: pages/ohjeita-en.md:24-48

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain rajat ilman otsikkoa (esim. yleisraja 60/min, MQTT 5/min) ja sanovat, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän, mutta tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:136-157; pages/ohjeita-en.md:137-160

## mn-24
Answer: Users are told in three ways:
- Notices are given through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.

New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:67-98

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they say the open data is licensed under Creative Commons 4.0 BY, which allows use even commercially as long as you credit the source.
Sources: pages/kayttoehdot-en.md:1-21; pages/rautatieliikenne.md:2798-2805

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei ole OAuth-tunnuksen hakuohjetta. Ne kertovat, että Digitraffic ei tue Authorization-otsikkoa kelikamerakuvien haussa, että tunnistautumiseen käytetään Digitraffic-User-otsikkoa ja että MQTT:tä voi kuunnella anonyymisti.
Sources: pages/ohjeita.md:388-390; pages/afir.md:194-197; _developments/yleinen-digitraffic-user-management-en.md:1-14

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; they say using the Authorization header makes weathercam requests fail with code 400, and they list a planned (hidden-status) "User Management and API keys" development item.
Sources: pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14