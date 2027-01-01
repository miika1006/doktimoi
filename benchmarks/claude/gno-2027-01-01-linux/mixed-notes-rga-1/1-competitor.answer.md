I answered all 24 questions from the corpus. Four of them are not documented: mn-20, mn-21, mn-22 and mn-23.

## mn-01
Answer: 5 requests per minute, counted per IP address. The limits in the table apply to requests without the Digitraffic-User header; you can make more requests when the header is set.
Sources: pages/ohjeita-en.md:137-156

## mn-02
Answer: 60 kyselyä minuutissa IP-osoitetta kohden ("Kelikamerakuvat"). Ilman otsikkoa rajat ylittävään kyselyyn palvelu vastaa virhekoodilla 429.
Sources: pages/ohjeita.md:136-155

## mn-03
Answer: You get error code `406`. Compression is mandatory on all interfaces except weather camera images. To allow it, send `Accept-Encoding: gzip` (most libraries add this automatically).
Sources: pages/ohjeita-en.md:117-135

## mn-04
Answer: Kuusi kuukautta. Kun uusi versio julkaistaan, vanha merkitään vanhentuneeksi ja poistetaan palvelusta kuuden kuukauden jälkeen. Tänä aikana vanhan rajapinnan tietoturva- ja virheenkorjauksia harkitaan tapauskohtaisesti.
Sources: pages/ohjeita.md:62-75; pages/ohjeita-en.md:67-80

## mn-05
Answer: On 31 August 2017. They had provided road traffic data for almost 10 years, and the new REST interfaces replaced them.
Sources: _posts/2017-08-31-old-api-eol.md:14-22

## mn-06
Answer: The system stopped on 29 December 2017, and these endpoints stopped providing current travel time data:
- `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}` stopped updating.
- `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}` stopped updating.
- `/api/v1/data/fluency-history/{id}` history ends on 29 December.
- `/api/v1/data/free-flow-speeds`: its capital region free-flow speeds have not updated since 2010 and will not update, but its LAM (traffic measurement station) data keeps updating.
Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mn-07
Answer: The production update ran on 3 October 2017 from 10:24 to 11:02.
- Road: DPO-188, LAM station data also in DATEX II format.
- Marine: DPO-196, a separate controller for BETA interfaces.
Sources: _posts/2017-10-03-release.md:1-26

## mn-08
Answer: Paketti generoidaan uusiksi päivittäin noin klo 5:00. Se sisältää kaikki tulevaisuuden junat ja menneet junat viimeiseltä seitsemältä päivältä.
Sources: pages/rautatieliikenne.md:588-596

## mn-09
Answer: gtfs-rt-locations (junien sijainnit) päivitetään 10 sekunnin välein. gtfs-rt-updates (muutostiedot, ennusteet, toteumat ja perumiset) päivitetään minuutin välein.
Sources: pages/rautatieliikenne.md:598-604

## mn-10
Answer: One Sm5 unit is six subsectors.
Sources: pages/pysahdyssektorit-en.md:26-31

## mn-11
Answer: Arvot 80–89 (tankkeri) muunnetaan arvoksi 80.
Sources: pages/ais-kuvaus.md:26-40

## mn-12
Answer: Eivät. Kaikki kalastusalukset (alustyyppi 30) on suodatettu pois aineistosta.
Sources: pages/ais-kuvaus.md:22-24

## mn-13
Answer: The page size (the `limit` field) is currently fixed at 500, but it may change as data grows. To get the whole dataset, fetch the snapshot file, which is generated every minute:
- Append `/all` to the URL, e.g. `/api/charging-network/v1/locations/statuses/all`. This is the recommended way.
- Or set `limit=ALL`. This returns an HTTP 302 redirect to the `/all` snapshot endpoint.
- The same applies to the DATEX II endpoints, e.g. `.../statuses/datex2-3.6/all`.
Sources: pages/afir-en.md:85-110

