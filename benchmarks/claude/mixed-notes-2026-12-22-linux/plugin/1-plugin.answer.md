## mn-01
Answer: 5 requests per minute, limited per IP address. The limits in this table apply to requests that do not include the Digitraffic-User header.
Sources: pages/ohjeita-en.md:139-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Taulukon rajat koskevat kyselyitä, joissa ei ole Digitraffic-User-otsikkoa. Jos raja ylittyy, palvelu palauttaa virhekoodin 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: Error code `406`. Compression is mandatory on all interfaces except weather camera images. To allow it, send the `Accept-Encoding: gzip` header; most libraries add it automatically.
Sources: pages/ohjeita-en.md:119-125

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi ja poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-77

## mn-05
Answer: On 31 August 2017 (31.8.2017). The interfaces had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:1-16

## mn-06
Answer: The capital region (PKS) travel time system shut down on 29.12.2017. The affected endpoints were:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- The history in `/api/v1/data/fluency-history/{id}` ended on 29.12.
- `/api/v1/data/free-flow-speeds`: its PKS free-flow speeds had not been updated since 2010 and will not be. Its LAM station data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: Production was updated on 3.10.2017 between 10:24 and 11:02. Road (TIE): DPO-188, LAM station data is also available in DATEX II format. Marine (MERI): DPO-196, BETA interfaces got their own controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat sekä menneet junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: Sijaintisyöte gtfs-rt-locations päivitetään 10 sekunnin välein. Muutostiedot gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:601-604

## mn-10
Answer: One Sm5 unit is the size of six subsectors.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tankkeri (alkuperäiset arvot 80–89) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The documents do not name a page size outright, but the example response shows `"limit": 500`. Paging is cursor-based: you fetch the next page with `?cursor=<nextCursor-value>`.

To get the whole dataset at once, use the snapshot that is generated every minute. Either append `/all` to the URL (for example `/api/charging-network/v1/locations/statuses/all`) or set `limit=ALL`. With `?limit=ALL` the service returns an HTTP 302 redirect to the snapshot endpoint. Calling `/all` directly is recommended, but the redirect also works. The same applies to the DATEX II endpoints.
Sources: pages/afir-en.md:46-70, pages/afir-en.md:92-100

## mn-14
Answer: Uutta dataa ei enää tule 1.1.2027 alkaen. Rajapinnat `/api/port-call/v1/` poistuvat käytöstä 1.7.2027. Historiatieto on vielä saatavissa. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- **13.4.2027:** muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuvat jo 3.11.2026) sekä kaikki liikennetiedotteiden v1-rajapinnat.
- **13.4.2027:** DATEX II 2.2.3 -rajapinnat. Ne oli aiemmin ilmoitettu poistuviksi 20.10.2026, mutta poisto siirtyi.
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27, _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Aiemmin ilmoitettu päivä oli 20.10.2026, mutta 27.10.2026 julkaistu tiedote siirsi poiston samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:22-24, _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:14-16, _posts/2026-08-18-road-datex2-3-7.md:33

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:14-18

## mn-18
Answer: Laskennallinen anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not put any personally identifiable information, such as your name or email address, in the header. If you want several apps linked to you, use a nickname, for example `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-38, pages/ohjeita.md:49-52

## mn-20
Answer: NOT DOCUMENTED. Ohjeissa sanotaan vain, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän; taulukon rajat (esim. yleisraja 60/min) koskevat kyselyitä ilman otsikkoa.
Sources: pages/ohjeita.md:136-155, pages/ohjeita-en.md:139-156, _posts/2021-03-30-digitraffic-user-header.md:1-20

## mn-24
Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, which give the deprecation and the planned removal date (e.g. `Sunset: Tue,1 Nov 2022 00:00:00 GMT`). Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98, pages/tukikanavat-en.md:18-21

## mn-21
Answer: NOT DOCUMENTED. The only related statement is that the open data is under the Creative Commons 4.0 BY licence, which allows both commercial and non-commercial use; no price is mentioned.
Sources: pages/kayttoehdot.md:13-16

## mn-22
Answer: NOT DOCUMENTED. Dokumenteissa ei kuvata OAuth-tunnusta; ainoa maininta on, että Authorization-otsikon käyttö saa kelikamerapyynnöt epäonnistumaan koodilla 400.
Sources: pages/ohjeita-en.md:338-342, pages/ohjeita.md:22-60

## mn-23
Answer: NOT DOCUMENTED. Nothing describes bearer tokens; the only related statement is that sending an Authorization header makes weathercam requests fail with code 400.
Sources: pages/ohjeita-en.md:338-342