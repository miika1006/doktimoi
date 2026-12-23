## mn-01
Answer: 5 requests per minute, limited per IP address. This limit applies to requests without the Digitraffic-User header. With the header set you can make more requests. Going over the limit returns error code 429.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: Kelikamerakuviin saa tehdä 60 kyselyä minuutissa IP-osoitetta kohden ilman Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä saa tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: You get HTTP error code 406. Compression is mandatory on all interfaces except weather camera images. To use it, send the header `Accept-Encoding: gzip`.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Vanha versio on saatavilla vielä kuusi kuukautta uuden version julkaisun jälkeen. Julkaisun yhteydessä vanha versio merkitään vanhentuneeksi, ja kuuden kuukauden jälkeen se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:67-75

## mn-05
Answer: They reached end of life on 31 August 2017 (31.8.2017). By then they had provided road traffic data for almost 10 years. The replacement is the new REST interfaces.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The capital region (PKS) travel time system stopped on 29.12.2017. These endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}`: history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: the PKS free-flow speeds had not updated since 2010 and will not update. The LAM point data in this endpoint keeps updating.

An extra production installation was done on 28.12.2017, 12:00–13:00.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The update ran on 3.10.2017 from 10:24 to 11:02. It had two changes:
- Road: DPO-188, LAM station data is now also available in Datex II format.
- Marine: DPO-196, BETA interfaces got their own controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat sekä menneet junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-599

## mn-09
Answer: Sijaintisyöte gtfs-rt-locations päivitetään 10 sekunnin välein. Muutostiedot gtfs-rt-updates (muutokset, ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:601-604

## mn-10
Answer: One Sm5 unit takes up six subsectors.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Alkuperäiset arvot 80–89 (tankkeri) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, shown in the `limit` field. It may change in the future as the amount of data grows. Paging uses a cursor: pass `?cursor=<nextCursor>`, and when `nextCursor` is null or missing there are no more pages.

To get the whole dataset at once, use the snapshot file, which is generated every minute. Either set `limit=ALL` or append `/all` to the URL. The same works for the Datex II endpoints. A `?limit=ALL` request returns an HTTP 302 redirect to the snapshot endpoint (for example `/api/charging-network/v1/locations/statuses/all`). Calling the snapshot endpoint directly is recommended.
Sources: pages/afir-en.md:46-101

## mn-14
Answer: Uutta dataa ei tule enää 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on saatavilla siihen asti. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen. V2:n varsinainen tuotantokäyttö alkaa 1.1.2027.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Asiakirjoissa mainitaan vuodelle 2027 seuraavat poistot:
- 13.4.2027: muut säätietojen v1-rajapinnat (ennusteiden v1 poistui jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat. Useimmissa riittää vaihtaa polun `v1` muotoon `v2`.
- 13.4.2027: DATEX II 2.2.3 -rajapinnat (siirretty aiemmin ilmoitetusta 20.10.2026).
- 1.7.2027: Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:1-35; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin poistopäiväksi ilmoitettiin 20.10.2026, mutta 27.10.2026 julkaistun tiedotteen mukaan poisto siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkittiin poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-18

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (yksikkö km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:50

## mn-19
Answer: Do not send any personal information (PII), such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, for example `Trainguy/FoobarApp 1.0`. If you want to be contacted (for example about excessive requests), sign up your application on the website instead.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Asiakirjat antavat rajat vain kyselyille ilman otsikkoa (esim. yleisraja 60/min, MQTT 5/min) ja sanovat ainoastaan, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-155; pages/ohjeita.md:37-45

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi), where you can also subscribe to an ATOM feed. Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:87-98; pages/ohjeita.md:77-95; pages/tukikanavat-en.md:18-21

## mn-21
Answer: NOT DOCUMENTED. No per-call price is given; the documents say the data is free to use, needs no contract with Fintraffic, and is licensed under CC 4.0 BY, which allows commercial use as long as the source is credited.
Sources: pages/palvelun-esittely-en.md:46-52; pages/kayttoehdot-en.md:1-14

## mn-22
Answer: NOT DOCUMENTED. Asiakirjoissa ei kuvata OAuth-tunnuksia, vaan sovellus tunnistetaan Digitraffic-User-otsikolla, ja ohjeiden mukaan Authorization-otsikko saa kelikamerapyynnöt epäonnistumaan koodilla 400.
Sources: pages/ohjeita.md:37-45; pages/ohjeita-en.md:338-342

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; requests are identified with the Digitraffic-User header, and using an Authorization header makes weathercam requests fail with code 400.
Sources: pages/ohjeita-en.md:44-52; pages/ohjeita-en.md:338-342