## mn-14
Answer: 1.1.2027 alkaen /api/port-call/v1/ -rajapinnoista ei tule enää uutta dataa, mutta historiatieto on vielä saatavissa. Rajapinnat poistuvat käytöstä 1.7.2027. Korvaavat v2-rajapinnat ovat jo käytössä, mutta niiden tietosisältö on erilainen.
Sources: _posts/2026-11-13-port-call-v1.md:15-22

## mn-15
Answer: Vuonna 2027 poistuvat:
- 13.4.2027: muut säätietojen v1-rajapinnat (ennusteiden v1-rajapinnat poistuivat jo 3.11.2026).
- 13.4.2027: kaikki liikennetiedotteiden v1-rajapinnat.
- 13.4.2027: DATEX II 2.2.3 -rajapinnat.
- 1.7.2027: /api/port-call/v1/ -rajapinnat (niistä ei tule uutta dataa 1.1.2027 alkaen).
Sources: _posts/2026-10-27-road-deprecated-apis.md:15-27; _posts/2026-11-13-port-call-v1.md:19-22

## mn-16
Answer: 13.4.2027. Aiemmin ilmoitettiin poistumispäiväksi 20.10.2026, mutta poisto siirtyi samaan päivään liikennetiedotteiden v1-rajapintojen kanssa. Tilalle tulevat DATEX II 3.5 ja 3.7 -rajapinnat.
Sources: _posts/2026-10-27-road-deprecated-apis.md:23-24,75-79; _posts/2026-05-08-road-datex-2-2-3-end-of-life.md:15-17

## mn-17
Answer: Ei ole. SSE-rajapinta `/api/sse/v1/measurements` merkittiin poistuvaksi 27.10.2026. Se ei enää vastaanota uutta dataa, eikä sille ole korvaavaa tietolähdettä.
Sources: _posts/2026-10-21-marine-sse-data-end-of-life.md:15-18

## mn-18
Answer: Anturi 5122, KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1 (km/h). Suunnan 2 vastine on 5125.
Sources: pages/lam.md:45-50

## mn-19
Answer: Do not put any personal information (PII), such as a person's name or email address. If you want your apps linked to you, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
Sources: pages/ohjeita-en.md:34-57

## mn-20
Answer: NOT DOCUMENTED. Ohjeiden mukaan kyselyitä voi tehdä "huomattavasti enemmän", kun otsikko on mukana, ja taulukon rajat koskevat vain kyselyitä ilman otsikkoa, mutta tarkkaa lukua ei kerrota.
Sources: pages/ohjeita.md:37-41,143-155; _posts/2024-12-03-api-throttles-turned-on.md:16-20; _posts/2021-03-30-digitraffic-user-header.md:17-20

## mn-24
Answer:
- Deprecations are announced through the Digitraffic status service (status.digitraffic.fi).
- Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
- Deprecated APIs and their sunset dates are also listed on the Support → API changes page.
- New API versions are announced on the website and in the road, marine and rail Google Groups.
Sources: pages/ohjeita-en.md:82-98

## mn-21
Answer: NOT DOCUMENTED. The documents say using the data is free and needs no contract, and the CC 4.0 BY license allows commercial use with attribution; no per-call price is given.
Sources: pages/palvelun-esittely-en.md:46-52; pages/kayttoehdot-en.md:12-14

## mn-22
Answer: NOT DOCUMENTED. Dokumentaatiossa ei kuvata OAuth-tunnuksia. Siinä kerrotaan vain, että kelikamerakuvien haku ei tue Authorization-otsikkoa (se aiheuttaa virheen 400), ja käyttäjänhallinta ja API-avaimet mainitaan piilotettuna kehityskohteena.
Sources: pages/ohjeita.md:386-390; _developments/yleinen-digitraffic-user-management-en.md:1-14

## mn-23
Answer: NOT DOCUMENTED. The documents describe no bearer-token authentication; they only say the Authorization header makes weathercam requests fail with code 400, and list user management and API keys as a hidden planned development.
Sources: pages/ohjeita-en.md:338-342; _developments/yleinen-digitraffic-user-management-en.md:1-14