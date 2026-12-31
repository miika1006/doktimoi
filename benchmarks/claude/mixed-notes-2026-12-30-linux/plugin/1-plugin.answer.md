## mn-01
Answer: 5 requests per minute, counted per IP address. You can make more requests when the Digitraffic-User header is set. Exceeding a limit returns error `429`.
Sources: pages/ohjeita-en.md:137-157

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin `429`.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: Error code `406`. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kuusi kuukautta uuden version julkaisun ja vanhan version vanhentuneeksi merkitsemisen jälkeen; sitten vanha versio poistetaan palvelusta. Tänä aikana sen tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-77

## mn-05
Answer: 31 August 2017.
Sources: _posts/2017-08-31-old-api-eol.md:14-16

## mn-06
Answer: The system shut down on 29 December 2017. These endpoints were listed as no longer providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`: data stops updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`: data stops updating.
- `/api/v1/data/fluency-history/{id}`: history ends on 29 December.
- `/api/v1/data/free-flow-speeds`: its capital region free-flow speeds had not updated since 2010 and will not update in future. Its LAM (TMS) station data continues to update.

Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The update ran from 10:24 to 11:02 and made two changes:
- Road (TIE): DPO-188, LAM (TMS) station data also made available in Datex II format.
- Marine (MERI): DPO-196, a separate controller for the BETA interfaces.

Sources: _posts/2017-10-03-release.md:1-25

## mn-08
Answer: Paketti generoidaan päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:595-596

## mn-09
Answer: Sijaintisyöte (`gtfs-rt-locations`) päivitetään 10 sekunnin välein. Muutostiedot (`gtfs-rt-updates`: muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-603

## mn-10
Answer: Six subsectors per Sm5 unit.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Arvoon 80 (Tankkeri); alkuperäiset arvot 80–89 muunnetaan siihen.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, but it may change as the amount of data grows. To get the full dataset at once, fetch the snapshot, which is generated every minute. There are two ways:
- Append `/all` to the URL of the paginated API, e.g. `/api/charging-network/v1/locations/statuses/all` (recommended).
- Set `limit=ALL`, which returns an HTTP 302 redirect to the snapshot.

The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:73-90, pages/afir-en.md:92-110

## mn-14
Answer: Uutta dataa ei tule enää 1.1.2027 alkaen, ja rajapinnat (`/api/port-call/v1/`) poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer:
- 13.4.2027: säätietojen v1-rajapinnat (paitsi ennusteiden v1-rajapinnat, joiden poistumispäivä oli jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat.
- 13.4.2027: tiepuolen DATEX II 2.2.3 -rajapinnat (siirretty päivästä 20.10.2026).
- 1.7.2027: Port Call v1 -rajapinnat (`/api/port-call/v1/`); uutta dataa ei tule enää 1.1.2027 alkaen.

Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27, _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Aiemmin ilmoitettu poistumispäivä oli 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:23-24, _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15

## mn-17
Answer: Ei ole. SSE-datan jakelu on päättynyt Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: `KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1`, anturin tunniste 5122, yksikkö km/h. LIUKUVA tarkoittaa mittauksia viimeiseltä n minuutilta.
Sources: pages/lam.md:43-50

## mn-19
Answer: Any personal information, such as a person's name or email address. If you want to be identified as the owner of multiple apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-38, pages/ohjeita-en.md:54-57

## mn-20
Answer: NOT DOCUMENTED
Dokumentit kertovat vain, että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän"; taulukon rajat (esim. yleisrajoitus 60/min) koskevat kyselyitä ilman otsikkoa.
Sources: pages/ohjeita.md:39-41, pages/ohjeita.md:136-155, _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer: Through three channels:
- Deprecation notices are given via the Digitraffic status service (https://status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are updated on the page Support → API changes (`/en/support/api-changes/`).

Sources: pages/ohjeita-en.md:87-98

## mn-21
Answer: NOT DOCUMENTED
The documents give no price per API call; they only say the open data is licensed under Creative Commons 4.0 By, which allows commercial use as long as the source is credited.
Sources: pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED
Dokumenteissa ei mainita OAuthia; ne ohjeistavat vain tunnistamaan sovelluksen `Digitraffic-User`-otsikolla, joka ei ole kirjautumistunnus.
Sources: pages/ohjeita.md:37-60, pages/ohjeita.md:386-390

## mn-23
Answer: NOT DOCUMENTED
The documents describe no bearer token; they ask you to identify your application with the `Digitraffic-User` header, and note that using the `Authorization` header makes weather camera requests fail with code 400.
Sources: pages/ohjeita-en.md:44-57, pages/ohjeita-en.md:338-342