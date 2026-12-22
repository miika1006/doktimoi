## mn-01
Answer: 5 requests per minute per IP address. The limits table applies to requests without the Digitraffic-User header, and the service returns error code 429 once you go over the limit.
Sources: pages/ohjeita-en.md:139-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Taulukon rajoitukset koskevat kyselyitä, joissa Digitraffic-User-otsikkoa ei ole mukana. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:138-157

## mn-03
Answer: Error code 406. Compression is mandatory on all interfaces except weather camera images. To allow it, send the `Accept-Encoding: gzip` header; most libraries add it automatically.
Sources: pages/ohjeita-en.md:119-125; pages/ohjeita.md:113-120

## mn-04
Answer: Vanha rajapintaversio on saatavilla vielä kuusi kuukautta, minkä jälkeen se poistetaan palvelusta. Uuden version julkaisun yhteydessä vanha rajapinta merkitään vanhentuneeksi. Tänä aikana sen tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-76; pages/ohjeita-en.md:66-79

## mn-05
Answer: The old Digitraffic SOAP interfaces reached end of life on 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years, and the data had also been available as open data since 2014.
Sources: _posts/2017-08-31-old-api-eol.md:1-16

## mn-06
Answer: The capital region (PKS) travel time system stopped on 29 December 2017. These endpoints were affected:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}` history ends on 29.12.
- `/api/v1/data/free-flow-speeds` contains PKS free-flow speeds that have not updated since 2010 and will not update. Its TMS (LAM) station data keeps updating.

An extra production deployment was scheduled for 28.12.2017 from 12:00 to 13:00.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02. Changes:
- Road (TIE): DPO-188, TMS (LAM) station data also made available in Datex II format.
- Marine (MERI): DPO-196, a separate controller for the BETA interfaces.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat sekä menneisyyden junat viimeiseltä seitsemältä päivältä.
- gtfs-all.zip sisältää kaikki junat.
- gtfs-passenger.zip sisältää vain matkustajajunat.
- gtfs-passenger-stops.zip sisältää matkustajajunat ja vain ne pysähdykset, joissa juna oikeasti pysähtyy.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: Sijaintisyöte gtfs-rt-locations päivitetään 10 sekunnin välein. Muutostietosyöte gtfs-rt-updates päivitetään minuutin välein, ja se sisältää muutostiedot, ennusteet, toteumatiedot ja perumiset. Reaaliaikafeediä vastaava GTFS-paketti on gtfs-passenger-stops.zip.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit takes up six subsectors. For comparison, one Sm1, Sm2 or Sm4 unit takes four subsectors, and one IC, P or S carriage takes one.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Alkuperäiset arvot 80–89 muunnetaan arvoksi 80 (Tankkeri).
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500, shown in the `limit` field. This may change as the amount of data grows. Paging is cursor-based: pass `?cursor=<nextCursor>` to get the next page; a null or missing `nextCursor` means there are no more pages.

To get the whole dataset at once, use the snapshot file, which is generated every minute. Either append `/all` to the URL (for example `/api/charging-network/v1/locations/statuses/all`) or set `limit=ALL`. A `?limit=ALL` request returns an HTTP 302 redirect to the `/all` snapshot endpoint, so calling the snapshot endpoint directly is recommended. The same applies to the Datex II endpoints, e.g. `.../statuses/datex2-3.6/all`.
Sources: pages/afir-en.md:48-110

## mn-14
Answer: Port Call v1 -rajapintoihin (`/api/port-call/v1/`) ei tule enää uutta dataa 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen. Vuoden 2026 aikana v2:een tulee vain pilottiorganisaatioiden dataa, ja varsinainen tuotantokäyttö alkaa 1.1.2027.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa enää 1.1.2027 alkaen.
- **13.4.2027:** muut säätietojen v1-rajapinnat ja kaikki liikennetiedotteiden v1-rajapinnat. Ennusteiden v1-rajapinnat poistuvat jo 3.11.2026.
- **13.4.2027:** DATEX II 2.2.3 -rajapinnat. Aiemmin ilmoitettu poistumispäivä oli 20.10.2026.
Sources: _posts/2026-11-13-port-call-v1.md:19-22; _posts/2026-10-27-road-deprecated-apis.md:14-27

## mn-16
Answer: 13.4.2027. Ne ilmoitettiin alun perin poistuviksi 20.10.2026, mutta 27.10.2026 julkaistun tiedotteen mukaan poisto siirtyy samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-27; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17; _posts/2026-08-18-road-datex2-3-7.md:27-33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not put any personal information (PII), such as a person's name or email address, in the header. If you want to be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:35-58

## mn-20
Answer: NOT DOCUMENTED. Ohjeissa sanotaan vain, että otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän". Taulukon luvut, esimerkiksi yleisrajoitus 60/min, koskevat ainoastaan kyselyitä ilman otsikkoa.
Sources: pages/ohjeita.md:138-157; pages/ohjeita-en.md:139-156; _posts/2024-12-03-api-throttles-turned-on-en.md:1-21

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset` with the planned removal date, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:66-98; pages/ohjeita.md:78-95

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price. Using the data is free and needs no contract with Fintraffic, and it is licensed under CC BY 4.0, which allows commercial use as long as the source is credited.
Sources: pages/palvelun-esittely-en.md:46-52; pages/kayttoehdot-en.md:1-14

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnuksia. Rajapinnat tunnistavat käyttäjän Digitraffic-User-otsikolla, ja Authorization-otsikon käyttö saa kelikamerapyynnöt epäonnistumaan koodilla 400. Käyttäjähallinta ja API-avaimet mainitaan vain kehityskohteena.
Sources: pages/ohjeita.md:39-60; pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication. Users identify themselves with the Digitraffic-User header, and sending an Authorization header makes weathercam requests fail with code 400. User management and API keys appear only as a planned development item.
Sources: pages/ohjeita-en.md:44-58; pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14