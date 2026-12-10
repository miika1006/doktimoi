## mn-01
Answer: 5 requests per minute, counted per IP address. This limit applies to requests without the Digitraffic-User header. With the header you can make more requests.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:143-155

## mn-03
Answer: HTTP `406`. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi ja poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana vanhan rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:67-75

## mn-05
Answer: 31 August 2017 (31.8.2017). The old SOAP interfaces had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:14-16

## mn-06
Answer: The system was shut down on 29.12.2017. These endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}`: history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: the capital region free-flow speeds have not been updated since 2010 and will not be updated, but this endpoint's LAM point data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-29

## mn-07
Answer: The production update ran from 10:24 to 11:02. Changes:
- Road: DPO-188, LAM station data also in DATEX II format.
- Marine: DPO-196, a separate controller for BETA interfaces.
Sources: _posts/2017-10-03-release.md:1-24

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5.00. Se sisältää kaikki tulevaisuuden junat sekä menneet junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: Six subsectors per Sm5 unit.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Arvoon 80. Alkuperäiset arvot 80–89 (tankkeri) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is not stated in the section I read. To get the whole dataset at once, use the snapshot file, which is generated every minute:
- Append `/all` to the URL, e.g. `/api/charging-network/v1/locations/statuses/all`.
- Or set `limit=ALL`. This returns an HTTP 302 redirect to the snapshot endpoint, so using the `/all` URL directly is recommended.

The same applies to the DATEX II endpoints, e.g. `/datex2-3.6/all`.
Sources: pages/afir-en.md:90-110

## mn-14
Answer: 1.1.2027 alkaen /api/port-call/v1/ -rajapinnoista ei tule enää uutta dataa, mutta historiatieto on vielä saatavilla. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer:
- 13.4.2027: muut kuin ennusteiden säätietojen v1-rajapinnat, kaikki liikennetiedotteiden v1-rajapinnat sekä tiepuolen DATEX II 2.2.3 -rajapinnat.
- 1.1.2027: Port Call v1 (/api/port-call/v1/) -rajapintoihin ei tule enää uutta dataa.
- 1.7.2027: Port Call v1 -rajapinnat poistuvat käytöstä.

Ennusteiden v1-rajapinnat poistuivat jo 3.11.2026.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27; _posts/2026-11-13-port-call-v1.md:15-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettiin, että tuki loppuu 20.10.2026, mutta poisto siirrettiin samaan päivään kuin liikennetiedotteiden v1-rajapintojen poisto. DATEX II 3.5 -rajapinnat pysyvät käytössä.
Sources: _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15; _posts/2026-10-27-road-deprecated-apis.md:22-24; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. `/api/sse/v1/measurements` poistuu käytöstä 27.10.2026, siihen ei enää tule uutta dataa eikä korvaavaa tietolähdettä ole.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life-en.md:15-19

## mn-18
Answer: KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (anturi-id 5122), yksikkö km/h. Suunnan 2 vastaava anturi on KESKINOPEUS_5MIN_LIUKUVA_SUUNTA2 (5125).
Sources: pages/lam.md:50

## mn-19
Answer: No personally identifiable information, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-38, 54-57

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän kuin taulukon rajat, ja että otsikon lisäämällä käyttöä voi jatkaa entiseen tapaan. Lukuarvoa ei anneta.
Sources: pages/ohjeita.md:143-155; _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer: Users are told in three ways:
- Deprecation notices are given via the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.

New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98; pages/tukikanavat-en.md:21

## mn-21
Answer: NOT DOCUMENTED. The terms of service say the open data is licensed under Creative Commons 4.0 BY, which allows commercial use as long as the source is credited. No per-call price is mentioned.
Sources: pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei mainita OAuth-tunnuksia. Ne kertovat vain, että sovellus tunnistetaan Digitraffic-User-otsikolla ja että Authorization-otsikkoa ei tueta kelikamerakuvien haussa (pyyntö saa vastauksen 400).
Sources: pages/ohjeita.md:37-52, 386-390

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication. Clients identify themselves with the Digitraffic-User header, and using the Authorization header makes weathercam requests fail with code 400.
Sources: pages/ohjeita-en.md:44-57, 338-342