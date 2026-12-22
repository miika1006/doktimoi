## mn-01
Answer: 5 requests per minute, limited per IP address. This limit only applies to requests without the Digitraffic-User header. With the header you can make considerably more requests.
Sources: pages/ohjeita.md:136-157

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee vain kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Kelikamerakuvissa pakkausta ei vaadita.
Sources: pages/ohjeita.md:136-157; pages/ohjeita.md:117-121

## mn-03
Answer: You get HTTP error code `406`. Compression is mandatory on all interfaces except weather camera images. To allow it, send the `Accept-Encoding: gzip` header; most libraries add it automatically.
Sources: pages/ohjeita-en.md:119-125; pages/ohjeita.md:117-124

## mn-04
Answer: Vanha rajapintaversio on saatavilla vielä kuusi kuukautta uuden version julkaisun jälkeen, ja sitten se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:67-76

## mn-05
Answer: 31 August 2017 (31.8.2017). The old SOAP interfaces had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:1-16

## mn-06
Answer: The capital region (PKS) travel time system stopped on 29.12.2017. These endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}`: the history ends on 29.12.

`/api/v1/data/free-flow-speeds` also contains PKS free-flow speeds. These have not updated since 2010 and will not update in future, but the endpoint's LAM station data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The update ran on 3.10.2017 from 10:24 to 11:02 and had two changes:
- Road: DPO-188, LAM station data was also made available in DATEX II format.
- Marine: DPO-196, BETA APIs got their own Controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä. Paketteja on kolme:
- gtfs-all.zip sisältää kaikki junat.
- gtfs-passenger.zip sisältää vain matkustajajunat.
- gtfs-passenger-stops.zip sisältää matkustajajunat ja vain ne pysähdykset, joissa juna oikeasti pysähtyy.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivittyy 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivittyy minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit takes up six subsectors. For comparison, Sm1, Sm2 and Sm4 units take four, and one IC, P or S carriage takes one.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Tankkerin tyyppikoodit 80–89 muunnetaan arvoon 80 (Tankkeri).
Sources: pages/ais-kuvaus.md:26-39

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500 (the `limit` field), but it may change as the amount of data grows. Pagination is cursor-based with `?cursor=<nextCursor>`.

To get the whole dataset at once, use the snapshot file, which is generated every minute. Either append `/all` to the URL (e.g. `/api/charging-network/v1/locations/statuses/all`) or set `?limit=ALL`. A `?limit=ALL` request returns an HTTP 302 redirect to the `/all` snapshot endpoint, so calling the snapshot endpoint directly is recommended. The same applies to the DATEX II endpoints.
Sources: pages/afir-en.md:48-115

## mn-14
Answer: Port Call v1 -rajapintoihin (`/api/port-call/v1/`) ei tule enää uutta dataa 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen. Vuoden 2026 aikana v2:een tulee vain pilottiorganisaatioiden dataa, ja varsinainen tuotantokäyttö alkaa 1.1.2027.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuvat jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat.
- 13.4.2027: DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:1-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin poistopäiväksi ilmoitettiin 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:20-27; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-15; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not put personal information (PII), such as a person's name or email address, in the header. If you want several apps linked to you, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-60

## mn-20
Answer: NOT DOCUMENTED. Dokumenteissa on minuuttirajat vain kyselyille ilman Digitraffic-User-otsikkoa (esim. yleisrajoitus 60/min, MQTT 5/min, infra- ja jeti-api 30/min). Otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", mutta tarkkaa lukua ei kerrota.
Sources: pages/ohjeita.md:136-157; pages/ohjeita.md:39-42

## mn-24
Answer: Users are told in these ways:
- Deprecations are announced through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset` in their responses, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their removal dates are also listed on the page Tuki → Rajapintojen muutokset.
- New API versions are announced on the website and in the road, marine and rail Google Groups.
- You can subscribe to status updates via ATOM.
Sources: pages/ohjeita.md:78-102

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they only say that the Digitraffic Road Network datasets are open data that can be downloaded free of charge.
Sources: pages/tie-ja-katuverkko-en.md:30; pages/ohjeita.md:22-160

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnuksia. Ohjeiden mukaan sovellus tunnistetaan Digitraffic-User-otsikolla, ja MQTT-viestejä voi kuunnella anonyymisti. Jos MQTT-ohjelmisto vaatii tunnuksen, voi käyttää tunnusta digitraffic ja salasanaa digitrafficPassword.
Sources: pages/ohjeita.md:22-60; pages/afir.md:194-197

## mn-23
Answer: NOT DOCUMENTED. The documents do not describe bearer tokens. They only say that weathercam requests sent with an Authorization header fail with code 400, and that applications identify themselves with the Digitraffic-User header.
Sources: pages/ohjeita-en.md:338-342; pages/ohjeita-en.md:22-60