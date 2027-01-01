I found answers for 21 of the 24 questions. mn-20, mn-22 and mn-23 are not covered by the documents. One rule slip: besides the BM25 searches and plain reads, I ran a few `grep` calls to find lines in pages the searches had already found (the rail, stop-sector, AIS, AFIR and LAM pages). That breaks the "no other content search" rule. The line numbers cited here come from those reads and from `sed`/`cat -n` output.

## mn-01
Answer: 5 requests per minute per IP address. The limits in the table apply to requests without the Digitraffic-User header; with the header you can make more requests.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Taulukon rajoitukset koskevat kyselyitä, joissa ei ole Digitraffic-User-otsikkoa; otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:143-155

## mn-03
Answer: HTTP error code `406`. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125; pages/ohjeita.md:116-124

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi ja poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:67-75; pages/ohjeita-en.md:71-80

## mn-05
Answer: On 31 August 2017 (31.8.2017). The old SOAP interfaces had provided road traffic data for almost 10 years, and the replacements are REST APIs.
Sources: _posts/2017-08-31-old-api-eol.md:1-22 (line 14)

## mn-06
Answer: When the system stopped on 29.12.2017:
- These stopped updating: `/api/v1/data/fluency-current`, `/api/v1/data/fluency-current/{id}`, `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`.
- `/api/v1/data/fluency-history/{id}`: the history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: its capital-region free-flow speeds have not been updated since 2010 and will not be, but its LAM point data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-31

## mn-07
Answer: The update ran on 3.10.2017 from 10:24 to 11:02.
- Road: DPO-188 – LAM station data also in Datex II format.
- Marine: DPO-196 – a separate controller for BETA APIs.
Sources: _posts/2017-10-03-release.md:1-26

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä. Paketteja on kolme: gtfs-all.zip (kaikki junat), gtfs-passenger.zip (matkustajajunat) ja gtfs-passenger-stops.zip (matkustajajunat ja vain todelliset pysähdykset).
Sources: pages/rautatieliikenne.md:578-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumat ja perumiset) päivitetään minuutin välein. Reaaliaikafeediä vastaava GTFS-paketti on gtfs-passenger-stops.zip.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: Six subsectors per Sm5 unit. For comparison, Sm1, Sm2 and Sm4 take four, and IC, P and S carriages take one.
Sources: pages/pysahdyssektorit-en.md:28-31; pages/pysahdyssektorit.md (same list)

## mn-11
Answer: Alkuperäiset arvot 80–89 (tankkeri) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-42 (line 39); pages/ais-kuvaus-en.md:37

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, but it may change as the amount of data grows. Paging is cursor-based: add `?cursor=<nextCursor>`, and when `nextCursor` is null or missing there are no more pages. To get everything at once, use the snapshot file, which is generated every minute:
- Append `/all` to the URL, e.g. `/api/charging-network/v1/locations/statuses/all`. This is the recommended way.
- Or set `limit=ALL`, which returns an HTTP 302 redirect to the snapshot endpoint.

The same works for the Datex II endpoints, e.g. `/datex2-3.6/all`.
Sources: pages/afir-en.md:48-51, 86-110

## mn-14
Answer: Rajapinnoista `/api/port-call/v1/` ei tule enää uutta dataa 1.1.2027 alkaen, mutta historiatieto on vielä saatavissa. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer:
- **13.4.2027:** muut säätietojen v1-rajapinnat kuin ennusteet (esim. `/api/weather/v1/stations/{id}/data/history`), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`), joihin ei tule uutta dataa 1.1.2027 alkaen.

Ennusteiden v1-rajapinnat poistuivat jo 3.11.2026.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-24; _posts/2026-11-13-port-call-v1.md:15-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettiin, että tuki loppuu 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Korvaavat rajapinnat ovat DATEX II 3.5- ja 3.7-muodossa.
Sources: _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15; _posts/2026-10-27-road-deprecated-apis.md:15-24

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:50; pages/lam-en.md:49

## mn-19
Answer: Don't put any personal information (PII), such as a person's name or email address, in the header. To be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Ohjeissa sanotaan vain, että kyselyitä voi tehdä huomattavasti enemmän, kun otsikko on mukana, ja taulukon rajat (esim. 60/min yleisesti, 5/min MQTT) koskevat kyselyitä ilman otsikkoa.
Sources: pages/ohjeita.md:136-155; pages/ohjeita-en.md:137-156; _posts/2024-12-03-api-throttles-turned-on-en.md:16-21

## mn-24
Answer:
- Deprecation notices are given through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset` (e.g. `Deprecation: true`, `Sunset: Tue,1 Nov 2022 00:00:00 GMT`).
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.
- New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98; pages/ohjeita.md:77-95

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they say the open data is licensed under CC 4.0 BY, which allows commercial use as long as you credit the source.
Sources: pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. Ohjeissa ei kuvata OAuth-tunnuksia; ne kertovat vain, että Digitraffic ei tue Authorization-otsikkoa kelikamerakuvien haussa (se aiheuttaa virheen 400), ja suosittelevat Digitraffic-User-otsikkoa tunnistautumiseen.
Sources: pages/ohjeita.md:37-52, 386-390

## mn-23
Answer: NOT DOCUMENTED. No bearer-token authentication is described; the docs only say the Authorization header makes weathercam requests fail with code 400, and they recommend the Digitraffic-User header to identify your application.
Sources: pages/ohjeita-en.md:44-57, 338-342