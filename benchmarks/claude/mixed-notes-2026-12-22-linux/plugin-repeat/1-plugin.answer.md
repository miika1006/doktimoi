## mn-01
Answer: Without the Digitraffic-User header, MQTT allows at most 5 requests per minute, counted per IP address. With the header set, you can make more requests.
Sources: pages/ohjeita-en.md:137-157

## mn-02
Answer: Kelikamerakuviin saa tehdä enintään 60 kyselyä minuutissa ilman Digitraffic-User-otsikkoa, ja raja lasketaan IP-osoitteen mukaan. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: The service returns error code `406`. Compression is mandatory on all interfaces except weather camera images. To allow it, send the `Accept-Encoding: gzip` header; most libraries add this header automatically.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Kun uusi versio julkaistaan, vanha rajapintaversio merkitään vanhentuneeksi ja se on saatavilla vielä kuusi kuukautta. Sen jälkeen se poistetaan palvelusta. Kuuden kuukauden aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-77

## mn-05
Answer: The old SOAP interfaces reached end of life on 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years, and since 2014 the data had also been available as open data.
Sources: _posts/2017-08-31-old-api-eol.md:1-16

## mn-06
Answer: The capital region (PKS) travel time system stopped on 29 December 2017. After that:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}` history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: the capital region free-flow speeds had not been updated since 2010 and will not be updated. The endpoint's TMS (LAM) station data continues to update.

An extra production installation was done on 28.12.2017 at 12:00–13:00.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02. There were two changes:
- Road: DPO-188 – TMS (LAM) station data is also available in DATEX II format.
- Marine: DPO-196 – BETA interfaces got their own controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: GTFS-paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat sekä menneisyyden junat viimeiseltä seitsemältä päivältä. Paketteja on kolme:
- gtfs-all.zip sisältää kaikki junat.
- gtfs-passenger.zip sisältää matkustajajunat.
- gtfs-passenger-stops.zip sisältää matkustajajunat ja vain ne pysähdykset, joissa juna oikeasti pysähtyy.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein. Reaaliaikafeediä vastaava GTFS-paketti on gtfs-passenger-stops.zip.
Sources: pages/rautatieliikenne.md:601-604

## mn-10
Answer: One Sm5 unit takes up six subsectors. For comparison, an Sm1, Sm2 or Sm4 unit takes four, and an IC, P or S carriage takes one.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkerin alkuperäiset arvot 80–89 muunnetaan arvoksi 80 (Tankkeri).
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, as shown in the response's `limit` field. This may change in the future as the amount of data grows. Paging is cursor-based: to get the next page, add `?cursor=<nextCursor>`.

To get the whole dataset at once, use the snapshots, which are generated every minute. Either add `/all` to the URL (e.g. `/api/charging-network/v1/locations/statuses/all`) or set `limit=ALL`. A `?limit=ALL` request returns an HTTP 302 redirect to the `/all` snapshot endpoint, so using the `/all` address directly is recommended. The same applies to the DATEX II APIs (e.g. `.../statuses/datex2-3.6/all`).
Sources: pages/afir.md:46-107

## mn-14
Answer: /api/port-call/v1/-rajapinnoista ei tule enää uutta dataa 1.1.2027 alkaen. Rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa, ja korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat seuraavat rajapinnat:
- **13.4.2027:** säätietojen muut v1-rajapinnat ja kaikki liikennetiedotteiden v1-rajapinnat. Korvaavat v2-rajapinnat ovat jo käytössä.
- **13.4.2027:** DATEX II 2.2.3 -rajapinnat. Ne oli alun perin ilmoitettu poistuviksi 20.10.2026.
- **1.7.2027:** Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa enää 1.1.2027 alkaen.

Ennusteiden v1-rajapinnat poistuvat jo 3.11.2026, eli ne eivät kuulu vuoden 2027 poistoihin.
Sources: _posts/2026-10-27-road-deprecated-apis.md:14-25; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: DATEX II 2.2.3 -rajapinnat poistuvat 13.4.2027. Alun perin poistumispäiväksi ilmoitettiin 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-25; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026. Se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä. Datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-18

## mn-18
Answer: Anturi on KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1, tunniste 5122, yksikkö km/h. Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:43-50

## mn-19
Answer: Do not put any personal information (PII) in the header, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, e.g. `Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain, että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän" kuin taulukon rajat ilman otsikkoa (esim. yleisrajoitus 60/min/IP), mutta tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:136-155; pages/ohjeita-en.md:137-157

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the page Support → API changes. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:69-98; pages/ohjeita.md:82-95

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price or commercial pricing. They only describe free usage limits per IP and the Digitraffic-User header; "Price" appears only as a field when you register your own application.
Sources: pages/ohjeita-en.md:137-157; pages/ilmoita-oma-sovellus-en.md:18-28

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnusta. Tunnistautumiseen suositellaan Digitraffic-User-otsikkoa, ja "User Management and API keys" mainitaan vain kehityskohteena (tila hidden).
Sources: pages/ohjeita.md:39-60; _developments/yleinen-digitraffic-user-management-en.md:1-14

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer token. The API is used with the Digitraffic-User header, and using an Authorization header makes weathercam requests fail with code 400. API keys are mentioned only as a development item (status hidden).
Sources: pages/ohjeita-en.md:22-57, 338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14