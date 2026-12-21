## mn-01
Answer: Without the Digitraffic-User header you can make 5 MQTT requests per minute, limited per IP address. Going over the limit returns error code 429. The documents say you can make considerably more requests when the header is set.
Sources: pages/ohjeita.md:136-157, pages/ohjeita-en.md:146-148

## mn-02
Answer: Kelikamerakuviin saa tehdä 60 kyselyä minuutissa ilman Digitraffic-User-otsikkoa, ja rajaus on IP-osoitekohtainen. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän, ja rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-157

## mn-03
Answer: Error code 406. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Kun uusi versio julkaistaan, vanha rajapintaversio merkitään vanhentuneeksi ja on saatavilla vielä kuusi kuukautta, minkä jälkeen se poistetaan palvelusta. Tänä aikana tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-95

## mn-05
Answer: On 31.8.2017 (31 August 2017). The old SOAP interfaces had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:12-22

## mn-06
Answer: The capital region travel time system shut down on 29.12.2017. These endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}` history ended on 29.12.
- `/api/v1/data/free-flow-speeds`: the capital region free-flow speeds had not been updated since 2010 and will not be updated, but the TMS (LAM) point data in this endpoint continues to update.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:12-32

## mn-07
Answer: The update ran 3.10.2017 from 10:24 to 11:02.
- Road: DPO-188, TMS (LAM) station data also in Datex II format.
- Marine: DPO-196, a separate controller for BETA APIs.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5.00. Se sisältää kaikki tulevaisuuden junat sekä menneisyyden junat viimeiseltä seitsemältä päivältä. Paketteja on kolme: gtfs-all.zip, gtfs-passenger.zip ja gtfs-passenger-stops.zip.
Sources: pages/rautatieliikenne.md:590-599

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Alkuperäiset arvot 80–89 (tankkeri) muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, but it may change as the amount of data grows. Pagination is cursor-based, using `?cursor=<nextCursor>`.

To get the whole dataset at once, fetch the snapshot file, which is generated every minute. Either append `/all` to the URL (e.g. `/api/charging-network/v1/locations/statuses/all`) or set `limit=ALL`. A `?limit=ALL` request returns an HTTP 302 redirect to the `/all` snapshot endpoint, so using the snapshot endpoint directly is recommended. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:46-110

## mn-14
Answer: /api/port-call/v1/-rajapintoihin ei tule enää uutta dataa 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer:
- **13.4.2027:** muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat.
- **13.4.2027:** tiepuolen DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa 1.1.2027 jälkeen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:1-27, _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: Poisto on 13.4.2027. Aiemmin ilmoitettu päivä oli 20.10.2026, mutta poisto siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Aiemmat tiedotteet (8.5.2026 ja 18.8.2026) mainitsevat vielä päivän 20.10.2026.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24, _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17, _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkittiin poistuvaksi 27.10.2026. Se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-22

## mn-18
Answer: Anturi 5122 eli KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (yksikkö km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not send any personal information in the header, such as a person's name or email address. The header should identify the user organisation and/or the application, e.g. `TMFG/Liikennetilanne`.
Sources: pages/ohjeita-en.md:54-57, pages/ohjeita.md:39-45

## mn-20
Answer: NOT DOCUMENTED. Dokumenteissa todetaan vain, että taulukon rajat koskevat kyselyitä ilman otsikkoa ja että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän, mutta tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:136-157, pages/ohjeita-en.md:146-148, _posts/2021-03-30-digitraffic-user-header.md:1-20

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are listed on the Support → API changes page. New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:69-98

## mn-21
Answer: NOT DOCUMENTED. The documents do not give a per-call price; the only related data they say is free is the Digitraffic Road Network material, which can be downloaded free of charge as open data.
Sources: pages/tie-ja-katuverkko.md:31, pages/ilmoita-oma-sovellus-en.md:20-30

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnuksen hakemista. Ne kertovat vain, että MQTT-viestejä voi kuunnella anonyymisti (tarvittaessa tunnuksella digitraffic / digitrafficPassword) ja että Authorization-otsikko saa kelikamerapyynnöt epäonnistumaan koodilla 400.
Sources: pages/afir.md:192-197, pages/ohjeita-en.md:338-342

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication. They only say that using the Authorization header makes weathercam requests fail with code 400, and that applications should identify themselves with the Digitraffic-User header.
Sources: pages/ohjeita-en.md:338-342, pages/ohjeita.md:39-45