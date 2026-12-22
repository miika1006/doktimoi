## mn-01
Answer: 5 requests per minute, counted per IP address. With the Digitraffic-User header set you can make more requests. If you go over the limit, the service returns error code 429.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Taulukon rajoitukset koskevat kyselyitä, joissa Digitraffic-User-otsikkoa ei ole mukana. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-154

## mn-03
Answer: Error code 406. Compression is mandatory on all interfaces except weather camera images. Include the header `Accept-Encoding: gzip`; most libraries add it automatically.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha rajapinta merkitään vanhentuneeksi. Se on saatavilla vielä kuusi kuukautta, minkä jälkeen se poistetaan palvelusta. Tänä aikana vanhan rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:67-75; pages/ohjeita-en.md:70-81

## mn-05
Answer: On 31 August 2017 (31.8.2017). The old interfaces had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:1-16

## mn-06
Answer: When the capital region (PKS) travel time system stopped on 29.12.2017, these endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}`: its history ends on 29.12.

The capital region free-flow speeds in `/api/v1/data/free-flow-speeds` had not been updated since 2010 and will not be updated. The LAM point data in that endpoint keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02.
- Road (TIE): DPO-188, LAM station data also in DATEX II format.
- Marine (MERI): DPO-196, a separate controller for the BETA interfaces.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat sekä menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: Sijaintisyöte gtfs-rt-locations päivittyy 10 sekunnin välein. Muutostiedot gtfs-rt-updates (muutokset, ennusteet, toteumat ja perumiset) päivittyvät minuutin välein. Molemmat ovat protobuf-muodossa, ja niitä vastaava GTFS-paketti on gtfs-passenger-stops.zip.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Arvolle 80 (Tankkeri). Taulukon mukaan tyypit 80–89 muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-39

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500 (the `limit` field). This may change as the amount of data grows. Pagination is cursor-based through `nextCursor` and `?cursor=`.

To get the whole dataset at once, use the snapshot file, which is generated every minute. You can either:
- append `/all` to the URL, or
- set `limit=ALL`, which returns an HTTP 302 redirect to the snapshot endpoint (for example `/api/charging-network/v1/locations/statuses/all`).

Using the snapshot endpoint directly is recommended. The same applies to the DATEX II endpoints.
Sources: pages/afir-en.md:46-107

## mn-14
Answer: Port Call v1 -rajapintoihin (/api/port-call/v1/) ei tule uutta dataa 1.1.2027 alkaen. Rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:13-22

## mn-15
Answer: Vuonna 2027 poistuvat seuraavat rajapinnat:
- **13.4.2027:**
  - säätietojen v1-rajapinnat, paitsi ennusteiden v1-rajapinnat, jotka poistuvat jo 3.11.2026
  - kaikki liikennetiedotteiden v1-rajapinnat
  - DATEX II 2.2.3 -rajapinnat
- **1.7.2027:** Port Call v1 -rajapinnat. Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:1-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettiin, että rajapinnat poistuvat 20.10.2026. Uusimman tiedotteen (27.10.2026) mukaan poisto siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa eli 13.4.2027.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä rajapinta enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-18

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not put any personal data in it, such as your name or email address. If you have several applications that you want linked to you, use a nickname instead, for example `Digitraffic-User: Junamies/FoobarApp 1.0`.
Sources: pages/ohjeita.md:47-52

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain, että taulukon rajat (esim. yleisraja 60/min, MQTT 5/min) koskevat kyselyitä ilman otsikkoa ja että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", mutta tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:39-42, 136-154; pages/ohjeita-en.md:137-156

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are listed on the Support → API changes page. You can subscribe to the status page through an ATOM feed. New API versions are announced on the website and in Google Groups.
Sources: pages/ohjeita-en.md:82-98; pages/tukikanavat-en.md:18-21

## mn-21
Answer: NOT DOCUMENTED. The documents state that using the data is free of charge and needs no agreement with Fintraffic, but users must follow the open data terms of use (CC 4.0 BY). No per-call price is given.
Sources: pages/palvelun-esittely.md:45-51; pages/kayttoehdot.md:53-59

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnusten hakemista. Niissä neuvotaan tunnistautumaan Digitraffic-User-otsikolla, ja Authorization-otsikkoa ei tueta kelikamerakuvien haussa (se aiheuttaa virheen 400). Käyttäjähallinta ja API-avaimet mainitaan vain piilotettuna kehityskohteena.
Sources: pages/ohjeita.md:39-52, 386-390; _developments/yleinen-digitraffic-user-management-en.md:1-14

## mn-23
Answer: NOT DOCUMENTED. The documents do not describe bearer tokens. Applications identify themselves with the Digitraffic-User header, and using an Authorization header makes weathercam requests fail with code 400. User management and API keys appear only as a hidden development item.
Sources: pages/ohjeita-en.md:338-342; pages/ohjeita.md:39-52; _developments/yleinen-digitraffic-user-management-en.md:1-14