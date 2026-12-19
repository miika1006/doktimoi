## mn-01
Answer: 5 requests per minute, limited per IP address. If you go over the limit the service returns error code 429. Using the Digitraffic-User header lets you make more requests.
Sources: pages/ohjeita-en.md:136-155; pages/ohjeita.md:136-155

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Taulukon rajat koskevat kyselyitä ilman Digitraffic-User-otsikkoa. Jos raja ylittyy, palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: Error code `406`. Compression is mandatory on all interfaces except weather camera images. To use it, send the `Accept-Encoding: gzip` header.
Sources: pages/ohjeita-en.md:117-125; pages/ohjeita.md:113-120

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha rajapinta merkitään vanhentuneeksi, ja kuuden kuukauden jälkeen se poistetaan palvelusta. Tänä aikana vanhan version tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-76

## mn-05
Answer: On 31 August 2017 (31.8.2017). The old SOAP interfaces had provided road traffic data for almost 10 years. New REST interfaces replaced them.
Sources: _posts/2017-08-31-old-api-eol.md:12-22

## mn-06
Answer: The system was shut down on 29 December 2017. After that:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}` history ended on 29.12.
- `/api/v1/data/free-flow-speeds`: the capital region free-flow speeds had not been updated since 2010 and will not be updated. The TMS (LAM) station data in this endpoint keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02. There were two changes:
- Road (TIE): DPO-188, TMS (LAM) station data also made available in Datex II format.
- Marine (MERI): DPO-196, a separate controller for the BETA interfaces.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä. Paketteja on kolme:
- gtfs-all.zip: kaikki junat
- gtfs-passenger.zip: matkustajajunat
- gtfs-passenger-stops.zip: matkustajajunat ja vain ne pysähdykset, joissa juna oikeasti pysähtyy
Sources: pages/rautatieliikenne.md:578-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit takes up six subsectors. For comparison, Sm1, Sm2 and Sm4 units take four, and one IC, P or S carriage takes one.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Tankkeri on alkuperäiset arvot 80–89, ja ne muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois AIS-aineistosta.
Sources: pages/ais-kuvaus.md:22-24; pages/ais-kuvaus-en.md:22-24

## mn-13
Answer: The page size (the `limit` field) is currently fixed at 500. This may change as the amount of data grows. Paging is cursor-based: pass `?cursor=<nextCursor>` to get the next page; when `nextCursor` is null or missing, there are no more pages.

To get the whole dataset at once, use the snapshot file, which is generated every minute. Either set `limit=ALL` or append `/all` to the URL, for example `/api/charging-network/v1/locations/statuses/all`. This also works for the Datex II endpoints. A `?limit=ALL` request returns an HTTP 302 redirect to the snapshot endpoint, so using the snapshot endpoint directly is recommended.
Sources: pages/afir-en.md:46-100; pages/afir.md:92-107

## mn-14
Answer: Uutta dataa ei tule enää 1.1.2027 alkaen, ja /api/port-call/v1/ -rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on saatavilla siihen asti. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen. V2:n varsinainen tuotantokäyttö alkaa 1.1.2027.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer:
- 13.4.2027: säätietojen v1-rajapinnat (paitsi ennusteiden v1-rajapinnat, jotka poistuivat jo 3.11.2026).
- 13.4.2027: kaikki liikennetiedotteiden v1-rajapinnat.
- 13.4.2027: DATEX II 2.2.3 -rajapinnat (siirretty alkuperäisestä 20.10.2026:sta).
- 1.7.2027: Port Call v1 -rajapinnat (/api/port-call/v1/). Niihin ei tule uutta dataa enää 1.1.2027 alkaen.

Korvaavat v2-rajapinnat ovat jo käytössä.
Sources: _posts/2026-10-27-road-deprecated-apis.md:14-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027, samana päivänä kuin liikennetiedotteiden v1-rajapinnat. Poistoksi ilmoitettiin aiemmin 20.10.2026, mutta 27.10.2026 julkaistun tiedotteen mukaan poisto siirtyi.
Sources: _posts/2026-10-27-road-deprecated-apis.md:18-25; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-16; _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-18

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (yksikkö km/h). Se antaa keskinopeuden viimeiseltä viideltä minuutilta. Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:41-51

## mn-19
Answer: Do not put any personal information in it, such as a person's name or email address. If you want several applications linked to you, use a nickname instead, for example `Digitraffic-User: Junamies/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:54-57; pages/ohjeita.md:47-52

## mn-20
Answer: NOT DOCUMENTED. Dokumenteissa sanotaan vain, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän kuin taulukon rajat (jotka koskevat kyselyitä ilman otsikkoa), mutta tarkkaa lukua ei anneta.
Sources: pages/ohjeita.md:39-42, 145-155; pages/ohjeita-en.md:46-48

## mn-24
Answer: Users are told in three ways:
- Deprecations are announced through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset` in their responses, with the deprecation information and the planned removal date (for example `Deprecation: true`, `Sunset: Tue,1 Nov 2022 00:00:00 GMT`).
- Deprecated APIs and their removal dates are also listed on the Support → API changes page.

New API versions are announced on the website and in the road, marine and rail Google groups.
Sources: pages/ohjeita.md:78-95; pages/ohjeita-en.md:67-98

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they say Fintraffic's open data is licensed under Creative Commons 4.0 BY, which allows use even commercially as long as you credit the source.
Sources: pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnuksia; rajapintoja käytetään ilman tunnistautumista ja Digitraffic-User-otsikolla, ja Authorization-otsikko saa kelikamerakuvapyynnöt epäonnistumaan koodilla 400.
Sources: pages/ohjeita.md:39-45; pages/ohjeita-en.md:338-342

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer token; they say that using an Authorization header makes weathercam requests fail with code 400, and that MQTT can be used anonymously (the optional shared login is digitraffic / digitrafficPassword).
Sources: pages/ohjeita-en.md:338-342; pages/afir.md:192-197