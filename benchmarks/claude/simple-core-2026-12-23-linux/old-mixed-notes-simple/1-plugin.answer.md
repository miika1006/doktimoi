## mn-01
Answer: 5 requests per minute, counted per IP address. This limit applies only to requests without the Digitraffic-User header. With the header set you can make more requests. Going over the limit returns error code 429.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-156

## mn-03
Answer: Error code 406. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Vielä kuusi kuukautta, minkä jälkeen se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virhekorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:67-73; pages/ohjeita-en.md:71-80

## mn-05
Answer: 31 August 2017 (31.8.2017). The old SOAP interfaces had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29.12.2017. These endpoints were affected:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`: data stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`: data stopped updating.
- `/api/v1/data/fluency-history/{id}`: history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: its PKS free-flow speeds had not updated since 2010 and will not update. Its LAM (traffic measurement) point data keeps updating.

Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02. There were two changes:
- Road: DPO-188, LAM station data was also made available in Datex II format.
- Marine: DPO-196, the BETA interfaces got their own controller.

Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat sekä menneisyyden junat viimeiseltä seitsemältä päivältä. Paketteja on kolme:
- gtfs-all.zip sisältää kaikki junat.
- gtfs-passenger.zip sisältää vain matkustajajunat.
- gtfs-passenger-stops.zip sisältää matkustajajunat ja vain ne pysähdykset, joissa juna oikeasti pysähtyy.

Sources: pages/rautatieliikenne.md:590-599

## mn-09
Answer: Sijaintisyöte gtfs-rt-locations päivitetään 10 sekunnin välein. Muutostiedot gtfs-rt-updates päivitetään minuutin välein; se sisältää muutostiedot, ennusteet, toteumatiedot ja perumiset.
Sources: pages/rautatieliikenne.md:601-604

## mn-10
Answer: Six subsectors per Sm5 unit.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Arvoon 80 (Tankkeri). Alkuperäiset arvot 80–89 muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, shown in the `limit` field. The documents say it may change in the future as the amount of data grows. Paging is cursor-based: you pass `?cursor=<nextCursor>`, and when `nextCursor` is null or missing there are no more pages.

To get the whole dataset at once, fetch the snapshot, which is generated every minute. There are two ways:
- Add `/all` to the URL, for example `/api/charging-network/v1/locations/statuses/all`. This is the recommended way.
- Set `limit=ALL`. This returns an HTTP 302 redirect to the snapshot endpoint.

The same works for the Datex II endpoints, for example `/datex2-3.6/all`.
Sources: pages/afir-en.md:46-110

## mn-14
Answer: /api/port-call/v1/ -rajapinnoista ei tule uutta dataa 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on edelleen saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat seuraavat rajapinnat:
- **13.4.2027:** säätietojen v1-rajapinnat (paitsi ennusteiden v1-rajapinnat, jotka poistuvat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat. Niihin ei tule uutta dataa 1.1.2027 alkaen.

Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Poistumispäiväksi ilmoitettiin alun perin 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-18

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:50

## mn-19
Answer: No personal information, such as a person's name or email address. The header should identify the user party and/or application, for example `Fintraffic/Liikennetilanne`.
Sources: pages/ohjeita-en.md:44-58

## mn-20
Answer: NOT DOCUMENTED. Ohjeet kertovat vain, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän; taulukon rajat (esim. yleisraja 60/min, MQTT 5/min) koskevat kyselyitä ilman otsikkoa.
Sources: pages/ohjeita.md:37-45, 136-156; pages/ohjeita-en.md:137-156

## mn-24
Answer: Users are told in three ways:
- Notices via the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.

New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98; pages/tukikanavat-en.md:18-21

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price: they say using the data is free and needs no contract with Fintraffic, and that the CC 4.0 BY licence allows commercial use if you credit the source.
Sources: pages/palvelun-esittely-en.md:46-52; pages/kayttoehdot-en.md:1-14

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnusta; ne kertovat vain Digitraffic-User-otsikosta ja siitä, ettei Authorization-otsikkoa tueta kelikamerakuvien haussa (vastaus on koodi 400).
Sources: pages/ohjeita.md:37-45, 386-390

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication: they only say that an Authorization header makes weathercam requests fail with code 400, and that MQTT works anonymously.
Sources: pages/ohjeita-en.md:338-342; pages/afir-en.md:190-195