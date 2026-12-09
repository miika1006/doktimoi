I found answers to 21 of the 24 questions. The other three (mn-20, mn-22, mn-23) are marked NOT DOCUMENTED, with a note on what the documents say nearby.

## mn-01
Answer: 5 requests per minute per IP address. This limit applies to requests without the Digitraffic-User header; more requests are allowed when the header is set. Going over the limit returns error code 429.
Sources: pages/ohjeita-en.md:138-155

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Rajoitukset koskevat kyselyitä, joissa ei ole Digitraffic-User-otsikkoa; otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:138-155

## mn-03
Answer: Error code `406`. Compression is mandatory on all interfaces except weather camera images. To allow it, send the header `Accept-Encoding: gzip`; most libraries add it automatically.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Vanha rajapintaversio on saatavilla vielä kuusi kuukautta uuden version julkaisun jälkeen, ja sen jälkeen se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:64-75; pages/ohjeita-en.md:70-80

## mn-05
Answer: On 31 August 2017. The old SOAP interfaces had provided road traffic data for almost 10 years, and the new REST interfaces replaced them.
Sources: _posts/2017-08-31-old-api-eol.md:14-22

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29.12.2017.
- These endpoints stopped updating: `/api/v1/data/fluency-current`, `/api/v1/data/fluency-current/{id}`, `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`.
- The history in `/api/v1/data/fluency-history/{id}` ends on 29.12.
- `/api/v1/data/free-flow-speeds` holds PKS free-flow speeds that have not been updated since 2010 and will not be. Its LAM point data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The production update ran on 3.10.2017 from 10:24 to 11:02.
- Road: DPO-188, LAM station data is now also available in Datex II format.
- Marine: DPO-196, BETA interfaces got their own controller.
Sources: _posts/2017-10-03-release.md:1-26

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat sekä menneet junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors. For comparison, IC, P and S carriages take one subsector each, and Sm1, Sm2 and Sm4 units take four.
Sources: pages/pysahdyssektorit-en.md:27-31; pages/pysahdyssektorit.md:31

## mn-11
Answer: Alkuperäiset arvot 80–89 (Tankkeri) muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40; pages/ais-kuvaus-en.md:37

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, as shown in the `limit` field, but it may change as the amount of data grows. Paging is cursor-based: request the next page with `?cursor=<nextCursor>`, and there are no more pages when `nextCursor` is null or missing.

To get the whole dataset at once, either set `limit` to `ALL` or append `/all` to the URL. This fetches a snapshot file that is generated every minute, and the same applies to the Datex II endpoints. A `?limit=ALL` request returns an HTTP 302 redirect to the snapshot endpoint (for example `/api/charging-network/v1/locations/statuses/all`). Using the snapshot endpoint directly is recommended.
Sources: pages/afir-en.md:45-100

## mn-14
Answer: Rajapinnoista /api/port-call/v1/ ei tule enää uutta dataa 1.1.2027 alkaen. Rajapinnat poistuvat käytöstä 1.7.2027.
Sources: _posts/2026-11-13-port-call-v1.md:17-22; _posts/2026-11-13-port-call-v1-en.md:21-22

## mn-15
Answer:
- 13.4.2027: muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa 1.1.2027 jälkeen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24; _posts/2026-11-13-port-call-v1.md:21-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettiin, että tuki loppuu 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Korvaavat rajapinnat ovat DATEX II 3.5- ja 3.7-muodossa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:23-24,75-79; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15-17

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: Anturi 5122 KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h), "Keskinopeus viimeiseltä viideltä minuutilta". Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:50

## mn-19
Answer: Do not put any personal or personally identifiable information (PII) in it, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, for example `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-56; pages/ohjeita.md:46-52

## mn-20
Answer: NOT DOCUMENTED. Ohjeissa sanotaan vain, että taulukon rajat (esim. yleisrajoitus 60/min, MQTT 5/min) koskevat kyselyitä ilman otsikkoa ja että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän". Numeerista rajaa ei anneta.
Sources: pages/ohjeita.md:37-41,138-155; pages/ohjeita-en.md:44-48,144-155

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98; pages/ohjeita.md:77-93

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price. They say using the data is free and needs no contract with Fintraffic, but the licence terms must be followed. The data is under the CC 4.0 BY licence, which allows commercial use as long as the source is credited.
Sources: pages/palvelun-esittely-en.md:48-52; pages/palvelun-esittely.md:45-51; pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. Dokumentaatiossa ei kuvata OAuth-tunnusta tai sen hakemista. Ohjeissa neuvotaan käyttämään Digitraffic-User-otsikkoa ja kerrotaan, ettei Authorization-otsikkoa tueta kelikamerakuvien haussa. Käyttäjähallinta ja API-avaimet on mainittu vain kehitteillä olevana asiana.
Sources: pages/ohjeita.md:37-52,386-390; _developments/yleinen-digitraffic-user-management-en.md:1-14

## mn-23
Answer: NOT DOCUMENTED. The documents do not describe bearer tokens or any authentication for the API. They ask you to identify yourself with the Digitraffic-User header and warn that sending an Authorization header makes weathercam requests fail with code 400. User management and API keys appear only as an item under development.
Sources: pages/ohjeita-en.md:44-56,338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14