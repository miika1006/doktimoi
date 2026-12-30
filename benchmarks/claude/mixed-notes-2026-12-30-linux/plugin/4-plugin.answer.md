## mn-01
Answer: 5 requests per minute, counted per IP address. This limit applies to requests without the Digitraffic-User header; you can make more when it is set. Exceeding the limit returns error code `429`.
Sources: pages/ohjeita-en.md:137-153

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Rajan ylittyessä palvelu palauttaa virhekoodin `429`. Digitraffic-User-otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:136-153

## mn-03
Answer: Error code `406`. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Vanha versio merkitään vanhentuneeksi ja on saatavilla vielä kuusi kuukautta, minkä jälkeen se poistetaan palvelusta. Tänä aikana sen tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:67-75

## mn-05
Answer: 31 August 2017.
Sources: _posts/2017-08-31-old-api-eol.md:14-16

## mn-06
Answer: The system stopped operating on 29 December 2017. The notice lists these endpoints:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`: no longer updated
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`: no longer updated
- `/api/v1/data/fluency-history/{id}`: history ends on 29 December
- `/api/v1/data/free-flow-speeds`: also listed, but only its capital region free-flow speeds are affected (not updated since 2010, and will not be). Its TMS (LAM) station data continues to be updated.

Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The production applications were updated on 3.10.2017 at 10:24–11:02, with two changes:
- Road: DPO-188, TMS (LAM) station data also made available in Datex II format.
- Marine: DPO-196, a separate Controller for the BETA interfaces.

Sources: _posts/2017-10-03-release.md:1-26

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:595-596

## mn-09
Answer: Sijaintisyöte (`gtfs-rt-locations`) päivitetään 10 sekunnin välein. Muutostiedot (`gtfs-rt-updates`, joka sisältää myös ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-603

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Arvolle 80 (alkuperäiset arvot 80–89).
Sources: pages/ais-kuvaus.md:26-39

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, but it may change as the amount of data increases. To get the full dataset at once from a paginated API, fetch the snapshot, which is generated every minute. Either append `/all` to the URL (recommended), e.g. `/api/charging-network/v1/locations/statuses/all`, or set `?limit=ALL`, which returns an HTTP 302 redirect to the snapshot. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:48-90, pages/afir-en.md:92-110

## mn-14
Answer: Uutta dataa ei tule enää 1.1.2027 alkaen, ja `/api/port-call/v1/`-rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on saatavissa datan päivityksen loputtua. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen, ja niiden varsinainen tuotantokäyttö alkaa 1.1.2027.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer: Tiedotteiden mukaan:
- **13.4.2027**: säätietojen v1-rajapinnat (paitsi ennusteiden v1-rajapinnat, joiden poistumispäivä oli jo 3.11.2026)
- **13.4.2027**: kaikki liikennetiedotteiden v1-rajapinnat
- **13.4.2027**: DATEX II 2.2.3 -rajapinnat (siirretty päivästä 20.10.2026)
- **1.7.2027**: Port Call v1 -rajapinnat (`/api/port-call/v1/`); uutta dataa ei tule enää 1.1.2027 alkaen

Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27, _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Aiemmin ilmoitettu poistumispäivä oli 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:23-24, _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15

## mn-17
Answer: Ei ole. SSE-datan jakelu on päättynyt Väyläviraston järjestelmämuutosten johdosta. Rajapinta `/api/sse/v1/measurements` ei enää vastaanota uutta dataa, ja se merkitään poistuvaksi 27.10.2026.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: `KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1`, anturin tunniste 5122, yksikkö km/h.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not send any personal information (PII), such as a person's name or email address. To be identified as the owner of several apps, use a nickname instead, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:36-40, pages/ohjeita-en.md:57-60

## mn-20
Answer: NOT DOCUMENTED. Dokumentit kertovat vain, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän; taulukon rajat (esim. yleisrajoitus 60/min) koskevat kyselyitä ilman otsikkoa.
Sources: pages/ohjeita.md:39-41, pages/ohjeita.md:136-155, _posts/2024-12-03-api-throttles-turned-on.md:16-20

## mn-24
Answer: Through several channels:
- Deprecation notices are given via the Digitraffic status service (https://status.digitraffic.fi), which can be followed as an ATOM feed.
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the Support → API changes page (`/en/support/api-changes/`).

New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98, pages/tukikanavat-en.md:18-21

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they only say the open data is licensed under Creative Commons 4.0 By, which allows commercial use as long as the source is credited.
Sources: pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei mainita OAuthia; ne ohjaavat vain yksilöimään sovelluksen Digitraffic-User-otsikolla, ja kelikamerakuvien haussa Authorization-otsikkoa ei tueta.
Sources: pages/ohjeita.md:24-60, pages/ohjeita.md:386-390

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer token; they only ask you to identify your application with the Digitraffic-User header, and warn that using the Authorization header makes weathercam requests fail with code 400.
Sources: pages/ohjeita-en.md:24-60, pages/ohjeita-en.md:338-342