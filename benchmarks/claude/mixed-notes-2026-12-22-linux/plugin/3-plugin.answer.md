Four of the 24 questions aren't answered in the docs: mn-20, mn-21, mn-22 and mn-23. Two answers were changed by later notices: DATEX II 2.2.3 removal moved to 13.4.2027 (mn-16), and the docs' own date list ends at 29.12. (mn-06).

## mn-01
Answer: Without the Digitraffic-User header, MQTT allows 5 requests per minute, limited per IP address. You can make more requests when the header is set. If you go over the limit, the service returns error code 429.
Sources: pages/ohjeita-en.md:137-157

## mn-02
Answer: Ilman Digitraffic-User-otsikkoa kelikamerakuviin saa tehdä 60 kyselyä minuutissa IP-osoitetta kohden. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-157

## mn-03
Answer: You get error code 406. Compression is mandatory on all interfaces except weather camera images; send the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Vanha rajapintaversio on saatavilla vielä kuusi kuukautta, jonka jälkeen se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:64-78

## mn-05
Answer: The old SOAP interfaces reached end of life on 31.8.2017. They had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:1-16

## mn-06
Answer: The capital region (PKS) travel time system stopped on 29.12.2017.
- These endpoints stopped updating: `/api/v1/data/fluency-current`, `/api/v1/data/fluency-current/{id}`, `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`.
- The history in `/api/v1/data/fluency-history/{id}` ends on 29.12.
- `/api/v1/data/free-flow-speeds` holds PKS free-flow speeds that have not been updated since 2010 and will not be. Its LAM point data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: Production applications were updated on 3.10.2017 between 10:24 and 11:02.
- Road (TIE): DPO-188 – LAM station data also in Datex II format.
- Marine (MERI): DPO-196 – a separate controller for the BETA interfaces.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: Sijaintisyöte gtfs-rt-locations päivitetään 10 sekunnin välein. Muutostiedot gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot, perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-603

## mn-10
Answer: One Sm5 unit takes up six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Alkuperäiset arvot 80–89 (Tankkeri) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size (`limit`) is currently fixed at 500, but this may change as the amount of data grows. Paging is cursor-based: add `?cursor=<nextCursor>` to get the next page.

To get the whole dataset at once, set `limit=ALL` or append `/all` to the URL; the same applies to the Datex II endpoints. This returns a snapshot file generated every minute. A `?limit=ALL` request gives an HTTP 302 redirect to the snapshot endpoint, for example `/api/charging-network/v1/locations/statuses/all`. Using the snapshot endpoint directly is recommended.
Sources: pages/afir-en.md:48-110

## mn-14
Answer: Port Call v1 -rajapintoihin (/api/port-call/v1/) ei tule enää uutta dataa 1.1.2027 alkaen. Rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa, ja korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: säätietojen v1-rajapinnat (paitsi ennusteiden v1, jotka poistuvat jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat.
- 13.4.2027: DATEX II 2.2.3 -rajapinnat (siirretty alkuperäisestä päivästä 20.10.2026).
- 1.7.2027: Port Call v1 -rajapinnat (/api/port-call/v1/). Uutta dataa niihin ei tule enää 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:16-24; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettiin poistumispäiväksi 20.10.2026, mutta poisto siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026. Se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä. Syynä ovat Väyläviraston järjestelmämuutokset.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-18

## mn-18
Answer: Laskennallinen anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:43-50

## mn-19
Answer: Do not send any personal information (PII), such as a person's name or email address, in the header. If you want to be identified as the owner of several apps, use a nickname, for example `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:36-58

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain rajat ilman otsikkoa (esim. yleisraja 60/min) ja sanovat, että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", mutta tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:39-41,136-155; pages/ohjeita-en.md:137-155

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the page Support → API changes. New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:87-98; pages/ohjeita.md:78-95

## mn-21
Answer: NOT DOCUMENTED. The terms of use say the open data is licensed under Creative Commons 4.0 Attribution, which allows commercial and non-commercial use, but they give no price per API call.
Sources: pages/kayttoehdot.md:13-17

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnusta. Ohjeissa suositellaan Digitraffic-User-otsikkoa, MQTT:tä voi kuunnella anonyymisti, ja englanninkielisten ohjeiden mukaan Authorization-otsikko saa kelikamerakyselyt epäonnistumaan virhekoodilla 400.
Sources: pages/ohjeita.md:24-60; pages/afir.md:194-197; pages/ohjeita-en.md:338-342

## mn-23
Answer: NOT DOCUMENTED. The docs describe no bearer-token authentication. They say that using the Authorization header makes weathercam requests fail with code 400, and they recommend the Digitraffic-User header for identifying your application. User management and API keys appear only as a development item with status "hidden".
Sources: pages/ohjeita-en.md:338-342; pages/ohjeita-en.md:24-58; _developments/yleinen-digitraffic-user-management-en.md:1-14