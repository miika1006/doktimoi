## mn-01
Answer: Without the Digitraffic-User header, the MQTT limit is 5 requests per minute per IP address. If you exceed a limit, the service returns error code 429.
Sources: pages/ohjeita.md:136-157

## mn-02
Answer: Ilman Digitraffic-User-otsikkoa kelikamerakuviin saa tehdä enintään 60 kyselyä minuutissa IP-osoitetta kohden. Rajan ylittyessä palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-157

## mn-03
Answer: You get error code `406`. Compression is mandatory on all interfaces except weather camera images. To allow it, send the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Kun uusi versio julkaistaan, vanha rajapintaversio merkitään vanhentuneeksi ja se on saatavilla vielä kuusi kuukautta. Sen jälkeen se poistetaan palvelusta. Tänä aikana vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75; pages/ohjeita-en.md:69-81

## mn-05
Answer: They reached end of life on 31 August 2017. The old SOAP interfaces had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:12-22

## mn-06
Answer: The system stopped on Friday 29 December 2017, and these endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}`: the history ends on 29 December.
- `/api/v1/data/free-flow-speeds`: its capital region free-flow speeds have not been updated since 2010 and will not be updated. The LAM point data in this endpoint keeps updating.

Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The update ran from 10:24 to 11:02. Road (TIE): DPO-188, LAM station data is also available in DATEX II format. Marine (MERI): DPO-196, BETA interfaces got their own Controller.
Sources: _posts/2017-10-03-release.md:1-26

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5.00. Se sisältää kaikki tulevaisuuden junat ja menneet junat viimeiseltä seitsemältä päivältä. Paketteja on kolme:
- gtfs-all.zip: kaikki junat
- gtfs-passenger.zip: matkustajajunat
- gtfs-passenger-stops.zip: matkustajajunat ja vain pysähdykset, joissa juna oikeasti pysähtyy

Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein. Molemmat ovat protobuf-muodossa, ja niitä vastaa paketti gtfs-passenger-stops.zip.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit takes up six subsectors. For comparison, one Sm1, Sm2 or Sm4 unit takes four subsectors, and one IC, P or S carriage takes one.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkerit (alkuperäiset arvot 80–89) muunnetaan arvoon 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500 (the `limit` field) but may change as the amount of data grows. Paging is cursor-based: pass `?cursor=<nextCursor>` to get the next page.

To get the whole dataset at once, either set `limit=ALL` or add `/all` to the URL, for example `/api/charging-network/v1/locations/statuses/all`. This returns a snapshot file that is generated every minute. A `?limit=ALL` request returns an HTTP 302 redirect to the snapshot endpoint, so calling the snapshot endpoint directly is recommended. The same applies to the DATEX II endpoints.
Sources: pages/afir-en.md:46-110

## mn-14
Answer: /api/port-call/v1/ -rajapinnoista ei tule enää uutta dataa 1.1.2027 alkaen, ja rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on edelleen saatavilla. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:14-22

## mn-15
Answer: Vuonna 2027 poistuvat seuraavat rajapinnat:
- **13.4.2027:** muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuvat jo 3.11.2026), kaikki liikennetiedotteiden v1-rajapinnat sekä DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa enää 1.1.2027 alkaen.

Sources: _posts/2026-10-27-road-deprecated-apis.md:14-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: DATEX II 2.2.3 -rajapinnat poistuvat 13.4.2027. Alun perin poistumispäiväksi ilmoitettiin 20.10.2026, mutta poisto siirtyi samaan päivään kuin liikennetiedotteiden v1-rajapintojen poisto.
Sources: _posts/2026-10-27-road-deprecated-apis.md:20-27; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-17

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-18

## mn-18
Answer: Anturi `KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1`.
Sources: _posts/2025-01-14-new-api-tms-datex2.md:14-22; pages/lam.md:50

## mn-19
Answer: Do not put personal data in it, such as your name or email address. If you have several applications that you want linked to you, use a nickname instead, e.g. `Digitraffic-User: Junamies/FoobarApp 1.0`.
Sources: pages/ohjeita.md:47-52

## mn-20
Answer: NOT DOCUMENTED. Ohjeiden mukaan otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän" kuin taulukon rajat, jotka koskevat vain otsikottomia kyselyitä, mutta tarkkaa lukumäärää ei anneta.
Sources: pages/ohjeita.md:136-157; pages/ohjeita-en.md:139-148; _posts/2024-12-03-api-throttles-turned-on.md:1-20

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:69-98

## mn-21
Answer: NOT DOCUMENTED. The documents only say that the data is under the Creative Commons 4.0 BY license, which allows commercial use as long as you credit the source; no per-call price is mentioned.
Sources: pages/kayttoehdot-en.md:1-21; pages/kayttoehdot.md:1-16

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei mainita OAuth-tunnusta. Ne kuvaavat vain Digitraffic-User-otsikon, julkiset MQTT-tunnukset (digitraffic / digitrafficPassword), käyttäjähallinnan ja API-avaimet piilotettuna kehityskohteena sekä sen, että Authorization-otsikko saa kelikamerakyselyt epäonnistumaan.
Sources: pages/ohjeita.md:39-52; pages/afir.md:192-197; _developments/yleinen-digitraffic-user-management.md:1-15; pages/ohjeita-en.md:338-342

## mn-23
Answer: NOT DOCUMENTED. No bearer-token authentication is described. The only related points are that an Authorization header makes weathercam requests fail with code 400, and that user management and API keys appear only as a hidden development item.
Sources: pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14