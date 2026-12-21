## mn-01
Answer: 5 requests per minute per IP address. The limits in the table apply only to requests sent without the Digitraffic-User header. Exceeding the limit returns error code `429`.
Sources: pages/ohjeita-en.md:139-156; pages/ohjeita.md:136-157

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Taulukon rajoitukset koskevat kyselyitä, joissa Digitraffic-User-otsikko ei ole mukana. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-157

## mn-03
Answer: Error code `406`. Compression is mandatory on all interfaces except weather camera images. To allow it, send the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha rajapinta merkitään vanhentuneeksi, ja sen jälkeen se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-77

## mn-05
Answer: On 31 August 2017 (31.8.2017). The old interfaces had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:12-22

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29.12.2017. These endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- The history in `/api/v1/data/fluency-history/{id}` ends on 29.12.
- `/api/v1/data/free-flow-speeds`: the PKS free-flow speeds have not been updated since 2010 and will not be updated. The LAM station data in this endpoint keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production applications were updated on 3.10.2017 from 10:24 to 11:02.
- Road (TIE): DPO-188, LAM station data is now also available in DATEX II format.
- Marine (MERI): DPO-196, BETA APIs got their own controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit takes up six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Alkuperäiset arvot 80–89 muunnetaan arvoon 80 (Tankkeri).
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size (`limit`) is currently fixed at 500, but it may change as the amount of data grows. Pagination is cursor-based: the next page is fetched with `?cursor=<nextCursor>`. To get the whole dataset, fetch the snapshot file, which is generated every minute:
- Append `/all` to the URL, for example `/api/charging-network/v1/locations/statuses/all`, or
- Set `limit=ALL`. This returns an HTTP 302 redirect to the snapshot endpoint, so using the snapshot endpoint directly is recommended.

The same applies to the DATEX II endpoints.
Sources: pages/afir-en.md:46-110

## mn-14
Answer: 1.1.2027 alkaen /api/port-call/v1/-rajapinnoista ei tule enää uutta dataa, mutta historiatieto on vielä saatavissa. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat seuraavat rajapinnat:
- **13.4.2027:** säätietojen muut v1-rajapinnat (ennusteiden v1-rajapinnat poistuvat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat. Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin poistumispäiväksi ilmoitettiin 20.10.2026, mutta poisto siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:23-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17

## mn-17
Answer: Ei ole. SSE-datan jakelu on päättynyt Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1. LIUKUVA tarkoittaa mittauksia viimeiseltä n minuutilta. Datex II -rajapinnassa keskinopeudet viimeisen viiden minuutin ajalta jaetaan nimillä KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1/2.
Sources: pages/tieliikenne.md:263-268; pages/lam.md:43-53

## mn-19
Answer: Don't send any personal data, such as your name or email address. If you want several applications linked to you, use a nickname instead, for example `Junamies/FoobarApp 1.0`.
Sources: pages/ohjeita.md:47-52

## mn-20
Answer: NOT DOCUMENTED. Dokumenteissa annetaan rajat vain ilman otsikkoa tehdyille kyselyille (esim. yleisrajoitus 60/min, MQTT 5/min) ja todetaan, että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", mutta tarkkaa lukua ei kerrota.
Sources: pages/ohjeita.md:136-157; pages/ohjeita-en.md:139-156

## mn-24
Answer: There are three channels:
- Deprecations are announced through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset` with the planned removal date, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their removal dates are also listed on the separate page Tuki → Rajapintojen muutokset.

New API versions are announced on the website and in the road, marine and rail Google groups.
Sources: pages/ohjeita.md:79-95

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price. They say using the data is free of charge and needs no agreement with Fintraffic, and the CC BY 4.0 licence allows commercial use if the open data terms are followed.
Sources: pages/palvelun-esittely.md:45-51; pages/kayttoehdot.md:12-16

## mn-22
Answer: NOT DOCUMENTED. OAuth-tunnuksista ei kerrota. Dokumentit ohjeistavat käyttämään sovelluksen tunnistamiseen Digitraffic-User-otsikkoa ja kertovat, että Authorization-otsikkoa ei tueta kelikamerakuvien haussa (vastaus on koodi 400).
Sources: pages/ohjeita.md:37-45; pages/ohjeita.md:386-390

## mn-23
Answer: NOT DOCUMENTED. No bearer token process is described. The documents identify users with the Digitraffic-User header and say that an Authorization header makes weathercam requests fail with code 400.
Sources: pages/ohjeita-en.md:338-342; pages/ohjeita.md:37-45