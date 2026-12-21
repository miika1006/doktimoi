## mn-01
Answer: 5 requests per minute, limited per IP address. This limit applies to requests without the Digitraffic-User header. With the header you can make considerably more.
Sources: pages/ohjeita.md:145-156

## mn-02
Answer: 60 kyselyä minuutissa, rajattuna IP-osoitteen mukaan. Raja koskee kyselyitä ilman Digitraffic-User-otsikkoa. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:145-155

## mn-03
Answer: HTTP `406`. Compression is mandatory on all interfaces except weather camera images. Send the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Kuusi kuukautta. Sen jälkeen vanha versio poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:73-77

## mn-05
Answer: 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:12-17

## mn-06
Answer: When the system was shut down on 29.12.2017:
- These stopped updating: `/api/v1/data/fluency-current`, `/api/v1/data/fluency-current/{id}`, `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`.
- The history in `/api/v1/data/fluency-history/{id}` ends on 29.12.
- `/api/v1/data/free-flow-speeds`: its capital-region (PKS) free-flow speeds have not updated since 2010 and will not update, but the endpoint's LAM point data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02. Changes:
- Road (TIE): DPO-188, LAM station data also in Datex II format.
- Marine (MERI): DPO-196, a separate controller for the BETA APIs.
Sources: _posts/2017-10-03-release.md:1-26

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:601-604

## mn-10
Answer: Six subsectors per Sm5 unit.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkerin tyyppiarvot 80–89 muunnetaan arvoon 80.
Sources: pages/ais-kuvaus-en.md:26-38

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) suodatetaan pois AIS-viesteistä.
Sources: pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, but it may change as the amount of data grows. You can get the whole dataset from a snapshot file that is generated every minute, in either of two ways:
- Set `limit=ALL`. The service then returns an HTTP 302 redirect to the snapshot endpoint.
- Append `/all` to the URL, e.g. `/api/charging-network/v1/locations/statuses/all`. Using the snapshot endpoint directly is recommended.

The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:85-112

## mn-14
Answer: Uutta dataa ei tule 1.1.2027 alkaen, mutta historiatieto on vielä saatavilla. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer:
- 13.4.2027: muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuvat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin poistumispäiväksi ilmoitettiin 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:23-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-18

## mn-18
Answer: Anturi 5122 (KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1), yksikkö km/h.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not put any personal information in it, such as a person's name or email address. If you want several applications linked to you, use a nickname, e.g. `Digitraffic-User: Junamies/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:56-57; pages/ohjeita.md:49-52

## mn-20
Answer: NOT DOCUMENTED. Dokumentit sanovat vain, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän kuin taulukon rajat (esim. yleisraja 60/min IP-osoitetta kohden), mutta eivät anna lukua.
Sources: pages/ohjeita.md:145-156, pages/ohjeita.md:39-45

## mn-24
Answer: Deprecation notices are given through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:69-98

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they say using the data is free of charge and needs no agreement with Fintraffic, but users must follow the open data terms of use (CC 4.0 BY attribution).
Sources: pages/palvelun-esittely.md:45-51, pages/kayttoehdot.md:53-59

## mn-22
Answer: NOT DOCUMENTED. Dokumentit eivät kuvaa OAuth-tunnistautumista; ne kertovat vain, että rajapinnat ovat käytettävissä ilman sopimusta, sovelluksen voi yksilöidä Digitraffic-User-otsikolla ja MQTT:tä voi kuunnella anonyymisti (tarvittaessa julkisella tunnuksella digitraffic / digitrafficPassword).
Sources: pages/ohjeita.md:39-52, pages/afir.md:192-197, pages/palvelun-esittely.md:45-51

## mn-23
Answer: NOT DOCUMENTED. No bearer token mechanism is described; the documents only say to identify your application with the Digitraffic-User header, and that MQTT can be used anonymously, with the public username digitraffic / password digitrafficPassword if the client requires credentials.
Sources: pages/ohjeita-en.md:56-57, pages/ohjeita.md:39-52, pages/afir.md:192-197