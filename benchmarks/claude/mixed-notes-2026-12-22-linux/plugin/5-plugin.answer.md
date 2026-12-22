## mn-01
Answer: 5 requests per minute per IP address. This limit applies to requests that do not include the Digitraffic-User header. With the header you can make considerably more requests.
Sources: pages/ohjeita-en.md:137-157

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa Digitraffic-User-otsikkoa ei ole mukana.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: Error code `406`. Compression is mandatory on all interfaces except weather camera images. Enable it with the `Accept-Encoding: gzip` header; most libraries add this header automatically.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha rajapinta merkitään vanhentuneeksi ja poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:64-77

## mn-05
Answer: On 31 August 2017 (31.8.2017). The interfaces had provided road traffic data for almost 10 years, and since 2014 the data had also been available as open data.
Sources: _posts/2017-08-31-old-api-eol.md:1-16

## mn-06
Answer: The system stopped on 29 December 2017. These endpoints stopped updating: `/api/v1/data/fluency-current`, `/api/v1/data/fluency-current/{id}`, `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`. The history in `/api/v1/data/fluency-history/{id}` ends on 29.12. `/api/v1/data/free-flow-speeds` also contains the capital region's free-flow speeds, which have not been updated since 2010 and will not be updated. The LAM point data in that endpoint continues to update.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production applications were updated from 10:24 to 11:02. Road: DPO-188, LAM station data was also made available in DATEX II format. Marine: DPO-196, the BETA interfaces got their own controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5.00. Se sisältää kaikki tulevat junat ja menneet junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivittyy 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivittyy minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Arvolle 80. Alkuperäiset arvot 80–89 muunnetaan arvoksi 80 (Tankkeri).
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, shown in the `limit` field. This may change as the amount of data grows. To get the whole dataset, use the snapshot file, which is generated every minute. Either append `/all` to the URL or set `limit=ALL`. With `?limit=ALL` the service returns an HTTP 302 redirect to the `/all` snapshot endpoint, for example `/api/charging-network/v1/locations/statuses/all`, so calling the snapshot endpoint directly is recommended. The same applies to the DATEX II endpoints. For normal paging, use the `cursor=<nextCursor>` parameter until `nextCursor` is null or missing.
Sources: pages/afir-en.md:48-112

## mn-14
Answer: 1.1.2027 alkaen /api/port-call/v1/ -rajapintoihin ei tule enää uutta dataa. Rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavilla. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Löydetyissä dokumenteissa ainoa vuonna 2027 poistuva rajapinta on Port Call v1 (/api/port-call/v1/). Uutta dataa ei tule 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Rajapintojen muutokset -koontisivun sisältö ei ole dokumenteissa, joten muita mahdollisia poistuvia rajapintoja ei voitu tarkistaa.
Sources: _posts/2026-11-13-port-call-v1.md:13-22; pages/rajapintojen-muutokset-en.md:1-11

## mn-16
Answer: 20.10.2026. Tuki tiepuolen DATEX II 2.2.3 -rajapinnoille loppuu tuolloin. DATEX II 3.5 -rajapinnat pysyvät käytössä.
Sources: _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17; _posts/2026-08-18-road-datex2-3-7.md:27-33

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026. Se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä. Datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (yksikkö km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not send any personal information, such as a person's name or email address. To be identified as the owner of several apps, use a nickname, for example `Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:37-63

## mn-20
Answer: NOT DOCUMENTED. Dokumenteissa on rajat vain kyselyille ilman otsikkoa (esim. yleisrajoitus 60/min, MQTT 5/min); otsikon kanssa kyselyitä voi tehdä ”huomattavasti enemmän”, mutta tarkkaa lukua ei kerrota.
Sources: pages/ohjeita.md:136-155

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset` with the planned removal date, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98

## mn-21
Answer: NOT DOCUMENTED. The documents say using the data is free of charge and needs no agreement with Fintraffic, but users must follow the open data terms of use. No per-call price is given.
Sources: pages/palvelun-esittely.md:45-51

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnusta. Ne neuvovat tunnistamaan sovelluksen Digitraffic-User-otsikolla, ja englanninkielisen ohjeen mukaan Authorization-otsikko saa kelikamerapyynnöt epäonnistumaan koodilla 400.
Sources: pages/ohjeita.md:37-60; pages/ohjeita-en.md:338-342

## mn-23
Answer: NOT DOCUMENTED. The documents do not describe bearer tokens. They only say that applications identify themselves with the Digitraffic-User header and that using an Authorization header makes weathercam requests fail with code 400.
Sources: pages/ohjeita-en.md:37-63; pages/ohjeita-en.md:338-342