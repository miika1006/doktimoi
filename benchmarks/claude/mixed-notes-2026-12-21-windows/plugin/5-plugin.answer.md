## mn-01
Answer: 5 requests per minute per IP. This limit applies to requests without the Digitraffic-User header; with the header set you can make more requests. Going over the limit returns error code `429`.
Sources: pages/ohjeita-en.md:139-156

## mn-02
Answer: Kelikamerakuviin saa tehdä 60 kyselyä minuutissa IP-osoitetta kohden ilman Digitraffic-User-otsikkoa. Kun otsikko on mukana, kyselyitä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin `429`.
Sources: pages/ohjeita.md:143-156

## mn-03
Answer: Error code `406`. Compression (`Accept-Encoding: gzip`) is required on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:119-125; pages/ohjeita.md:118-126

## mn-04
Answer: Vanha rajapintaversio on saatavilla vielä kuusi kuukautta sen jälkeen, kun uusi versio on julkaistu ja vanha merkitty vanhentuneeksi. Sen jälkeen vanha versio poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:64-77

## mn-05
Answer: On 31 August 2017. The old SOAP interfaces had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:12-22

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29.12.2017. These endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`: stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`: stopped updating.
- `/api/v1/data/fluency-history/{id}`: history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: its PKS free-flow speeds have not been updated since 2010 and will not be updated, but its LAM point data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:12-32

## mn-07
Answer: The production applications were updated on 3.10.2017 from 10:24 to 11:02.
- Road (TIE): DPO-188, LAM station data also in DATEX II format.
- Marine (MERI): DPO-196, a separate controller for the BETA APIs.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5.00. Se sisältää kaikki tulevaisuuden junat sekä menneet junat viimeiseltä seitsemältä päivältä.

Paketteja on kolme:
- gtfs-all.zip: kaikki junat
- gtfs-passenger.zip: vain matkustajajunat
- gtfs-passenger-stops.zip: matkustajajunat ja vain ne pysähdykset, joissa juna oikeasti pysähtyy
Sources: pages/rautatieliikenne.md:590-599

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkerin alustyypit 80–89 muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-39

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, shown in the `limit` field. It may change in the future as the amount of data grows.

The documents give no way to get the whole dataset in one request. Pagination is cursor-based:
1. Make the first request without a cursor, e.g. `GET /api/charging-network/v1/locations`.
2. Request each next page with `?cursor=<nextCursor-value>`.
3. Stop when `nextCursor` is `null` or missing.
Sources: pages/afir-en.md:46-90

## mn-14
Answer: /api/port-call/v1/ -rajapinnoista ei tule enää uutta dataa 1.1.2027, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen. v2:een tulee vuoden 2026 aikana vain pilottiorganisaatioiden dataa, ja varsinainen tuotantokäyttö alkaa 1.1.2027.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer:
- **13.4.2027:** säätietojen muut v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä tiepuolen DATEX II 2.2.3 -rajapinnat.
- **Port Call v1 (/api/port-call/v1/):** uutta dataa ei tule 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin poistopäiväksi ilmoitettiin 20.10.2026, mutta poisto siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-22

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1, yksikkö km/h. Suunnan 2 vastine on 5125.
Sources: pages/lam.md:48-51

## mn-19
Answer: No personal information, such as a person's name or email address (no PII). To be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:35-38, 54-57

## mn-20
Answer: NOT DOCUMENTED. Dokumenteissa on vain rajat ilman otsikkoa (esim. yleisraja 60/min, MQTT 5/min, kelikamerakuvat 60/min, infra- ja jeti-api 30/min IP:tä kohden) ja maininta, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän, mutta tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:143-156; pages/ohjeita-en.md:139-156

## mn-24
Answer:
- Deprecations are announced through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset` with the deprecation and planned removal date, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are also listed on the Support → API changes page.
- New API versions are announced on the site and in the road, marine and rail Google Groups.
Sources: pages/ohjeita.md:64-95; pages/ohjeita-en.md:97-98

## mn-21
Answer: NOT DOCUMENTED. The documents state no per-call price; they say using the data is free of charge and needs no contract with Fintraffic, but users must follow the open data terms of use (the rail data licence is CC 4.0 BY).
Sources: pages/palvelun-esittely.md:45-51; pages/kayttoehdot.md:53-59

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei mainita OAuth-tunnuksia; ne kertovat vain, että Authorization-otsikkoa ei tueta kelikamerakuvien haussa (se aiheuttaa virheen 400) ja että MQTT-viestejä voi kuunnella anonyymisti.
Sources: pages/ohjeita.md:386-390; pages/afir.md:194-197

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer token or authentication flow; they only say that using the Authorization header makes weathercam requests fail with code 400, and that API use is identified with the Digitraffic-User header.
Sources: pages/ohjeita-en.md:338-342, 22-57