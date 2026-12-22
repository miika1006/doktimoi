## mn-01
Answer: 5 requests per minute per IP address. This limit applies only to requests without the Digitraffic-User header. If you send the header, you can make more requests. Going over the limit returns error code 429.
Sources: pages/ohjeita-en.md:137-156; pages/ohjeita.md:136-155

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: 406. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125; pages/ohjeita.md:116-124

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha rajapinta merkitään vanhentuneeksi ja on saatavilla vielä kuusi kuukautta, minkä jälkeen se poistetaan. Tänä aikana tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75; pages/ohjeita-en.md:67-80

## mn-05
Answer: 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years, and since 2014 also as open data. They were replaced by REST APIs.
Sources: _posts/2017-08-31-old-api-eol.md:1-21

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29.12.2017, and these endpoints were affected:
- `/api/v1/data/fluency-current` stopped updating.
- `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` stopped updating.
- `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}`: its history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: its PKS free-flow speeds have not been updated since 2010 and will not be updated, but its LAM point data continues to update.

An extra production deployment was made on 28.12.2017 at 12:00–13:00 for this change.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-36

## mn-07
Answer: The production update ran from 10:24 to 11:02 and made two changes:
- Road: DPO-188, LAM station data is now also available in Datex II format.
- Marine: DPO-196, BETA interfaces got their own controller.
Sources: _posts/2017-10-03-release.md:1-30

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneet junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:578-611

## mn-09
Answer: Sijaintisyöte (gtfs-rt-locations) päivitetään 10 sekunnin välein. Muutostiedot (gtfs-rt-updates: muutokset, ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:25-31; pages/pysahdyssektorit.md:31

## mn-11
Answer: Tankkerityypit 80–89 muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:20-41; pages/ais-kuvaus-en.md:37

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:20-24

## mn-13
Answer: The page size (`limit`) is currently fixed at 500 and may change in the future. You page through results with `nextCursor`; when it is `null` or missing, there are no more pages.

To get the whole dataset, use the snapshot file, which is generated every minute. You can either set `limit=ALL` or append `/all` to the URL, for example `/api/charging-network/v1/locations/statuses/all`. A request with `?limit=ALL` returns an HTTP 302 redirect to the snapshot endpoint, so calling the snapshot endpoint directly is recommended. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:75-105

## mn-14
Answer: Port Call v1 -rajapinnoista (`/api/port-call/v1/`) ei tule uutta dataa 1.1.2027 alkaen. Ne poistuvat käytöstä 1.7.2027. Historiatieto on sitä ennen vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:10-25

## mn-15
Answer: Vuonna 2027 poistuvat seuraavat rajapinnat:
- **13.4.2027:** säätietojen v1-rajapinnat (paitsi ennusteiden v1-rajapinnat, jotka poistuvat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat. Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:10-30; _posts/2026-11-13-port-call-v1.md:10-25

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettiin 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Korvaavat rajapinnat ovat DATEX II 3.5- ja 3.7-muodossa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:17-24, 70-80; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:10-18

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:10-25

## mn-18
Answer: KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (anturi-id 5122, yksikkö km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:50

## mn-19
Answer: Do not put any personally identifiable information in it, such as a person's name or email address. To be identified as the owner of several apps, use a nickname, for example `Trainguy/FoobarApp 1.0`. If you want to be contacted, for example about excessive request amounts, register your application on the website instead.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Ohjeissa sanotaan vain, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän; lukuarvoja annetaan vain otsikottomille kyselyille (esim. yleisrajoitus 60/min).
Sources: pages/ohjeita.md:136-155; pages/ohjeita-en.md:137-156; _posts/2024-12-03-api-throttles-turned-on-en.md

## mn-24
Answer: Users are told in these ways:
- Deprecations are announced on the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation: true` and `Sunset: <date>`.
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.
- New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98; pages/ohjeita.md:77-95

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price: using the data is free and needs no contract, and the CC 4.0 BY licence allows commercial use if the source is credited.
Sources: pages/palvelun-esittely-en.md:50; pages/palvelun-esittely.md:46-51; pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. OAuth-tunnuksen hakemista ei kuvata; käyttäjähallinta ja API-avaimet mainitaan vain piilotettuna kehityskohteena (DPO-1680), ja käyttäjä tunnistetaan Digitraffic-User-otsikolla.
Sources: _developments/yleinen-digitraffic-user-management.md; pages/ohjeita.md:24-60

## mn-23
Answer: NOT DOCUMENTED. No bearer-token procedure is described; the docs only list user management and API keys as a hidden development item and warn that an Authorization header makes weathercam requests fail with code 400.
Sources: _developments/yleinen-digitraffic-user-management-en.md; pages/ohjeita-en.md:338-342