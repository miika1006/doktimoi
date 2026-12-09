I found answers to 21 of the 24 questions. Questions mn-20, mn-21/22/23 (price and tokens) are partly or fully not documented.

## mn-01
Answer: 5 requests per minute per IP address. This limit applies to requests without the Digitraffic-User header; you can make more when the header is set.
Sources: pages/ohjeita-en.md:144-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden ilman Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:143-155

## mn-03
Answer: Error code 406. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kuusi kuukautta, minkä jälkeen vanha versio poistetaan palvelusta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi. Tänä aikana vanhan rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:67-75

## mn-05
Answer: 31 August 2017. The old SOAP interfaces had provided road traffic data for almost 10 years, and the data had been open data since 2014. They were replaced by the new REST APIs.
Sources: _posts/2017-08-31-old-api-eol.md:14-22

## mn-06
Answer: The capital region (PKS) system shut down on 29 December 2017:
- These stopped updating: `/api/v1/data/fluency-current`, `/api/v1/data/fluency-current/{id}`, `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`.
- The history in `/api/v1/data/fluency-history/{id}` ends on 29 December.
- `/api/v1/data/free-flow-speeds`: the PKS free-flow speeds there have not updated since 2010 and will not update again. The TMS (LAM) station data in that endpoint keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The update ran from 10:24 to 11:02.
- Road: DPO-188, TMS (LAM) station data also made available in Datex II format.
- Marine: DPO-196, a separate controller for BETA APIs.

The rail changelog also lists train data in GTFS format for 03.10.2017.
Sources: _posts/2017-10-03-release.md:1-26; pages/rautatieliikenne.md:220-221

## mn-08
Answer: Paketti generoidaan päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:563-588

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:590-596

## mn-10
Answer: One Sm5 unit takes up six subsectors.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Arvoon 80. Alkuperäiset arvot 80–89 (tankkeri) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500 (the `limit` field), but it may change as the amount of data grows. Paging uses a cursor: pass `?cursor=<nextCursor>` to get the next page. A `null` or missing `nextCursor` means there are no more pages.

To get the whole dataset at once, use the snapshot file, which is generated every minute. Either append `/all` to the URL or set `limit=ALL`. `?limit=ALL` returns an HTTP 302 redirect to the snapshot endpoint (for example `/api/charging-network/v1/locations/statuses/all`), so calling the snapshot endpoint directly is recommended. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:46-110

## mn-14
Answer: Uutta dataa ei tule enää 1.1.2027 alkaen, ja rajapinnat (`/api/port-call/v1/`) poistuvat käytöstä 1.7.2027. Historiatieto on saatavilla siihen asti. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen. Vuonna 2026 v2:ssa on vain pilottiorganisaatioiden dataa.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer:
- Port Call v1 (`/api/port-call/v1/`): uutta dataa ei tule 1.1.2027 jälkeen, ja rajapinnat poistuvat 1.7.2027.
- 13.4.2027 poistuvat:
  - muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026)
  - kaikki liikennetiedotteiden v1-rajapinnat
  - DATEX II 2.2.3 -rajapinnat.
Sources: _posts/2026-11-13-port-call-v1.md:19-22; _posts/2026-10-27-road-deprecated-apis.md:18-24

## mn-16
Answer: 13.4.2027. Aiemmin ilmoitettu päivä oli 20.10.2026, mutta poisto siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Korvaavat rajapinnat ovat DATEX II 3.5- ja 3.7-muodossa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:23-24, 75-79; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026. Se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä. Syynä ovat Väyläviraston järjestelmämuutokset.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam-en.md:42-51

## mn-19
Answer: No personal information (PII), such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, for example `Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Ohjeiden mukaan taulukon rajat koskevat vain kyselyitä ilman otsikkoa, ja otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", mutta tarkkaa lukua ei kerrota.
Sources: pages/ohjeita.md:143-155; _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer:
- Deprecations are announced through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are also listed on the Support → API changes page.
- New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98

## mn-21
Answer: NOT DOCUMENTED. The terms of use say the data is licensed under CC BY 4.0 and may be used for both commercial and non-commercial purposes with attribution; no price per call is mentioned.
Sources: pages/kayttoehdot.md:14-59

## mn-22
Answer: NOT DOCUMENTED. Dokumentaatio ei kuvaa OAuth-tunnuksia. Ohjeissa pyydetään tunnistautumaan Digitraffic-User-otsikolla, ja niiden mukaan Digitraffic ei tue Authorization-otsikkoa kelikamerakuvien haussa (pyyntö saa vastauksen 400).
Sources: pages/ohjeita.md:37-52, 386-390

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication. Apps identify themselves with the Digitraffic-User header, and sending an Authorization header makes weathercam requests fail with code 400.
Sources: pages/ohjeita-en.md:44-57, 338-342