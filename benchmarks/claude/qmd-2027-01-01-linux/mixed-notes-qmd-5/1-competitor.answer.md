I found answers to 21 of the 24 questions. Three are not in the docs: the request limit with the Digitraffic-User header (mn-20), pricing (mn-21) and OAuth/bearer tokens (mn-22, mn-23). Where two documents give different dates (mn-16 and the 2027 removals in mn-15), the later announcement is used and the earlier date is noted.

## mn-01
Answer: 5 requests per minute, counted per IP address. This limit applies only to requests without the Digitraffic-User header; with the header set you can make more requests.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa Digitraffic-User-otsikkoa ei ole. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Kun raja ylittyy, palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: Error code `406`. Compression is mandatory on all interfaces except weather camera images. To allow it, send `Accept-Encoding: gzip`; most libraries add this header automatically.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi ja se poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75

## mn-05
Answer: On 31 August 2017 (31.8.2017). The old SOAP interfaces had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:14-16

## mn-06
Answer: The capital region (PKS) travel time system was shut down on 29.12.2017. The affected endpoints were:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`: stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`: stopped updating.
- `/api/v1/data/fluency-history/{id}`: history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: its PKS free-flow speeds have not been updated since 2010 and will not be, but its LAM point data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-29

## mn-07
Answer: Production applications were updated on 3.10.2017 between 10:24 and 11:02.
- Road: DPO-188 made LAM station data available in Datex II format as well.
- Marine: DPO-196 gave the BETA interfaces their own Controller.
Sources: _posts/2017-10-03-release.md:1-24

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä. Paketit ovat:
- gtfs-all.zip: kaikki junat
- gtfs-passenger.zip: vain matkustajajunat
- gtfs-passenger-stops.zip: matkustajajunat ja vain pysähdykset, joissa juna oikeasti pysähtyy
Sources: pages/rautatieliikenne.md:589-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein. Molemmat ovat protobuf-muodossa, ja niitä vastaava GTFS-paketti on gtfs-passenger-stops.zip.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: Six subsectors per Sm5 unit. For comparison, Sm1, Sm2 and Sm4 units take four, and IC, P and S carriages take one each.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Tankkeri: alkuperäiset arvot 80–89 muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size (`limit`) is currently fixed at 500, but it may change as the amount of data grows. When `nextCursor` is null or missing, there are no more pages.

To get the whole dataset at once, use the snapshot file, which is generated every minute:
- Append `/all` to the URL, for example `/api/charging-network/v1/locations/statuses/all`, or
- Set `limit=ALL`. This returns an HTTP 302 redirect to the snapshot endpoint, so calling the snapshot endpoint directly is recommended.

The same applies to the Datex II endpoints, for example `/api/charging-network/v1/locations/statuses/datex2-3.6/all`.
Sources: pages/afir-en.md:88-109

## mn-14
Answer:
- 1.1.2027: `/api/port-call/v1/` -rajapinnoista ei tule enää uutta dataa. Historiatieto on edelleen saatavilla.
- 1.7.2027: rajapinnat poistuvat käytöstä.

Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22; _posts/2026-11-13-port-call-v1-en.md:15-22

## mn-15
Answer:
- 13.4.2027: muut säätietojen v1-rajapinnat (ei ennusteiden v1-rajapintoja, jotka poistuivat jo 3.11.2026).
- 13.4.2027: kaikki liikennetiedotteiden v1-rajapinnat.
- 13.4.2027: DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27; _posts/2026-11-13-port-call-v1.md:15-22

## mn-16
Answer: 13.4.2027. Alun perin poistumispäiväksi ilmoitettiin 20.10.2026, mutta 27.10.2026 julkaistu tiedote siirsi poiston samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15-17; _posts/2026-08-18-road-datex2-3-7.md:33; _posts/2026-10-27-road-deprecated-apis.md:23-24

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125 (KESKINOPEUS_5MIN_LIUKUVA_SUUNTA2).
Sources: pages/lam.md:40-50

## mn-19
Answer: Do not put any personal information (PII), such as a person's name or email address, in the header. If you want to be identified as the owner of several apps, use a nickname, for example `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Ohjeiden mukaan otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän" kuin taulukon rajat (yleisraja 60/min), ja tiedotteen mukaan otsikon kanssa käyttöä voi jatkaa entiseen tapaan, mutta tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:136-155; _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer:
- Deprecations are announced through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are also listed on the Support → API changes page.
- New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:67-98

## mn-21
Answer: NOT DOCUMENTED. The documents say the data is free open data (CC 4.0 BY) that needs no contract, even for commercial use, as long as you follow the licence and attribution terms; no per-call price is mentioned.
Sources: pages/palvelun-esittely-en.md:49-51; pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. Dokumentaatio ei kuvaa OAuth-tunnusta; siinä todetaan vain, että Digitraffic ei tue Authorization-otsikkoa kelikamerakuvien haussa (pyyntö palauttaa koodin 400), ja käyttäjää pyydetään tunnistautumaan Digitraffic-User-otsikolla.
Sources: pages/ohjeita.md:37-60, 386-390

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer token or authentication scheme; they only say that using an Authorization header makes weathercam requests fail with code 400, and that clients identify themselves with the Digitraffic-User header.
Sources: pages/ohjeita-en.md:44-57, 338-342