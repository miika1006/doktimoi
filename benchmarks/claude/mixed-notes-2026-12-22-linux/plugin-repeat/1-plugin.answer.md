## mn-01
Answer: Without the Digitraffic-User header, MQTT allows 5 requests per minute, limited per IP. With the header set you can make more requests. Going over the limit returns error 429.
Sources: pages/ohjeita-en.md:139-156

## mn-02
Answer: Ilman Digitraffic-User-otsikkoa kelikamerakuviin saa tehdä 60 kyselyä minuutissa, ja raja lasketaan IP-osoitteittain. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-153

## mn-03
Answer: Error code 406. Compression (`Accept-Encoding: gzip`) is mandatory on all interfaces except weather camera images.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi ja poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:67-75

## mn-05
Answer: The old SOAP interfaces reached end of life on 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years, and since 2014 the data was also available as open data.
Sources: _posts/2017-08-31-old-api-eol.md:1-16

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29.12.2017. These endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}`: the history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: its PKS free-flow speeds had not been updated since 2010 and will not be updated. The LAM point data in this endpoint continues to update.

An extra production installation was done on 28.12.2017 between 12:00 and 13:00.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02.
- Road (TIE): DPO-188 – LAM station data also available in Datex II format.
- Marine (MERI): DPO-196 – a separate Controller for the BETA interfaces.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä. Paketteja on kolme: gtfs-all.zip (kaikki junat), gtfs-passenger.zip (vain matkustajajunat) ja gtfs-passenger-stops.zip (matkustajajunat ja vain pysähdykset, joissa juna oikeasti pysähtyy).
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit takes up six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkerin alkuperäiset arvot 80–89 muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size (`limit`) is currently fixed at 500, but it may change as the amount of data grows. Pagination is cursor-based (`?cursor=<nextCursor>`).

To get the whole dataset at once, either set `limit=ALL` or append `/all` to the URL. This returns a snapshot file that is generated every minute, and the same applies to the Datex II endpoints. A `?limit=ALL` request returns an HTTP 302 redirect to the snapshot endpoint (e.g. `/api/charging-network/v1/locations/statuses/all`). The docs recommend calling the snapshot endpoint directly.
Sources: pages/afir-en.md:46-100

## mn-14
Answer: 1.1.2027 alkaen `/api/port-call/v1/` -rajapintoihin ei tule enää uutta dataa, mutta historiatieto on vielä saatavissa. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- **13.4.2027:**
  - säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026)
  - kaikki liikennetiedotteiden v1-rajapinnat
  - DATEX II 2.2.3 -rajapinnat (poisto siirtyi alun perin ilmoitetusta päivästä 20.10.2026)
- **Port Call v1 (`/api/port-call/v1/`):** uutta dataa ei tule 1.1.2027 alkaen, ja rajapinnat poistuvat 1.7.2027.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: Alun perin ilmoitettiin, että tuki loppuu 20.10.2026. Uudemman tiedotteen (27.10.2026) mukaan poisto siirtyi 13.4.2027 eli samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. DATEX II 3.5 -rajapinnat pysyvät käytössä.
Sources: _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17; _posts/2026-08-18-road-datex2-3-7.md:33; _posts/2026-10-27-road-deprecated-apis.md:24-25

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-18

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not put any personal information (PII) in the header, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:33-60

## mn-20
Answer: NOT DOCUMENTED. Dokumentit antavat rajat vain kyselyille ilman otsikkoa (esim. yleisraja 60/min, MQTT 5/min) ja sanovat, että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", mutta eivät anna lukua.
Sources: pages/ohjeita.md:136-153; pages/ohjeita.md:39-45

## mn-24
Answer: API users are told about deprecations and sunset dates in three ways:
- Notices are given through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` (e.g. `Deprecation: true`) and `Sunset` (e.g. `Sunset: Tue,1 Nov 2022 00:00:00 GMT`).
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.

New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:69-98

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they say using Digitraffic data is free of charge and needs no contract with Fintraffic, but users must follow the open data terms of use (CC 4.0 BY attribution).
Sources: pages/palvelun-esittely.md:45-51; pages/kayttoehdot.md:53-59

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei ole OAuth-tunnuksen hakuohjetta; rajapintojen käyttö on maksutonta ilman sopimusta, ja tunnistautumiseen suositellaan vain Digitraffic-User-otsikkoa.
Sources: pages/palvelun-esittely.md:45-51; pages/ohjeita.md:39-45

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; they only advise identifying yourself with the Digitraffic-User header and warn that sending an Authorization header makes weathercam requests fail with code 400.
Sources: pages/ohjeita-en.md:340-342; pages/ohjeita-en.md:46-52