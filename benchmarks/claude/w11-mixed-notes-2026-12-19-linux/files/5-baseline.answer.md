I answered 21 of the 24 questions from the documents. Three are not documented: mn-20, mn-21 and mn-23. mn-22 is answered as NOT DOCUMENTED too, since it asks the same thing as mn-23.

## mn-01
Answer: 5 requests per minute, counted per IP address. This limit applies to requests without the Digitraffic-User header; you can make more requests with it. Going over the limit returns error code 429.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: Kelikamerakuviin saa tehdä 60 kyselyä minuutissa IP-osoitetta kohden ilman Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: HTTP 406. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kuusi kuukautta uuden version julkaisun jälkeen, minkä jälkeen vanha versio poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75; pages/ohjeita-en.md:67-80

## mn-05
Answer: On 31 August 2017 (31.8.2017). The old SOAP interfaces had provided road traffic data for almost 10 years, and they were replaced by the new REST APIs.
Sources: _posts/2017-08-31-old-api-eol.md:14-20

## mn-06
Answer: The shutdown was on 29.12.2017. These endpoints were affected:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}`: history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: its capital-region (PKS) free-flow speeds had not been updated since 2010 and will not be updated. The endpoint's LAM station data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-29

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02.
- Road: DPO-188, LAM station data is now also available in Datex II format.
- Marine: DPO-196, BETA APIs got their own Controller.
Sources: _posts/2017-10-03-release.md:1-24

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:578-596

## mn-09
Answer: gtfs-rt-locations (sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: Six subsectors per Sm5 unit. For comparison, Sm1, Sm2 and Sm4 units take four, and IC, P and S carriages take one each.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkerin alkuperäiset arvot 80–89 muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500 (shown in the `limit` field) and may change in the future. Follow `nextCursor` to page; when it is null or missing, there are no more pages. To get the whole dataset at once, use the snapshot generated every minute:
- Append `/all` to the URL, for example `/api/charging-network/v1/locations/statuses/all`, or
- Set `limit=ALL`. This returns an HTTP 302 redirect to the `/all` snapshot endpoint.

Using the snapshot endpoint directly is recommended. The same applies to the Datex II endpoints, for example `.../statuses/datex2-3.6/all`.
Sources: pages/afir-en.md:63-110

## mn-14
Answer: /api/port-call/v1/ -rajapintoihin ei tule enää uutta dataa 1.1.2027, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: tiepuolen muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuvat jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat.
- 13.4.2027: DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule enää uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-24; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin poistumispäiväksi ilmoitettiin 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Korvaavat rajapinnat ovat DATEX II 3.5- ja 3.7-muodossa.
Sources: _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15-17; _posts/2026-10-27-road-deprecated-apis.md:22-24,75-79

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa. Jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (anturi-id 5122, yksikkö km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:50

## mn-19
Answer: Do not put any personally identifiable information in it, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, for example `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Dokumenteissa annetaan rajat vain kyselyille ilman otsikkoa (esim. yleisrajoitus 60/min), ja niissä todetaan vain, että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän".
Sources: pages/ohjeita.md:136-155; pages/ohjeita-en.md:137-156

## mn-24
Answer: Deprecation notices are given through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98; pages/ohjeita.md:82-95

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they say the data is licensed under CC 4.0 BY and may be used even commercially with attribution, and that using it is free of charge and needs no agreement with Fintraffic.
Sources: pages/kayttoehdot-en.md:12-14; pages/palvelun-esittely.md:45-51

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnuksia. Niissä kerrotaan vain, että Digitraffic ei tue Authorization-otsikkoa kelikamerakuvien haussa, ja kehityslistalla mainitaan tuleva käyttäjähallinta ja API-avaimet.
Sources: pages/ohjeita.md:386-390; _developments/yleinen-digitraffic-user-management-en.md:1-14

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer token authentication; they say that using an Authorization header makes weathercam requests fail with code 400, and that API keys are only a planned development item (hidden status).
Sources: pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14