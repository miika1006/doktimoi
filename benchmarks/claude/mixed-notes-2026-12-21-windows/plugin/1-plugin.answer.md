## mn-01
Answer: 5 requests per minute, limited per IP address. This limit applies only to requests without the Digitraffic-User header. If you exceed it, the service returns error code 429.
Sources: pages/ohjeita.md:136-157

## mn-02
Answer: Kelikamerakuviin saa tehdä 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa.
Sources: pages/ohjeita.md:145-155

## mn-03
Answer: HTTP `406`. Compression is mandatory on every interface except weather camera images, so include the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha rajapinta merkitään vanhentuneeksi, ja se poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana sen tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-76

## mn-05
Answer: On 31 August 2017 (31.8.2017). The old SOAP interfaces had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:1-22

## mn-06
Answer: The capital region (PKS) travel time system stopped on 29.12.2017. After that:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}` history ended on 29.12.
- `/api/v1/data/free-flow-speeds`: the PKS free-flow speeds had not updated since 2010 and will not update. The TMS (LAM) points in this endpoint continue to update.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The update ran on 3.10.2017 from 10:24 to 11:02. It had two changes:
- Road: DPO-188, TMS (LAM) station data also available in Datex II format.
- Marine: DPO-196, a separate controller for BETA APIs.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: Sijaintisyöte gtfs-rt-locations päivitetään 10 sekunnin välein. Muutostiedot gtfs-rt-updates päivitetään minuutin välein; se sisältää muutostiedot, ennusteet, toteumatiedot ja perumiset.
Sources: pages/rautatieliikenne.md:597-605

## mn-10
Answer: One Sm5 unit takes up six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkerin alkuperäiset arvot 80–89 muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, but it may change as the amount of data grows. To get the whole dataset at once, use the snapshot that is generated every minute: append `/all` to the URL or set `limit=ALL`. `limit=ALL` returns an HTTP 302 redirect to the snapshot endpoint, for example `/api/charging-network/v1/locations/statuses/all`. Using the snapshot endpoint directly is recommended. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:87-108

## mn-14
Answer: Rajapinnoista `/api/port-call/v1/` ei tule uutta dataa 1.1.2027 alkaen, ja ne poistuvat käytöstä 1.7.2027. Historiatieto on edelleen saatavilla. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuvat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat. Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:12-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin poistopäiväksi ilmoitettiin 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026. Se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä. Jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi 5122 KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1. Yksikkö on km/h.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not put any personal information (PII) in the header, such as a person's name or email address. If you want several apps linked to you, use a nickname, for example `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:36-60

## mn-20
Answer: NOT DOCUMENTED. Ohjeiden mukaan taulukon rajat (esim. yleisraja 60/min, MQTT 5/min) koskevat vain kyselyitä ilman Digitraffic-User-otsikkoa, ja otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", mutta tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:136-157; pages/ohjeita.md:39-42; _posts/2024-12-03-api-throttles-turned-on.md:1-20

## mn-24
Answer: Deprecations are announced through three channels:
- The Digitraffic status service (status.digitraffic.fi).
- The HTTP headers `Deprecation` and `Sunset`, which deprecated APIs return in their responses.
- The Support → API changes page, which lists deprecated APIs and their sunset dates.

New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:87-98; pages/ohjeita.md:78-95

## mn-21
Answer: NOT DOCUMENTED. The terms of use say the open data is under the Creative Commons 4.0 Attribution licence and may be used for both commercial and non-commercial purposes; no per-call price is mentioned.
Sources: pages/kayttoehdot.md:1-16

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnusta. MQTT:tä voi kuunnella anonyymisti tai yleistunnuksella digitraffic/digitrafficPassword, ja Authorization-otsikko saa kelikamerapyynnöt epäonnistumaan koodilla 400.
Sources: pages/ohjeita-en.md:338-342; pages/afir.md:194-197; _developments/yleinen-digitraffic-user-management-en.md:1-14

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer token: the APIs are identified with the Digitraffic-User header, using an Authorization header makes weathercam requests fail with 400, and user management with API keys appears only as a hidden development item.
Sources: pages/ohjeita-en.md:338-342; pages/ohjeita-en.md:45-49; _developments/yleinen-digitraffic-user-management-en.md:1-14