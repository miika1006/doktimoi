## mn-01
Answer: You can make 5 requests per minute to MQTT without the Digitraffic-User header, counted per IP address. Requests over the limit get error code 429. You can make more requests if you send the header.
Sources: pages/ohjeita-en.md:137-157

## mn-02
Answer: Kelikamerakuviin saa tehdä enintään 60 kyselyä minuutissa ilman Digitraffic-User-otsikkoa. Raja lasketaan IP-osoitteittain. Jos raja ylittyy, palvelu palauttaa virhekoodin 429. Otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:138-155

## mn-03
Answer: You get error code 406. Compression is mandatory on all interfaces except weather camera images. To allow it, send the header `Accept-Encoding: gzip`.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Vanha versio on saatavilla vielä kuusi kuukautta. Sen jälkeen se poistetaan palvelusta. Uuden version julkaisun yhteydessä vanha rajapinta merkitään vanhentuneeksi. Tänä aikana sen tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:67-75; pages/ohjeita-en.md:71-80

## mn-05
Answer: They reached end of life on 31 August 2017 (31.8.2017). They had provided road traffic data for almost 10 years.
Sources: _posts/2017-08-31-old-api-eol.md:1-16

## mn-06
Answer: The system was shut down on 29.12.2017. These endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}`: the history ends on 29.12.
- `/api/v1/data/free-flow-speeds`: the capital region free-flow speeds have not been updated since 2010 and will not be updated. The TMS (LAM) point data in this endpoint keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:1-32

## mn-07
Answer: The update ran from 10:24 to 11:02. It had two changes:
- Road (TIE): DPO-188, TMS (LAM) station data is now also available in Datex II format.
- Marine (MERI): DPO-196, BETA interfaces got their own Controller.
Sources: _posts/2017-10-03-release.md:1-31

## mn-08
Answer: Paketti generoidaan uudelleen päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:590-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumatiedot ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit takes up six subsectors. For comparison, Sm1, Sm2 and Sm4 take four, and one IC, P or S carriage takes one.
Sources: pages/pysahdyssektorit-en.md:28-31

## mn-11
Answer: Tyyppikoodit 80–89 muunnetaan arvoon 80 (Tankkeri).
Sources: pages/ais-kuvaus.md:26-39

## mn-12
Answer: Eivät näy. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500 (the `limit` field), but it may change as the amount of data grows. Paging is cursor-based: add `?cursor=<nextCursor>` to get the next page.

To get the whole dataset at once, use the snapshot, which is generated every minute. Either append `/all` to the URL, for example `/api/charging-network/v1/locations/statuses/all`, or set `limit=ALL`. With `?limit=ALL` the service returns an HTTP 302 redirect to the snapshot endpoint. Using the `/all` endpoint directly is recommended. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:46-110

## mn-14
Answer: Port Call v1 -rajapinnoista (`/api/port-call/v1/`) ei tule uutta dataa 1.1.2027 alkaen. Rajapinnat poistuvat käytöstä 1.7.2027. Historiatieto on saatavilla siihen asti. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:1-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- **13.4.2027:** muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuvat jo 3.11.2026) ja kaikki liikennetiedotteiden v1-rajapinnat.
- **13.4.2027:** DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat (`/api/port-call/v1/`). Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:14-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin ilmoitettu poistopäivä oli 20.10.2026, mutta 27.10.2026 julkaistu tiedote siirsi poiston samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:20-27; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:1-17; _posts/2026-08-18-road-datex2-3-7.md:27-33

## mn-17
Answer: Ei ole. SSE-datan jakelu on päättynyt Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:1-22

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (yksikkö km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:48-50

## mn-19
Answer: Do not put any personal or personally identifiable information (PII) in the header, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, for example `Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-62

## mn-20
Answer: NOT DOCUMENTED. Ohjeiden mukaan otsikon kanssa kyselyitä voi tehdä "huomattavasti enemmän", mutta lukuarvoa ei anneta. Ilman otsikkoa rajat ovat esimerkiksi yleisesti 60/min ja MQTT:lle 5/min.
Sources: pages/ohjeita.md:39-45; pages/ohjeita.md:138-155

## mn-24
Answer: Users are told in three ways:
- Deprecations are announced on the Digitraffic status service (status.digitraffic.fi), which you can follow through an ATOM feed.
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are listed on the Support → API changes page.

New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98; pages/tukikanavat-en.md:18-21

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price. They say using the data is free of charge and needs no contract with Fintraffic, but users must follow the open data terms of use (CC 4.0 BY).
Sources: pages/palvelun-esittely.md:45-51; pages/kayttoehdot.md:53-59

## mn-22
Answer: NOT DOCUMENTED. OAuth-tunnusten hakemista ei kuvata. Rajapintoja käytetään ilman tunnistautumista, ja sovellus suositellaan yksilöimään Digitraffic-User-otsikolla. Käyttäjähallinta ja API-avaimet on mainittu vain piilotettuna kehityskohteena (DPO-1680).
Sources: pages/ohjeita.md:39-60; _developments/yleinen-digitraffic-user-management.md:1-15

## mn-23
Answer: NOT DOCUMENTED. The documents do not describe bearer tokens. They say sending an Authorization header makes weathercam requests fail with code 400, and they recommend identifying your app with the Digitraffic-User header. User management and API keys appear only as a hidden planned development.
Sources: pages/ohjeita-en.md:338-342; pages/ohjeita-en.md:46-62; _developments/yleinen-digitraffic-user-management-en.md:1-14