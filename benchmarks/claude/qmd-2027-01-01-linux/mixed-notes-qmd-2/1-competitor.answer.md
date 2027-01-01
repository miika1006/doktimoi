I answered 20 of the 24 questions from the docs. Four are not documented: the request limit with the Digitraffic-User header (mn-20), a per-call price (mn-21), and how to get an OAuth or bearer token (mn-22, mn-23).

## mn-01
Answer: 5 requests per minute, limited per IP address. This limit applies to requests without the Digitraffic-User header; you can make more requests when the header is set.
Sources: pages/ohjeita-en.md:144-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden. Raja koskee kyselyitä, joissa ei ole Digitraffic-User-otsikkoa; otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän.
Sources: pages/ohjeita.md:143-155

## mn-03
Answer: HTTP error code `406`. Compression is mandatory on all interfaces except weather camera images. To allow it, send `Accept-Encoding: gzip`.
Sources: pages/ohjeita-en.md:117-125

## mn-04
Answer: Kuusi kuukautta uuden version julkaisusta, minkä jälkeen vanha versio poistetaan palvelusta. Vanhentuneen rajapinnan tietoturva- ja virheenkorjauksia harkitaan tänä aikana tapauskohtaisesti.
Sources: pages/ohjeita.md:67-75

## mn-05
Answer: On 31 August 2017. The old interfaces had provided road traffic data for almost 10 years, and the replacements are the new REST interfaces.
Sources: _posts/2017-08-31-old-api-eol.md:14-20

## mn-06
Answer: The system was shut down on 29.12.2017.
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- The history in `/api/v1/data/fluency-history/{id}` ends on 29.12.
- `/api/v1/data/free-flow-speeds` still contains the capital region's free-flow speeds, but those have not updated since 2010 and will not update. The traffic measurement (LAM) point data in this endpoint keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-29

## mn-07
Answer: The production applications were updated on 3.10.2017 between 10:24 and 11:02.
- Road: DPO-188, traffic measurement (LAM) station data also in Datex II format.
- Marine: DPO-196, a separate controller for the BETA interfaces.
Sources: _posts/2017-10-03-release.md:2,14-24

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneisyyden junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:578-596

## mn-09
Answer: Sijaintisyöte gtfs-rt-locations päivittyy 10 sekunnin välein. Muutostiedot gtfs-rt-updates (muutokset, ennusteet, toteumat ja perumiset) päivittyvät minuutin välein. Vastaava GTFS-paketti on gtfs-passenger-stops.zip.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: Six subsectors per Sm5 unit. For comparison, an Sm1, Sm2 or Sm4 unit takes four, and an IC, P or S carriage takes one.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Tankkerin alkuperäiset arvot 80–89 muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-39

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size is currently fixed at 500 and may change as the data grows. Pagination uses a cursor: pass `?cursor=<nextCursor>`, and when `nextCursor` is null or missing there are no more pages.

For the whole dataset, use the snapshot file, which is generated every minute. Either append `/all` to the URL (e.g. `/api/charging-network/v1/locations/statuses/all`) or set `limit=ALL`. `?limit=ALL` returns an HTTP 302 redirect to the `/all` snapshot endpoint, so calling the snapshot endpoint directly is recommended. The same applies to the Datex II endpoints.
Sources: pages/afir-en.md:46-110

## mn-14
Answer: Uutta dataa ei tule enää 1.1.2027 alkaen, mutta historiatieto on vielä saatavilla. Rajapinnat `/api/port-call/v1/` poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- **13.4.2027:** muut säätietojen v1-rajapinnat kuin ennusteet (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026).
- **13.4.2027:** kaikki liikennetiedotteiden v1-rajapinnat.
- **13.4.2027:** DATEX II 2.2.3 -rajapinnat.
- **1.7.2027:** Port Call v1 -rajapinnat `/api/port-call/v1/`. Niihin ei tule uutta dataa 1.1.2027 alkaen.
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-24; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Alun perin tuen ilmoitettiin loppuvan 20.10.2026, mutta poisto siirrettiin samaan päivään liikennetiedotteiden v1-rajapintojen kanssa.
Sources: _posts/2026-10-27-road-deprecated-apis.md:23-24; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15

## mn-17
Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: Anturi KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (tunniste 5122, yksikkö km/h). Suunnan 2 vastaava anturi on 5125.
Sources: pages/lam.md:45-50

## mn-19
Answer: No personal information (PII), such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, e.g. `Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-38,54-57

## mn-20
Answer: NOT DOCUMENTED. Dokumentaatio antaa vain rajat ilman otsikkoa ja sanoo, että otsikon kanssa kyselyitä voi tehdä huomattavasti enemmän, mutta ei kerro lukua.
Sources: pages/ohjeita.md:143-155; pages/ohjeita-en.md:44-48,144-156

## mn-24
Answer: Deprecation notices are given through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98

## mn-21
Answer: NOT DOCUMENTED. The documents give no per-call price; they say the data is open and free to use without a contract, and that the CC 4.0 BY licence allows commercial use if the source is credited.
Sources: pages/palvelun-esittely-en.md:46-52; pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. Dokumentit eivät kuvaa OAuth-tunnusta; ne kertovat vain, että Authorization-otsikko aiheuttaa kelikamerapyyntöjen epäonnistumisen koodilla 400, ja käyttäjähallinta ja API-avaimet ovat kehityslistalla.
Sources: pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; they only say that an Authorization header makes weathercam requests fail with code 400, and that user management and API keys are a planned development item.
Sources: pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14