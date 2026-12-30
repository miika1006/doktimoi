## mn-01
Answer: 5 requests per minute, counted per IP address. Exceeding the limit returns error code `429`. You can make more requests when the Digitraffic-User header is set.
Sources: pages/ohjeita-en.md:138-157

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Rajan ylittyessä palvelu palauttaa virhekoodin `429`. Digitraffic-User-otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: `406`. Compression is mandatory on all interfaces except weather camera images; to allow it, send the header `Accept-Encoding: gzip`.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kuusi kuukautta, jonka jälkeen vanha versio poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-76

## mn-05
Answer: 31 August 2017.
Sources: _posts/2017-08-31-old-api-eol.md:14-16

## mn-06
Answer: The system was shut down on 29 December 2017. The affected endpoints were:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`: data stops updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`: data stops updating.
- `/api/v1/data/fluency-history/{id}`: history ends on 29 December.
- `/api/v1/data/free-flow-speeds`: also listed, but only its capital region (PKS) free-flow speeds are not updated (they had not been since 2010). Its LAM (TMS) station data continues to update.

Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-29

## mn-07
Answer: The production applications were updated on 3 October 2017 at 10:24–11:02, with two changes:
- Road: DPO-188, LAM (TMS) station data also made available in Datex II format.
- Marine: DPO-196, a separate controller for the BETA APIs.

Sources: _posts/2017-10-03-release.md:1-24

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: Sijaintisyöte (`gtfs-rt-locations`) päivitetään 10 sekunnin välein. Muutostiedot (`gtfs-rt-updates`: muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-603

## mn-10
Answer: Six subsectors per Sm5 unit.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Arvolle 80 (alkuperäiset arvot 80–89).
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500 (the `limit` field), but this may change as the amount of data grows. To get the full dataset at once, fetch the snapshot, which is generated every minute, in one of two ways:
- Append `/all` to the URL, e.g. `/api/charging-network/v1/locations/statuses/all` (recommended).
- Set `?limit=ALL`, which returns an HTTP 302 redirect to the snapshot endpoint.

This applies to the paginated APIs, including the Datex II endpoints.
Sources: pages/afir-en.md:46-107

## mn-14
Answer: `/api/port-call/v1/`-rajapinnoista ei tule enää uutta dataa 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on saatavissa datan päivityksen loppumisen jälkeenkin. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:14-22

## mn-15
Answer: Dokumenteissa ilmoitetut vuoden 2027 poistot:
- **13.4.2027**: säätietojen v1-rajapinnat (paitsi ennusteiden v1-rajapinnat, joiden poistumispäivä oli jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat ja DATEX II 2.2.3 -rajapinnat.
- **1.7.2027**: Port Call v1 -rajapinnat (`/api/port-call/v1/`); uutta dataa ei tule enää 1.1.2027 alkaen.

Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27, _posts/2026-11-13-port-call-v1.md:14-22

## mn-16
Answer: 13.4.2027. Aiemmin ilmoitettu poistumispäivä 20.10.2026 siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen poiston kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-24, _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15

## mn-17
Answer: Ei ole. SSE-datan jakelu on päättynyt Väyläviraston järjestelmämuutosten johdosta. Rajapinta `/api/sse/v1/measurements` ei enää vastaanota uutta dataa, ja se merkitään poistuvaksi 27.10.2026.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: Anturi 5122, `KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1` (yksikkö km/h).
Sources: pages/lam.md:43-50

## mn-19
Answer: Any personal information, such as a person's name or email address. If you want to be identified as the owner of several applications, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-38, pages/ohjeita-en.md:54-57

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain, että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän"; taulukon rajat (esim. yleisrajoitus 60/min) koskevat kyselyitä ilman otsikkoa.
Sources: pages/ohjeita.md:37-41, pages/ohjeita.md:136-155, _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer: Through three channels:
- Notices on the Digitraffic status service (https://status.digitraffic.fi), which also has an ATOM feed.
- The HTTP response headers `Deprecation` and `Sunset` returned by deprecated APIs, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- The Support → API changes page (`/en/support/api-changes/`), which lists deprecated APIs and their sunset dates.

Sources: pages/ohjeita-en.md:87-98, pages/ohjeita.md:82-95, pages/tukikanavat-en.md:18-21

## mn-21
Answer: NOT DOCUMENTED. The documents give no price per API call; they say only that the open data is licensed under Creative Commons 4.0 BY, which allows commercial use as long as the source is credited.
Sources: pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei mainita OAuthia; niissä kuvataan vain sovelluksen yksilöivä Digitraffic-User-otsikko, jota suositellaan pyyntöihin ja joka ei ole kirjautumistunnus.
Sources: pages/ohjeita.md:24-60, _posts/2021-03-30-digitraffic-user-header.md:17-20

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer token; they only recommend the identifying Digitraffic-User header, and note that using an Authorization header makes weather camera requests fail with code 400.
Sources: pages/ohjeita-en.md:44-57, pages/ohjeita-en.md:338-342, _posts/2021-03-30-digitraffic-user-header-en.md:17-19