## mn-01
Answer: 5 requests per minute, counted per IP address. This limit applies to requests sent without the Digitraffic-User header. If you set the header, you can make more requests, but the documents do not give that higher number. If you go over the limit, the service returns error 429.
Sources: pages/ohjeita-en.md:137-157

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kelikamerakuvien kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-157

## mn-03
Answer: Error code 406. Compression is mandatory on all interfaces except weather camera images. To allow it, send the header `Accept-Encoding: gzip`.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Vanha rajapintaversio on saatavilla vielä kuusi kuukautta, minkä jälkeen se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75

## mn-05
Answer: They reached end of life on 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years. The documents point users to the new REST APIs instead.
Sources: _posts/2017-08-31-old-api-eol.md:12-22

## mn-06
Answer: The capital region (PKS) travel time system stopped operating on 29.12.2017. After that:
- These endpoints stopped updating: `/api/v1/data/fluency-current`, `/api/v1/data/fluency-current/{id}`, `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`.
- `/api/v1/data/fluency-history/{id}`: the history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: the PKS free-flow speeds have not been updated since 2010 and will not be updated. The LAM points in this endpoint continue to update.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02. The changes were:
- Road (TIE): DPO-188, LAM station data is now also available in Datex II format.
- Marine (MERI): DPO-196, BETA APIs got their own Controller.

The railway page also lists train data in GTFS format as a feature implemented on 03.10.2017.
Sources: _posts/2017-10-03-release.md:1-31; pages/rautatieliikenne.md:221-222

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä. Paketteja on kolme:
- gtfs-all.zip: kaikki junat
- gtfs-passenger.zip: matkustajajunat
- gtfs-passenger-stops.zip: matkustajajunat ja vain pysähdykset, joissa juna oikeasti pysähtyy
Sources: pages/rautatieliikenne.md:590-599

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:599-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Tankkerit (alkuperäiset arvot 80–89) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size (`limit`) is currently fixed at 500, but it may change as the amount of data grows. To get the whole dataset at once, set `limit=ALL` or append `/all` to the URL; this also works for the Datex II endpoints. Either way you get a snapshot file that is generated every minute.

A request with `?limit=ALL` returns an HTTP 302 redirect to the snapshot endpoint, e.g. `/api/charging-network/v1/locations/statuses/all`. The documents recommend calling the snapshot endpoint directly.
Sources: pages/afir-en.md:80-100

## mn-14
Answer: Uutta dataa ei tule enää 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen. V2:n varsinainen tuotantokäyttö alkaa 1.1.2027.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- **13.4.2027:**
  - säätietojen v1-rajapinnat (paitsi ennusteiden v1-rajapinnat, jotka poistuivat jo 3.11.2026)
  - kaikki liikennetiedotteiden v1-rajapinnat
  - tiepuolen DATEX II 2.2.3 -rajapinnat (poisto siirretty päivästä 20.10.2026)
- **Port Call v1 (`/api/port-call/v1/`):** uutta dataa ei tule 1.1.2027 alkaen, ja rajapinnat poistuvat 1.7.2027.
Sources: _posts/2026-10-27-road-deprecated-apis.md:14-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin poistopäiväksi ilmoitettiin 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. DATEX II 3.5 -rajapinnat pysyvät käytössä.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-18

## mn-18
Answer: Anturi KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1, tunniste 5122, yksikkö km/h. Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not put any personal information (PII) in the header, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, e.g. `Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:37-57

## mn-20
Answer: NOT DOCUMENTED. Dokumenttien mukaan otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän, mutta lukuarvoa ei kerrota; taulukon rajat (esim. yleisraja 60/min, MQTT 5/min) koskevat vain kyselyitä ilman otsikkoa.
Sources: pages/ohjeita.md:39-45, 136-157

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` (e.g. `true`) and `Sunset` (the planned removal date). Deprecated APIs and their sunset dates are also listed on the page Support → API changes. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:67-98

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they say using the data is free of charge and needs no agreement with Fintraffic, but users must follow the open data terms (CC 4.0 BY license).
Sources: pages/palvelun-esittely.md:45-51; pages/kayttoehdot.md:53-59; pages/rautatieliikenne.md:2798-2805

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnusta; kyselyt tunnistetaan vapaaehtoisella Digitraffic-User-otsikolla, käyttäjähallinta ja API-avaimet on vain kehitysaihe (tila "piilotettu"), ja MQTT:ta voi kuunnella anonyymisti.
Sources: pages/ohjeita.md:39-45; _developments/yleinen-digitraffic-user-management.md:1-15; pages/afir.md:194-197

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer token; they recommend only the Digitraffic-User header and warn that an Authorization header makes weathercam requests fail with error 400.
Sources: pages/ohjeita-en.md:24-57, 338-342; _developments/yleinen-digitraffic-user-management.md:1-15