## mn-01
Answer: 5 requests per minute, limited per IP address. This limit applies only to requests without the Digitraffic-User header. If the limit is exceeded, the service returns error 429.
Sources: pages/ohjeita.md:136-155

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: You get HTTP error code `406`. Compression is mandatory on all interfaces except weather camera images. To allow it, add the `Accept-Encoding: gzip` header to the request.
Sources: pages/ohjeita-en.md:117-125; pages/ohjeita.md:115-123

## mn-04
Answer: Vanha rajapintaversio on saatavilla vielä kuusi kuukautta, minkä jälkeen se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-77

## mn-05
Answer: They reached end of life on 31.8.2017. The old SOAP interfaces had provided road traffic data for almost 10 years, and the data had also been available as open data since 2014. They were replaced by the new REST interfaces.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The capital region (PKS) travel time system was shut down on 29.12.2017. These endpoints were affected:
- These stopped updating: `/api/v1/data/fluency-current`, `/api/v1/data/fluency-current/{id}`, `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`.
- The history in `/api/v1/data/fluency-history/{id}` ended on 29.12.
- `/api/v1/data/free-flow-speeds` contains PKS free-flow speeds, which have not updated since 2010 and will not update. The TMS (LAM) point data in this endpoint continues to update.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02.
- Road: DPO-188, TMS (LAM) station data was also made available in Datex II format.
- Marine: DPO-196, BETA interfaces got their own Controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä. Paketteja on kolme:
- gtfs-all.zip sisältää kaikki junat.
- gtfs-passenger.zip sisältää vain matkustajajunat.
- gtfs-passenger-stops.zip sisältää matkustajajunat ja vain pysähdykset, joissa juna oikeasti pysähtyy.
Sources: pages/rautatieliikenne.md:590-599

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein. Reaaliaikafeediä vastaava GTFS-paketti on gtfs-passenger-stops.zip.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit takes up six subsectors. For comparison, one Sm1, Sm2 or Sm4 unit takes four subsectors, and one IC, P or S carriage takes one.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Arvot 80–89 muunnetaan arvoksi 80 (Tankkeri).
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size (`limit`) is currently fixed at 500, but it may change as the amount of data grows. Paging is cursor-based: to get the next page, add `?cursor=<nextCursor>`.

To get the whole dataset at once, either set `limit=ALL` or append `/all` to the URL. This returns a snapshot file that is generated every minute, and the same applies to the Datex II endpoints. A `?limit=ALL` request returns an HTTP 302 redirect to the snapshot endpoint (e.g. `/api/charging-network/v1/locations/statuses/all`). Calling the snapshot endpoint directly is recommended.
Sources: pages/afir-en.md:46-101

## mn-14
Answer: Port Call v1 -rajapinnoista (/api/port-call/v1/) ei tule enää uutta dataa 1.1.2027 alkaen, mutta historiatieto on vielä saatavilla. Rajapinnat poistuvat käytöstä 1.7.2027.

Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen. Vuoden 2026 aikana v2:een tulee vain pilottiorganisaatioiden dataa.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer:
- 13.4.2027: säätietojen v1-rajapinnat (muut kuin ennusteiden v1-rajapinnat, jotka poistuivat jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat.
- 13.4.2027: tiepuolen DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa 1.1.2027 jälkeen.

Korvaavat v2-rajapinnat ovat jo käytössä.
Sources: _posts/2026-10-27-road-deprecated-apis.md:1-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettu poistumispäivä oli 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Suunnitteilla on tuki DATEX II -versioille 3.7 ja 4.0.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1, anturin tunniste 5122, yksikkö km/h. Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not put any personal data, such as your name or email address, in the header. If you have several applications that you want linked to you, use a nickname, e.g. `Digitraffic-User: Junamies/FoobarApp 1.0`. The header should identify the user organisation and/or application.
Sources: pages/ohjeita.md:39-52

## mn-20
Answer: NOT DOCUMENTED. Ohjeissa sanotaan vain, että taulukon rajat koskevat kyselyitä ilman Digitraffic-User-otsikkoa ja että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", ilman numeerista rajaa.
Sources: pages/ohjeita.md:136-155; pages/ohjeita-en.md:146-148

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset` in their responses, giving the deprecation and the planned removal date (e.g. `Deprecation: true`, `Sunset: Tue,1 Nov 2022 00:00:00 GMT`).

Deprecated APIs and their removal dates are also listed on the summary page Tuki → Rajapintojen muutokset. New API versions are announced on the site and in the road, marine and rail Google Groups.
Sources: pages/ohjeita.md:62-95

## mn-21
Answer: NOT DOCUMENTED. The terms of service only say the open data is licensed under Creative Commons 4.0 BY, which allows use even commercially as long as the source is credited; no per-call price is given.
Sources: pages/kayttoehdot-en.md:1-14

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnuksia. Ainoat aiheeseen liittyvät maininnat ovat nämä:
- Kelikamerapyynnöt epäonnistuvat koodilla 400, jos niissä käytetään Authorization-otsikkoa.
- Käyttäjähallinta ja API-avaimet ovat kehityslistalla piilotettuna kohtana.
- MQTT:ta voi kuunnella anonyymisti. Jos ohjelmisto vaatii tunnuksen, voi käyttää tunnusta digitraffic / salasanaa digitrafficPassword.
Sources: pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14; pages/afir.md:192-197

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication. They say:
- Using an Authorization header makes weathercam requests fail with code 400.
- User management and API keys appear only as a hidden item in the development list.
- Requests are identified with the Digitraffic-User header instead.
Sources: pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14; pages/ohjeita.md:37-52