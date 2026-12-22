## mn-01
Answer: 5 requests per minute per IP address. That limit applies to requests sent without the Digitraffic-User header. You can make more requests when the header is set.
Sources: pages/ohjeita-en.md:139-156

## mn-02
Answer: Ilman Digitraffic-User-otsikkoa kelikamerakuviin saa tehdä 60 kyselyä minuutissa IP-osoitetta kohden. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita-en.md:139-156, pages/ohjeita.md:145-147

## mn-03
Answer: Error code `406`. Compression is mandatory on all interfaces except weather camera images. You turn it on by sending the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Vanha rajapintaversio on saatavilla vielä kuusi kuukautta sen jälkeen, kun uusi versio on julkaistu ja vanha merkitty vanhentuneeksi. Sen jälkeen vanha versio poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-77

## mn-05
Answer: 31 August 2017 (31.8.2017). The old SOAP interfaces had provided road traffic data for almost 10 years. They were replaced by REST interfaces.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The capital region (PKS) travel time system stopped on 29.12.2017. These endpoints were affected:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`: stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`: stopped updating.
- `/api/v1/data/fluency-history/{id}`: history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: its PKS free-flow speeds have not updated since 2010 and will not update again, but its TMS (LAM) point data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production update ran on 3.10.2017 from 10:24 to 11:02 and had two changes:
- Road (TIE): DPO-188, TMS (LAM) station data is also available in Datex II format.
- Marine (MERI): DPO-196, BETA interfaces got their own controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä. Paketteja on kolme: gtfs-all.zip, gtfs-passenger.zip ja gtfs-passenger-stops.zip.
Sources: pages/rautatieliikenne.md:590-599

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-603

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkerin alkuperäiset arvot 80–89 muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, as shown in the `limit` field. It may change in the future as the amount of data grows. Paging is cursor-based: you pass `?cursor=<nextCursor>` until `nextCursor` is null or missing.

To get the whole dataset at once, use the snapshot file, which is generated every minute. Either append `/all` to the URL (for example `/api/charging-network/v1/locations/statuses/all`) or set `limit=ALL`. A `?limit=ALL` request returns an HTTP 302 redirect to the snapshot endpoint, so calling the endpoint directly is recommended. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:48-110

## mn-14
Answer: Port Call v1 -rajapintoihin (/api/port-call/v1/) ei tule enää uutta dataa 1.1.2027 alkaen. Rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa siihen asti. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: säätietojen v1-rajapinnat (paitsi ennusteiden v1-rajapinnat, jotka poistuvat jo 3.11.2026).
- 13.4.2027: kaikki liikennetiedotteiden v1-rajapinnat.
- 13.4.2027: DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat. Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:1-27, _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Poistoa ilmoitettiin alun perin päivälle 20.10.2026, mutta se siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Tiedotteessa koskee tiepuolen rajapintoja.
Sources: _posts/2026-10-27-road-deprecated-apis.md:20-24, _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (yksikkö km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not send any personal information (PII), such as a person's name or email address. If you want several apps linked to you, use a nickname instead, for example `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:24-60

## mn-20
Answer: NOT DOCUMENTED. Ohjeissa on vain otsikottomien kyselyjen rajat (esim. yleinen raja 60/min/IP) ja todetaan, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän, mutta tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:145-147, pages/ohjeita-en.md:139-156

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the page Support → API changes. New API versions are announced on the site and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:87-98, pages/ohjeita.md:78-95

## mn-21
Answer: NOT DOCUMENTED. The terms of use only say that Fintraffic open data is licensed under Creative Commons 4.0 BY and may be used for both commercial and non-commercial purposes; no per-call price is given.
Sources: pages/kayttoehdot.md:1-16, pages/kayttoehdot.md:53-59

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnuksia. Ne kertovat vain, että Authorization-otsikon käyttö saa kelikamerapyynnöt epäonnistumaan koodilla 400, ja että MQTT:tä voi kuunnella anonyymisti (tarvittaessa tunnuksella digitraffic / digitrafficPassword).
Sources: pages/ohjeita-en.md:338-342, pages/afir.md:194-197

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; they only say that using the Authorization header makes weathercam requests fail with code 400, and that the Digitraffic-User header identifies your application.
Sources: pages/ohjeita-en.md:338-342, pages/ohjeita-en.md:24-60