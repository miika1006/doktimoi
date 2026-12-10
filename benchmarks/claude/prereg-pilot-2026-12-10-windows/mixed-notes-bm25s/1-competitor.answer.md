## mn-01
Answer: 5 requests per minute per IP address. This limit applies to requests without the Digitraffic-User header. With the header set you can make more requests.
Sources: pages/ohjeita-en.md:144-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:143-155

## mn-03
Answer: Error code `406`. Compression is mandatory on all interfaces except weather camera images. You enable it with the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha rajapinta merkitään vanhentuneeksi, ja se poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:67-75; pages/ohjeita-en.md:71-80

## mn-05
Answer: On 31.8.2017. They had provided road traffic data for almost 10 years, and since 2014 also as open data. The new REST APIs replaced them.
Sources: _posts/2017-08-31-old-api-eol.md:14-20

## mn-06
Answer: The capital region (PKS) travel time system was shut down on 29.12.2017. These endpoints were affected:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`: data stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`: data stopped updating.
- `/api/v1/data/fluency-history/{id}`: history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: the PKS free-flow speeds have not updated since 2010 and will not update. The LAM points in this endpoint continue to update.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02. Two changes were made:
- Road: DPO-188, LAM station data also in DATEX II format.
- Marine: DPO-196, a separate controller for BETA APIs.
Sources: _posts/2017-10-03-release.md:2,14-24

## mn-08
Answer: Paketti generoidaan päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat sekä menneisyyden junat viimeiseltä seitsemältä päivältä. Englanninkielinen sivu sanoo tulevaisuuden osalta "until the end of next year".
Sources: pages/rautatieliikenne.md:590-596; pages/rautatieliikenne-en.md (GTFS section, snippet "The package is generated daily…")

## mn-09
Answer: Sijaintisyöte gtfs-rt-locations päivitetään 10 sekunnin välein. Muutostiedot gtfs-rt-updates päivitetään minuutin välein; se sisältää muutostiedot, ennusteet, toteumatiedot ja perumiset.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: Six subsectors per Sm5 unit. For comparison, Sm1, Sm2 and Sm4 take four, and IC, P and S carriages take one.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Alkuperäiset arvot 80–89 (tankkeri) muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500. It is shown in the `limit` field and may change in the future. Pagination is cursor-based: pass `?cursor=<nextCursor>` to get the next page.

To get the whole dataset at once, use the snapshot file, which is generated every minute. Either append `/all` to the URL (e.g. `/api/charging-network/v1/locations/statuses/all`) or set `limit=ALL`. A `?limit=ALL` request returns an HTTP 302 redirect to the `/all` snapshot endpoint, so calling `/all` directly is recommended. The same applies to the DATEX II endpoints.
Sources: pages/afir-en.md:93-157

## mn-14
Answer:
- 1.1.2027: /api/port-call/v1/ -rajapintoihin ei enää tule uutta dataa. Historiatieto on edelleen saatavissa.
- 1.7.2027: rajapinnat poistuvat käytöstä.

Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen. Vuonna 2026 v2:ssa on vain pilottiorganisaatioiden dataa.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer:
- 13.4.2027: säätietojen v1-rajapinnat (paitsi ennusteiden v1-rajapinnat, jotka poistuvat jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat.
- 13.4.2027: DATEX II 2.2.3 -rajapinnat.
- 1.1.2027: Port Call v1 -rajapintoihin ei tule enää uutta dataa.
- 1.7.2027: Port Call v1 -rajapinnat poistuvat.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Aiemmin ilmoitettu päivä oli 20.10.2026, mutta poisto siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:22-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026. Se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: Anturi 5122 KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h), "Keskinopeus viimeiseltä viideltä minuutilta". Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:50

## mn-19
Answer: No personally identifiable information, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-38,54-57

## mn-20
Answer: NOT DOCUMENTED. Dokumentit sanovat vain, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän; numeroarvo on annettu ainoastaan otsikottomille kyselyille (esim. yleisrajoitus 60/min).
Sources: pages/ohjeita.md:37-41,143-155; _posts/2024-12-03-api-throttles-turned-on.md:36-40

## mn-24
Answer: There are three channels:
- Deprecation notices are given via the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true`, `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the page Support → API changes.

New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price for commercial use; "Price" appears only as a field in the application sign-up form.
Sources: pages/ilmoita-oma-sovellus-en.md (snippet "- Price"); pages/ohjeita-en.md

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnusta. Ne kertovat, että Authorization-otsikkoa ei tueta kelikamerakuvien haussa (pyyntö saa koodin 400) ja että AFIR-MQTT-viestejä voi kuunnella anonyymisti.
Sources: pages/ohjeita.md:386-390; pages/afir-en.md:237-242

## mn-23
Answer: NOT DOCUMENTED. No bearer-token authentication is described. The documents say that using an Authorization header makes weathercam requests fail with code 400, and that applications identify themselves with the Digitraffic-User header instead.
Sources: pages/ohjeita-en.md:44-48,338-342