## mn-01
Answer: 5 requests per minute per IP address. That limit applies to requests without the Digitraffic-User header. With the header set you can make more requests. If you go over the limit, the service returns error code 429.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:138-155

## mn-03
Answer: Error code 406. Compression is mandatory on all interfaces except weather camera images. Use the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi ja poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:67-75; pages/ohjeita-en.md:69-81

## mn-05
Answer: On 31 August 2017 (31.8.2017). The old SOAP interfaces had provided road traffic data for almost 10 years, and since 2014 the data had also been available as open data.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The system was shut down on 29.12.2017. These endpoints were affected:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}` has no history after 29.12.
- `/api/v1/data/free-flow-speeds`: its capital region (PKS) free-flow speeds had not been updated since 2010 and would not be updated. The endpoint's TMS (LAM) station data keeps updating.

An extra production installation was done on 28.12.2017 between 12:00 and 13:00 because of the change.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02:
- Road (TIE): DPO-188, TMS (LAM) station data is also available in DATEX II format.
- Marine (MERI): DPO-196, BETA interfaces got their own controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: Sijaintisyöte gtfs-rt-locations päivitetään 10 sekunnin välein. Muutostiedot gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-603

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Arvoon 80. Alkuperäiset arvot 80–89 muunnetaan arvoksi 80 (Tankkeri).
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500. It is shown in the `limit` field and may change as the amount of data grows. The documents describe no way to get the whole dataset in one request. Pagination is cursor-based: make the first request without a cursor, then add `?cursor=<nextCursor-value>` to each next request. When `nextCursor` is null or missing, there are no more pages.
Sources: pages/afir-en.md:46-90

## mn-14
Answer: 1.1.2027 alkaen `/api/port-call/v1/` -rajapinnoista ei tule enää uutta dataa, mutta historiatieto on vielä saatavissa. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer:
- 13.4.2027: muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 jälkeen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:16-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettu poistumispäivä oli 20.10.2026, mutta poisto siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi, ja rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026. Rajapinta ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-22

## mn-18
Answer: Laskennallinen anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (yksikkö km/h).
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not send any personal information (PII), such as a person's name or email address. If you want several apps to be linked to you, use a nickname, for example `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:35-58

## mn-20
Answer: NOT DOCUMENTED. Dokumenteissa on rajat vain kyselyille ilman otsikkoa (esim. yleisrajoitus 60/min, MQTT 5/min), ja niissä todetaan vain, että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän".
Sources: pages/ohjeita.md:138-155; pages/ohjeita.md:39-45

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:83-98; pages/ohjeita.md:76-96

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price. They say using the data is free of charge and needs no contract with Fintraffic, but users must follow the open data terms of use (CC 4.0 BY attribution).
Sources: pages/palvelun-esittely.md:45-51; pages/kayttoehdot.md:53-59

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnusta. Niissä suositellaan sovelluksen tunnistamiseen Digitraffic-User-otsikkoa ja kerrotaan, että Authorization-otsikkoa ei tueta kelikamerakuvien haussa (pyyntö palauttaa koodin 400). MQTT-viestejä voi kuunnella anonyymisti.
Sources: pages/ohjeita.md:39-45; pages/ohjeita.md:386-390; pages/afir.md:194-197

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication. They only say that using the Authorization header makes weathercam requests fail with code 400, and they recommend the Digitraffic-User header to identify the application.
Sources: pages/ohjeita-en.md:338-342; pages/ohjeita-en.md:47-53