## mn-01
Answer: 5 requests per minute, limited per IP address. This limit applies to requests sent without the Digitraffic-User header; with the header you can make more requests. Requests over the limit get error code 429.
Sources: pages/ohjeita-en.md:139-156; pages/ohjeita.md:138-155

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Kun raja ylittyy, palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:138-155

## mn-03
Answer: Error code `406`. Compression is mandatory on all interfaces except weather camera images. Allow it with the `Accept-Encoding: gzip` header; most libraries add this header automatically.
Sources: pages/ohjeita-en.md:119-125; pages/ohjeita.md:116-122

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi, ja se poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana vanhan rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-80; pages/ohjeita-en.md:69-81

## mn-05
Answer: On 31 August 2017 (31.8.2017). The old SOAP interfaces had provided road traffic data for almost 10 years and were replaced by the new REST interfaces.
Sources: _posts/2017-08-31-old-api-eol.md:12-22

## mn-06
Answer: The system was shut down on 29.12.2017, with these effects:
- These stopped updating: `/api/v1/data/fluency-current`, `/api/v1/data/fluency-current/{id}`, `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`.
- The history in `/api/v1/data/fluency-history/{id}` ends on 29.12.
- In `/api/v1/data/free-flow-speeds`, the capital region free-flow speeds have not been updated since 2010 and will not be updated. Its TMS (LAM) point data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:13-32

## mn-07
Answer: The update ran on 3.10.2017 from 10:24 to 11:02. Changes:
- Road: DPO-188, TMS (LAM) station data also in Datex II format.
- Marine: DPO-196, a separate controller for the BETA interfaces.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5.00. Se sisältää kaikki tulevat junat sekä menneet junat viimeiseltä seitsemältä päivältä. Paketteja on kolme:
- gtfs-all.zip: kaikki junat
- gtfs-passenger.zip: vain matkustajajunat
- gtfs-passenger-stops.zip: matkustajajunat ja vain ne pysähdykset, joissa juna oikeasti pysähtyy
Sources: pages/rautatieliikenne.md:590-599

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: Six subsectors per Sm5 unit. For comparison, Sm1, Sm2 and Sm4 units take four, and IC, P and S carriages take one each.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Arvoksi 80 (Tankkeri). Alkuperäiset arvot 80–89 muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size is currently fixed at 500. The `limit` field in the response shows it, and it may change in the future as the amount of data grows. Paging is cursor-based (`?cursor=<nextCursor>`).

To get the whole dataset at once, use the snapshot (aggregate), which is rebuilt every minute. Either add `/all` to the URL, e.g. `/api/charging-network/v1/locations/statuses/all`, or use `?limit=ALL`. `?limit=ALL` returns an HTTP 302 redirect to the `/all` snapshot, so calling the snapshot URL directly is recommended. The same applies to the Datex II APIs.
Sources: pages/afir.md:45-105

## mn-14
Answer: Uutta dataa ei tule enää 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen. Vuoden 2026 aikana v2:een tulee vain pilottiorganisaatioiden dataa, ja varsinainen tuotantokäyttö alkaa 1.1.2027.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: säätietojen v1-rajapinnat (paitsi ennusteiden v1-rajapinnat, jotka poistuvat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa enää 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-26; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Poistoksi ilmoitettiin aiemmin 20.10.2026, mutta poisto siirtyi samaan päivään kuin liikennetiedotteiden v1-rajapintojen poisto.
Sources: _posts/2026-10-27-road-deprecated-apis.md:22-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-15

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-18

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: No personal information, such as a person's name or email address. To be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:36-42; pages/ohjeita-en.md:54-57

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän kuin taulukon rajat (esim. yleisraja 60/min, MQTT 5/min), mutta tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:39-42; pages/ohjeita.md:138-155

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the page Support → API changes. New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:69-98; pages/ohjeita.md:82-95

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they say using the data is free of charge and needs no contract with Fintraffic, but users must follow the open-data terms of use (CC 4.0 BY attribution).
Sources: pages/palvelun-esittely.md:45-51; pages/kayttoehdot.md:53-59

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnuksia; rajapintoja kutsutaan tunnistamatta Digitraffic-User-otsikon kanssa, ja käyttäjähallinta ja API-avaimet mainitaan vain piilotettuna kehityskohteena.
Sources: _developments/yleinen-digitraffic-user-management.md:1-15; pages/ohjeita.md:22-60

## mn-23
Answer: NOT DOCUMENTED. No bearer-token process is described, and sending an Authorization header actually makes weathercam requests fail with code 400; user management and API keys appear only as a planned development item.
Sources: pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14