# Blind review: course-fi

## cf-01

**Question:** Olen palauttanut osista 0–5 yhteensä 100 tehtävää. Minkä arvosanan ja montako opintopistettä niillä saa, ja nostaako hyvä koetulos arvosanaa?

**Reference:** Arvosana 3 ja 5 op (raja 94, seuraava 105). Koe ei vaikuta arvosanaan, mutta se pitää läpäistä, jos haluaa virallisen suoritusmerkinnän.

### D-282158

> Answer: 100 tehtävää riittää arvosanaan 3 ja 5 opintopisteeseen. Arvosanaan 3 tarvitaan 94 tehtävää ja arvosanaan 4 tarvitaan 105. Tehtävät lasketaan osien 0–5 kaikista tehdyistä tehtävistä, myös tähdellä merkityistä. Hyvä koetulos ei nosta arvosanaa, koska koe ei vaikuta arvosanaan. Koe kuuluu kuitenkin kurssiin, jos haluat virallisen suoritusmerkinnän, ja hyväksytty suoritus edellyttää kokeen läpäisyä. Läpäisyyn riittää 75 % kokeen pisteistä. Kokeeseen voi osallistua vasta, kun tehtäviä on tehty riittävästi 5 opintopisteen suoritukseen.
> Sources: 0/osa0a.md:48-64

### D-464b96

> Answer: 100 tehtävää ylittää 94 tehtävän rajan mutta ei 105:n rajaa, joten saat arvosanan 3 ja 5 opintopistettä. Rajat ovat 72 → 1, 83 → 2, 94 → 3, 105 → 4 ja 116 → 5, ja kaikista riveistä saa 5 op. Laskuun otetaan mukaan kaikki osien 0–5 tehtävät, myös tähdellä merkityt. Koe ei vaikuta arvosanaan, joten hyvä koetulos ei nosta sitä. Virallinen suoritusmerkintä kuitenkin vaatii kokeen läpäisyä, ja siihen riittää 75 % kokeen pisteistä. Kokeeseen pääsee vasta, kun 5 op:n suoritukseen tarvittavat tehtävät on tehty.
> Sources: 0/osa0a.md:48-65

### D-496b99

> Answer: 100 tehtävää ylittää 94 tehtävän rajan mutta ei 105:n rajaa, joten saat arvosanan 3 ja 5 opintopistettä. Laskuun otetaan mukaan kaikki osien 0–5 tehdyt tehtävät, myös tähdellä merkityt. Hyvä koetulos ei nosta arvosanaa, koska koe ei vaikuta arvosanaan. Virallinen suoritusmerkintä vaatii kuitenkin kokeen läpäisemisen, ja siihen riittää 75 % kokeen pisteistä. Kokeeseen voi osallistua vasta, kun tehtäviä on tehty riittävästi 5 opintopisteen suoritukseen.
> Sources: 0/osa0a.md:48-64

### D-52d82b

> Answer: 100 tehtävää riittää arvosanaan 3 ja 5 opintopisteeseen. Arvosanaan 3 tarvitaan vähintään 94 tehtävää ja arvosanaan 4 vähintään 105. Laskuun otetaan mukaan kaikki osien 0–5 tehdyt tehtävät, myös tähdellä merkityt. Hyvä koetulos ei nosta arvosanaa, koska koe ei vaikuta arvosanaan. Virallinen suoritusmerkintä kuitenkin vaatii, että koe on läpäisty. Läpipääsyyn riittää 75 % kokeen pisteistä. Kokeeseen voi osallistua vasta, kun tehtäviä on tehty riittävästi 5 opintopisteen suoritukseen.
> Sources: 0/osa0a.md:48-65

### D-ae8c8d

> Answer: 100 tehtävällä saa 5 opintopistettä ja arvosanan 3. Arvosanan 3 raja on 94 tehtävää ja arvosanan 4 raja 105. Kaikki osien 0–5 tehdyt tehtävät lasketaan mukaan, myös tähdellä merkityt. Koetulos ei nosta arvosanaa, koska koe ei vaikuta arvosanaan. Koe kuuluu kuitenkin viralliseen suoritusmerkintään: hyväksytty suoritus vaatii kokeen läpäisyn, ja siihen riittää 75 % kokeen pisteistä. Kokeeseen voi osallistua vasta, kun tehtäviä on tarpeeksi 5 opintopisteen suoritukseen.
> Sources: 0/osa0a.md:50-65

### D-d87b4e

> Answer: 100 tehtävää riittää arvosanaan 3 ja 5 opintopisteeseen. Arvosanaan 3 tarvitaan vähintään 94 tehtävää ja arvosanaan 4 vähintään 105. Kaikki osien 0–5 tehdyt tehtävät lasketaan, myös tähdellä merkityt. Hyvä koetulos ei nosta arvosanaa, koska koe ei vaikuta arvosanaan. Virallinen suoritusmerkintä kuitenkin vaatii kokeen läpäisyä, ja läpäisyyn riittää 75 % kokeen pisteistä. Kokeeseen voi osallistua vasta, kun tehtäviä on tehty riittävästi 5 opintopisteen suoritukseen.
> Sources: 0/osa0a.md:48-65

### D-f71419

> Answer: 100 tehtävää riittää arvosanaan 3 ja 5 opintopisteeseen. Raja on 94 tehtävää arvosanalle 3 ja 105 tehtävää arvosanalle 4. Laskuun otetaan mukaan kaikki osien 0–5 tehdyt tehtävät, myös tähdellä merkityt. Koetulos ei nosta arvosanaa, koska koe ei vaikuta arvosanaan. Virallinen suoritusmerkintä kuitenkin vaatii kokeen läpäisyn. Kokeeseen pääsee vasta, kun tehtäviä on tarpeeksi 5 opintopisteeseen, ja läpäisyyn riittää 75 % pisteistä.
> Sources: 0/osa0a.md:48-65

## cf-02

**Question:** Lisäsin Viten .env-tiedostoon muuttujan BACKEND_URL, mutta selaimessa se on tyhjä. Miksi?

**Reference:** Selaimelle näkyvän muuttujan nimen pitää alkaa VITE_; muut jäävät tarkoituksella pois bundlesta, etteivät salaisuudet vuoda. Nimeksi siis VITE_BACKEND_URL.

### D-047dda

> Answer: Selaimelle näkyvien ympäristömuuttujien nimen täytyy alkaa etuliitteellä `VITE_`. Ilman etuliitettä muuttuja jää vain palvelinpuolelle eikä päädy bundleen. Tämä on tarkoituksellinen turvallisuustoimenpide, joka estää salaisuuksia vuotamasta vahingossa. Nimeä muuttuja siis esimerkiksi `VITE_BACKEND_URL`. Vite valitsee tiedoston moden mukaan: `npm run dev` käyttää tiedostoja `.env` ja `.env.development`, ja `npm run build` käyttää tiedostoja `.env` ja `.env.production`.
> Sources: 7/osa7d.md:307-342

### D-8e43ac

> Answer: Selaimelle näkyvien muuttujien nimen täytyy alkaa etuliitteellä `VITE_`. Ilman etuliitettä muuttuja jää vain palvelinpuolelle eikä päädy bundleen. Tämä on tarkoituksellinen turvatoimi, joka estää salaisuuksien vuotamisen. Nimeä muuttuja muotoon `VITE_BACKEND_URL` ja lue se koodissa `import.meta.env.VITE_BACKEND_URL`. Huomaa, että `npm run dev` käyttää tiedostoja `.env` ja `.env.development`, ja `npm run build` tiedostoja `.env` ja `.env.production`.
> Sources: 7/osa7d.md:309-342; 2/osa2e.md:635-640

### D-9249b5

> Answer: Vite näyttää selaimelle vain ne ympäristömuuttujat, joiden nimi alkaa etuliitteellä `VITE_`. Ilman etuliitettä muuttuja jää vain palvelinpuolelle eikä päädy bundleen. Tämä on tarkoituksellinen turvallisuusratkaisu, joka estää salaisuuksia vuotamasta. Nimeä muuttuja muotoon `VITE_BACKEND_URL` ja lue se koodissa `import.meta.env.VITE_BACKEND_URL`. `npm run dev` lukee tiedostot `.env` ja `.env.development`, ja `npm run build` lukee tiedostot `.env` ja `.env.production`.
> Sources: 7/osa7d.md:307-342; 2/osa2e.md:633-640

### D-bc4e0b

> Answer: Vite vie selaimelle vain ne ympäristömuuttujat, joiden nimi alkaa etuliitteellä `VITE_`. Ilman etuliitettä muuttuja jää palvelinpuolelle, eikä sitä sisällytetä bundleen. Tämä on tarkoituksellinen turvallisuustoimenpide, joka estää salaisuuksia vuotamasta vahingossa. Nimeä muuttuja muotoon `VITE_BACKEND_URL` ja lue se koodissa `import.meta.env.VITE_BACKEND_URL`. Vite valitsee tiedostot moden mukaan: `npm run dev` käyttää tiedostoja .env ja .env.development, ja `npm run build` käyttää tiedostoja .env ja .env.production.
> Sources: 7/osa7d.md:307-342; 2/osa2e.md:627-640

### D-d5c813

> Answer: Viten muuttuja näkyy selaimessa vain, jos sen nimi alkaa etuliitteellä `VITE_`. Ilman etuliitettä muuttuja jää vain palvelinpuolelle, eikä sitä viedä bundleen. Tämä on tarkoituksellinen turvallisuusratkaisu, joka estää salaisuuksia vuotamasta vahingossa. Nimeä muuttuja siis esimerkiksi `VITE_BACKEND_URL`. Huomaa myös tiedostot: `npm run dev` lukee tiedostot `.env` ja `.env.development`, ja `npm run build` lukee tiedostot `.env` ja `.env.production`.
> Sources: 7/osa7d.md:307-342

### D-e389cc

> Answer: Selaimelle näkyvien muuttujien nimen täytyy alkaa etuliitteellä `VITE_`. Ilman etuliitettä muuttuja jää vain palvelinpuolelle eikä päädy bundleen. Tämä on tietoinen turvallisuustoimenpide, joka estää salaisuuksien vuotamisen. Nimeä muuttuja muotoon `VITE_BACKEND_URL` ja lue se koodissa `import.meta.env.VITE_BACKEND_URL`. Vite valitsee tiedostot moden mukaan: `npm run dev` käyttää tiedostoja `.env` ja `.env.development`, ja `npm run build` käyttää tiedostoja `.env` ja `.env.production`.
> Sources: 7/osa7d.md:307-342

### D-fb8b7f

> Answer: Selaimessa näkyvien ympäristömuuttujien nimen pitää alkaa etuliitteellä `VITE_`. Ilman etuliitettä muuttuja jää vain palvelinpuolelle eikä päädy bundleen. Tämä on tarkoituksellinen turvallisuusratkaisu, jolla estetään salaisuuksien vuotaminen. Nimeä muuttuja esimerkiksi `VITE_BACKEND_URL` ja lue se koodissa muodossa `import.meta.env.VITE_BACKEND_URL`. `npm run dev` käyttää tiedostoja `.env` ja `.env.development`, ja `npm run build` tiedostoja `.env` ja `.env.production`.
> Sources: 7/osa7d.md:307-342

## cf-03

**Question:** Vie Fly.io myös .env-tiedostoni palvelimelle, vaikka se on .gitignoressa? Miten sen estää ja miten tietokannan osoite annetaan silloin?

**Reference:** Kyllä vie, koska Fly.io ei käytä gitiä. Estä se .dockerignore-tiedostolla, jossa on rivi .env, ja aseta arvo komennolla fly secrets set MONGODB_URI=...

### D-39b24d

> Answer: Kyllä vie. Fly.io ei käytä gitiä, joten `.gitignore` ei vaikuta, ja `.env` siirtyy palvelimelle. Tietoturvallisempi tapa on luoda projektin juureen `.dockerignore`-tiedosto, jonka sisältö on `.env`. Tietokannan osoite annetaan sen jälkeen komennolla `fly secrets set MONGODB_URI='mongodb+srv://...'`. Jos tämä komento unohtuu, tietokannan osoite on tuotannossa `undefined`. Renderissä muuttuja määritellään dashboardista.
> Sources: 3/osa3c.md:545-563; 3/osa3d.md:89-121

### D-47e003

> Answer: Kyllä vie. Fly.io ei käytä gitiä, joten myös `.env` siirtyy palvelimelle ja sen arvot välittyvät sinne. Turvallisempi tapa on luoda hakemiston juureen tiedosto `.dockerignore`, jonka sisältö on `.env`. Tietokannan osoite annetaan silloin komennolla `fly secrets set MONGODB_URI='mongodb+srv://...'`.
> Sources: 3/osa3c.md:545-561; 3/osa3d.md:87-93

### D-7d1c8d

> Answer: Kyllä vie. Fly.io ei käytä gitiä, joten .env menee palvelimelle ja sen arvot välittyvät sinne. Tietoturvallisempaa on luoda projektin juureen tiedosto `.dockerignore`, jonka sisältö on `.env`. Tietokannan osoite annetaan silloin komennolla `fly secrets set MONGODB_URI='mongodb+srv://...'`.
> Sources: 3/osa3c.md:545-563; 3/osa3d.md:87-93

### D-90b6de

> Answer: Kyllä vie. Fly.io ei käytä gitiä, joten myös `.env` siirtyy palvelimelle ja sen arvot välittyvät sinne. Tietoturvallisempaa on luoda hakemiston juureen tiedosto `.dockerignore`, jonka sisältö on `.env`. Tietokannan osoite annetaan silloin komennolla `fly secrets set MONGODB_URI='mongodb+srv://...'`. Renderissä sama muuttuja asetetaan dashboardin kautta.
> Sources: 3/osa3c.md:545-563

### D-cf915f

> Answer: Kyllä. Fly.io ei käytä gitiä, joten `.env`-tiedosto siirtyy palvelimelle ja muuttujien arvot välittyvät sinne. Tietoturvallisempaa on tehdä hakemiston juureen tiedosto `.dockerignore`, jonka sisältö on `.env`. Tietokannan osoite annetaan silloin komennolla `fly secrets set MONGODB_URI='mongodb+srv://...'`. Renderissä sama muuttuja määritellään dashboardista käsin.
> Sources: 3/osa3c.md:545-563

### D-d1f45a

> Answer: Kyllä vie. Fly.io ei käytä gitiä, joten myös .env-tiedosto menee palvelimelle ja sen arvot välittyvät sinne. Tietoturvallisempi tapa on luoda projektin juureen tiedosto `.dockerignore`, jonka sisältönä on rivi `.env`. Tietokannan osoite annetaan silloin komennolla `fly secrets set MONGODB_URI='mongodb+srv://...'`. Jos tämä komento unohtuu, osoite on palvelimella `undefined`.
> Sources: 3/osa3c.md:545-559; 3/osa3d.md:93-113

### D-e4097d

> Answer: Kyllä vie. Fly.io ei hyödynnä gitiä, joten myös `.env` menee palvelimelle ja ympäristömuuttujien arvot välittyvät sinne. Tietoturvallisempi tapa on tehdä hakemiston juureen tiedosto `.dockerignore`, jonka sisältö on `.env`. Tietokannan osoite asetetaan silloin komennolla `fly secrets set MONGODB_URI='mongodb+srv://...'`. Jos komento unohtuu, tietokannan osoite on tuotannossa `undefined`. Renderissä muuttuja määritellään dashboardista.
> Sources: 3/osa3c.md:545-563; 3/osa3d.md:89-113

## cf-04

**Question:** Käyttäjältä pitää pystyä poistamaan pääsy heti, vaikka hänellä on vielä voimassa oleva kirjautumistoken. Riittääkö lyhyt voimassaoloaika, ja mitä haittaa on toisesta tavasta?

**Reference:** Ei riitä: lyhyt aika vain rajaa käyttöä. Välitön poisto vaatii palvelinpuolen session: tokenit tietokantaan ja tarkistus jokaisella pyynnöllä. Haittana backendin monimutkaisuus ja hieman heikompi suorituskyky.

### D-20c090

> Answer: Lyhyt voimassaoloaika ei poista pääsyä heti. Se vain rajaa ajan, jonka token on käytettävissä. Mitä lyhyempi voimassaolo, sitä turvallisempaa, mutta käyttäjän pitää kirjautua useammin. Välittömästi pääsyn saa poistettua palvelinpuolen sessiolla: jokaisesta myönnetystä tokenista tallennetaan tieto tietokantaan, ja jokaisen API-pyynnön yhteydessä tarkistetaan, onko käyttöoikeus yhä voimassa. Tämän haittoja ovat backendin monimutkaisuus ja pieni vaikutus suorituskykyyn, koska tarkistus tietokannasta on hitaampaa kuin tokenista itsestään. Sessiot tallennetaankin usein esimerkiksi nopeaan Redis-tietokantaan.
> Sources: 4/osa4d.md:235-243; 4/osa4d.md:304-312; 5/osa5a.md:636-640

### D-3fec4b

> Answer: Lyhyt voimassaoloaika ei poista pääsyä heti. Se vain rajaa ajan, jonka vääriin käsiin päätynyt tai estetyn käyttäjän token on käytettävissä. Mitä lyhyempi voimassaolo, sitä turvallisempaa, mutta käyttäjän pitää kirjautua useammin. Välittömään poistoon tarvitaan palvelinpuolen sessio: jokaisesta myönnetystä tokenista tallennetaan tieto tietokantaan, ja jokaisen API-pyynnön yhteydessä tarkistetaan, onko käyttöoikeus voimassa. Silloin oikeuden voi poistaa heti. Haittoja ovat backendin lisääntyvä monimutkaisuus ja pieni vaikutus suorituskykyyn, koska tarkistus tietokannasta on hitaampaa kuin tokenista itsestään. Sessiot tallennetaankin usein nopeaan avain-arvo-tietokantaan, kuten Redisiin.
> Sources: 4/osa4d.md:306-312; 5/osa5a.md:638-640

### D-6d7e58

> Answer: Lyhyt voimassaoloaika ei estä pääsyä heti. Se vain rajaa ajan, jonka väärissä käsissä oleva tai estetyn käyttäjän token toimii. Mitä lyhyempi aika, sitä turvallisempaa, mutta käyttäjän pitää kirjautua useammin. Pääsyn saa poistettua välittömästi palvelinpuolen sessiolla: jokaisesta myönnetystä tokenista tallennetaan tieto tietokantaan, ja jokaisen API-pyynnön yhteydessä tarkistetaan, onko käyttöoikeus yhä voimassa. Tämän tavan haittoja ovat backendiin tuleva lisämonimutkaisuus ja pieni vaikutus suorituskykyyn, koska tarkistus tietokannasta on hitaampaa kuin tokenista itsestään. Sessiot tallennetaan usein nopeaan avain-arvo-tietokantaan, kuten Redisiin.
> Sources: 4/osa4d.md:306-312; 5/osa5a.md:636-640

### D-75d593

> Answer: Lyhyt voimassaoloaika ei poista pääsyä heti. Se vain rajaa ajan, jonka väärinkäytetty tai estettävä token toimii. Mitä lyhyempi aika, sitä turvallisempi ratkaisu, mutta käyttäjän täytyy kirjautua useammin. Välitön poisto onnistuu toisella tavalla, palvelinpuolen sessiolla: jokainen myönnetty token tallennetaan tietokantaan, ja oikeus tarkistetaan jokaisen API-pyynnön yhteydessä. Sen haittoja ovat backendiin tuleva lisämonimutkaisuus ja pieni vaikutus suorituskykyyn, koska tarkistus tietokannasta on hitaampaa kuin tokenista itsestään. Usein sessiot tallennetaankin nopeaan avain-arvo-tietokantaan, kuten Redisiin.
> Sources: 4/osa4d.md:306-312; 5/osa5a.md:638-640

### D-986b09

> Answer: Lyhyt voimassaoloaika (esim. `expiresIn: 60*60` eli tunti) ei poista pääsyä heti. Token toimii voimassaoloaikansa loppuun, joten pääsy rajautuu vain siihen aikaan. Mitä lyhyempi aika, sitä turvallisempaa, mutta käyttäjän pitää kirjautua useammin.
> 
> Toinen tapa on palvelinpuolen sessio: API tallentaa tietokantaan tiedon jokaisesta myönnetystä tokenista ja tarkistaa jokaisen pyynnön yhteydessä, onko käyttöoikeus voimassa. Silloin oikeus voidaan poistaa välittömästi. Haittoina ovat backendiin tuleva lisämonimutkaisuus ja pieni vaikutus suorituskykyyn, koska tarkistus tietokannasta on hitaampi kuin tokenista itsestään. Usein sessiot tallennetaankin nopeaan avain-arvo-kantaan, kuten Redisiin.
> Sources: 4/osa4d.md:235-312; 5/osa5a.md:636-640

### D-ba172b

> Answer: Lyhyt voimassaoloaika (esim. `jwt.sign(..., { expiresIn: 60*60 })`) ei riitä, koska token toimii silti voimassaoloajan loppuun asti. Mitä lyhyempi voimassaolo, sitä turvallisempaa, mutta käyttäjän pitää kirjautua useammin. Pääsyn saa poistettua heti vain palvelinpuolen sessiolla: tieto jokaisesta myönnetystä tokenista talletetaan tietokantaan ja tarkistetaan jokaisen API-pyynnön yhteydessä. Tämän tavan haittoja ovat backendin monimutkaistuminen ja pieni vaikutus suorituskykyyn, koska tarkistus tietokannasta on hitaampaa kuin tokenista itsestään. Siksi sessiot talletetaan usein nopeaan avain-arvo-kantaan, kuten Redisiin.
> Sources: 4/osa4d.md:235-312; 5/osa5a.md:638-640

### D-e93cdd

> Answer: Lyhyt voimassaoloaika ei poista pääsyä heti. Mitä lyhyempi aika on, sitä turvallisempaa, mutta väärissä käsissä token toimii silti, kunnes se vanhenee. Lyhyt aika myös haittaa API:n käyttäjää, koska kirjautuminen pitää tehdä useammin. Välitön poisto onnistuu palvelinpuolen sessiolla: palvelimen tietokantaan tallennetaan tieto jokaisesta myönnetystä tokenista, ja jokaisen pyynnön yhteydessä tarkistetaan, onko käyttöoikeus yhä voimassa. Tämän tavan haittoja ovat backendin monimutkaistuminen ja pieni suorituskykyvaikutus, koska tarkistus tietokannasta on hitaampaa kuin tokenista itsestään. Siksi sessiot talletetaan usein esimerkiksi Redisiin.
> Sources: 4/osa4d.md:237-239; 4/osa4d.md:276; 4/osa4d.md:306-310; 5/osa5a.md:638-640

## cf-05

**Question:** React-testi ei löydä getByText-komennolla tekstiä, joka on samassa elementissä muun tekstin perässä. Miten haen osalla tekstistä?

**Reference:** getByText hakee oletuksena elementtiä, jossa on vain annettu teksti. Lisää optio { exact: false }.

### D-06c50e

> Answer: Lisää komennolle optio: `screen.getByText('...', { exact: false })`. Toinen tapa on `await screen.findByText('...')`. Huomaa, että `findByText` palauttaa promisen, toisin kuin muut ByText-komennot. Jos elementin puuttuminen ei saa aiheuttaa poikkeusta, käytä `queryByText`.
> Sources: 5/osa5c.md:226-259

### D-15615c

> Answer: `getByText` etsii oletuksena elementtiä, joka sisältää vain annetun tekstin. Osalla tekstistä voi hakea kahdella tavalla:
> - lisäoptiolla: `screen.getByText('Does not work anymore :(', { exact: false })`
> - komennolla `await screen.findByText(...)`. Toisin kuin muut ByText-komennot, se palauttaa promisen.
> 
> Lisäksi `queryByText` ei aiheuta poikkeusta, jos elementtiä ei löydy.
> Sources: 5/osa5c.md:206-257

### D-2c352b

> Answer: Anna komennolle lisäoptio: `screen.getByText('...', { exact: false })`. Silloin haku löytää elementin, joka *sisältää* tekstin. Toinen vaihtoehto on komento `findByText`.
> Sources: 5/osa5c.md:228-251

### D-5b7852

> Answer: Anna `getByText`-komennolle optio `{ exact: false }`, esimerkiksi `screen.getByText('Does not work anymore :(', { exact: false })`. Toinen vaihtoehto on komento `findByText`. Ilman näitä testi ei mene läpi, jos `getByText` ei löydä elementtiä, jossa haettu teksti on.
> Sources: 5/osa5c.md:206-251

### D-6b32bd

> Answer: Anna getByText-komennolle lisäoptio `{ exact: false }`, esim. `screen.getByText('Does not work anymore :(', { exact: false })`. Silloin haku löytää elementin, joka *sisältää* tekstin. Toinen tapa on `await screen.findByText(...)`. Huomaa, että toisin kuin muut ByText-komennot, findByText palauttaa promisen.
> Sources: 5/osa5c.md:243-257

### D-ac2519

> Answer: Anna komennolle lisäoptio `{ exact: false }`, esimerkiksi `screen.getByText('Does not work anymore :(', { exact: false })`. Vaihtoehtoisesti voit käyttää komentoa `await screen.findByText(...)`, joka palauttaa promisen. Komento `queryByText` ei heitä poikkeusta, jos elementtiä ei löydy.
> Sources: 5/osa5c.md:225-258

### D-ff2705

> Answer: Anna getByText-komennolle lisäoptio, esimerkiksi `screen.getByText('Does not work anymore :(', { exact: false })`. Toinen tapa on `await screen.findByText(...)`. Huomaa, että findByText palauttaa promisen, toisin kuin muut ByText-komennot.
> Sources: 5/osa5c.md:243-257

## cf-06

**Question:** Playwright-testimme käyttävät samaa tietokantaa ja kaatuilevat satunnaisesti. Mitkä asetukset laitan, että ne ajetaan yksi kerrallaan?

**Reference:** playwright.config.js: fullyParallel: false ja workers: 1. Oletuksena testit ajetaan rinnakkain.

### D-55e85c

> Answer: Lisää tiedostoon playwright.config.js asetukset `fullyParallel: false` ja `workers: 1`. Oletuksena testit ajetaan rinnakkain, mikä aiheuttaa ongelmia yhteistä tietokantaa käytettäessä. Kurssin esimerkissä odotusaikaa lyhennetään samalla asetuksella `timeout: 3000`.
> Sources: 5/osa5d.md:199-211

### D-739b2e

> Answer: Lisää tiedostoon `playwright.config.js` asetukset `fullyParallel: false` ja `workers: 1`. Oletusasetuksilla testit ajetaan rinnakkain, ja yhteinen tietokanta aiheuttaa silloin ongelmia. Kurssin esimerkissä odotusaika lyhennetään samalla asetuksella `timeout: 3000`.
> Sources: 5/osa5d.md:199-211

### D-8cd69b

> Answer: Laita tiedostoon `playwright.config.js` asetukset `fullyParallel: false` ja `workers: 1`. Oletuksena testit ajetaan rinnakkain, mikä aiheuttaa ongelmia yhteistä tietokantaa käytettäessä. Materiaali pienensi samalla odotusajan asetuksella `timeout: 3000`.
> Sources: 5/osa5d.md:199-211

### D-91d600

> Answer: Laita tiedostoon `playwright.config.js` asetukset `fullyParallel: false` ja `workers: 1`. Oletuksena Playwright ajaa testit rinnakkain, mikä aiheuttaa ongelmia, kun testit käyttävät yhteistä tietokantaa. Samassa esimerkissä odotusaika lyhennetään asetuksella `timeout: 3000`, mutta sitä ei tarvita testien sarjallistamiseen.
> Sources: 5/osa5d.md:199-211

### D-b0e7d9

> Answer: Muuta tiedostoa `playwright.config.js` näin: `fullyParallel: false` ja `workers: 1`. Silloin testit ajetaan yksi kerrallaan. Oletuskonfiguraatiolla testit ajetaan rinnakkain, mikä aiheuttaa ongelmia yhteistä tietokantaa käytettäessä. Kurssin esimerkissä on samalla lyhennetty aikakatkaisu asetuksella `timeout: 3000`.
> Sources: 5/osa5d.md:199-211

### D-c4f7d8

> Answer: Laita tiedostoon `playwright.config.js` asetukset `fullyParallel: false` ja `workers: 1`. Oletuksena testit ajetaan rinnakkain, mikä aiheuttaa ongelmia, kun testit käyttävät yhteistä tietokantaa. Kehityksen aikana kurssi lyhentää lisäksi odotusaikaa asetuksella `timeout: 3000`.
> Sources: 5/osa5d.md:199-211

### D-e81034

> Answer: Laita tiedostoon `playwright.config.js` asetukset `fullyParallel: false` ja `workers: 1`. Oletuksena testit ajetaan rinnakkain, mikä aiheuttaa ongelmia, kun testit käyttävät yhteistä tietokantaa. Materiaalin esimerkissä odotusaika lyhennetään samalla muutamaan sekuntiin asetuksella `timeout: 3000`.
> Sources: 5/osa5d.md:199-211

## cf-07

**Question:** Haen muistiinpanot fetchillä Zustand-sovelluksessa. Palvelin vastaa 404, mutta catch-lohkoni ei laukea. Miksi?

**Reference:** fetch ei heitä virhettä virhekoodista, vaan virheenkäsittely pitää tehdä itse (tarkista response.ok ja heitä virhe).

### D-0db2f9

> Answer: `fetch` ei heitä virhettä automaattisesti, vaikka statuskoodi olisi esimerkiksi 404. Virheenkäsittely täytyy tehdä itse, esimerkiksi `if (!response.ok) { throw new Error('Failed to fetch notes') }`.
> Sources: 6/osa6b.md:369; 6/osa6d.md:2230-2234

### D-31f819

> Answer: fetch ei heitä virhettä automaattisesti, vaikka statuskoodi olisi esimerkiksi 404 tai 500. Virheenkäsittely pitää tehdä itse: tarkista `response.ok`, joka on true vain statuskoodeilla 200–299, ja heitä virhe, esim. `if (!response.ok) { throw new Error('Failed to fetch notes') }`.
> Sources: 6/osa6d.md:2226-2240; 6/osa6b.md:357-369

### D-4a9388

> Answer: `fetch` ei heitä virhettä automaattisesti, vaikka statuskoodi olisi esimerkiksi 404 tai 500. `response.ok` on true vain statuskoodeilla 200–299. Tarkista se itse ja heitä virhe: `if (!response.ok) { throw new Error('Failed to fetch notes') }`. Lisäksi data pitää muuntaa käsin komennolla `await response.json()`.
> Sources: 6/osa6b.md:340-371; 6/osa6d.md:2228-2246

### D-56797b

> Answer: `fetch` ei heitä virhettä automaattisesti, vaikka statuskoodi olisi esimerkiksi 404, joten virheenkäsittely pitää tehdä itse. Tarkista `response.ok`, joka on true vain statuskoodeilla 200–299, ja heitä virhe itse: `if (!response.ok) { throw new Error('Failed to fetch notes') }`.
> Sources: 6/osa6b.md:357-375; 6/osa6d.md:2236-2240

### D-5dce03

> Answer: `fetch` ei heitä virhettä automaattisesti, vaikka statuskoodi olisi esimerkiksi 404. `response.ok` on `true` vain statuskoodeilla 200–299, ja muilla koodeilla, kuten 404 tai 500, se on `false`. Virheenkäsittely pitää tehdä itse: `if (!response.ok) { throw new Error('Failed to fetch notes') }`.
> Sources: 6/osa6b.md:369; 6/osa6d.md:2205-2240

### D-8c3fef

> Answer: `fetch` ei heitä virhettä automaattisesti, vaikka vastauksen statuskoodi olisi 404 tai 500. Virheenkäsittely pitää tehdä itse: tarkista `response.ok`, joka on true vain statuskoodeilla 200–299. Jos se on false, heitä virhe, esimerkiksi `if (!response.ok) { throw new Error('Failed to fetch notes') }`.
> Sources: 6/osa6d.md:2230-2240; 6/osa6b.md:369

### D-b3239a

> Answer: fetch ei heitä virhettä automaattisesti, vaikka statuskoodi olisi esimerkiksi 404 tai 500. Silloin `response.ok` on vain `false`, ja se on `true` ainoastaan statuskoodeilla 200–299. Virheenkäsittely pitää tehdä itse, esimerkiksi `if (!response.ok) { throw new Error('Failed to fetch notes') }`.
> Sources: 6/osa6b.md:336-375; 6/osa6d.md:2226-2244

## cf-08

**Question:** TanStack Query hakee datan uudelleen aina, kun palaan selainikkunaan. Mistä se johtuu ja miten sen saa pois?

**Reference:** Se on oletus: stale-tilassa olevat kyselyt päivitetään ikkunan fokuksen vaihtuessa. Pois asetuksella refetchOnWindowFocus: false.

### D-32780a

> Answer: TanStack Queryn kyselyt, joiden tila on stale, päivitetään oletuksena aina, kun window focus vaihtuu. Toiminnon saa pois päältä antamalla kyselylle `refetchOnWindowFocus: false`, esimerkiksi `useQuery({ queryKey: ['notes'], queryFn: getNotes, refetchOnWindowFocus: false })`.
> Sources: 6/osa6c.md:417-435

### D-6dba32

> Answer: TanStack Query hakee datan oletuksena uudelleen, kun palaat toiselta välilehdeltä sovelluksen välilehdelle. Toiminnon saa pois antamalla `useQuery`-kutsulle option `refetchOnWindowFocus: false`.
> Sources: 6/osa6c.md:417-437

### D-76a35b

> Answer: TanStack Query päivittää oletuksena kyselyt, joiden tila on stale, kun ikkunan fokus vaihtuu. Toiminnon saa pois antamalla `useQuery`-kutsulle asetuksen `refetchOnWindowFocus: false`.
> Sources: 6/osa6c.md:417-437

### D-913e48

> Answer: TanStack Query hakee datan oletuksena uudelleen, kun ikkuna saa fokuksen. Toiminnon saa pois antamalla `useQuery`-kutsulle option `refetchOnWindowFocus: false`. Pienillä datamäärillä ylimääräisellä GET-pyynnöllä ei juuri ole merkitystä, mutta joskus se voi rasittaa palvelinta.
> Sources: 6/osa6c.md:371, 6/osa6c.md:424-435

### D-9b8ab2

> Answer: TanStack Queryn oletustoiminta on, että stale-tilassa olevat kyselyt päivitetään, kun window focus vaihtuu. Toiminnon saa pois antamalla useQuery-kutsulle asetuksen `refetchOnWindowFocus: false`.
> Sources: 6/osa6c.md:421-435

### D-9cdcf3

> Answer: TanStack Query päivittää oletuksena ne kyselyt, joiden tila on stale, kun window focus vaihtuu. Toiminnon saa pois antamalla kyselylle asetuksen `refetchOnWindowFocus: false`, esimerkiksi `useQuery({ queryKey: ['notes'], queryFn: getNotes, refetchOnWindowFocus: false })`.
> Sources: 6/osa6c.md:417-435

### D-d03dbe

> Answer: TanStack Query hakee datan oletuksena uudelleen, kun palaat toiselta välilehdeltä sovelluksen välilehdelle. Sen saa pois antamalla `useQuery`-kutsuun option `refetchOnWindowFocus: false`.
> Sources: 6/osa6c.md:417-437

## cf-09

**Question:** Ajoin npm audit fix, mutta yli sata haavoittuvuutta jäi. Miksi se ei korjannut niitä, ja mitä riskiä niiden päivittämisessä on?

**Reference:** Se ei oletuksena päivitä kirjastoa, jonka major-versio muuttuisi. Tällainen päivitys (npm audit fix --force) voi rikkoa sovelluksen.

### D-570bf5

> Answer: `npm audit fix` ei oletuksena päivitä kirjastoa versioon, jonka major-versionumero on kasvanut. Siksi osa haavoittuvuuksista jää. Kaikki korjaukset, myös rikkovat muutokset, saa komennolla `npm audit fix --force`. Riski on, että major-version päivitys voi hajottaa sovelluksen. Esimerkissä korjaus olisi asentanut react-scripts@5.0.0:n, joka on breaking change.
> Sources: 7/osa7e.md:369-393

### D-65bb98

> Answer: `npm audit fix` ei oletuksena päivitä kirjastoa, jonka major-versionumero on kasvanut. Riski on se, että tällainen päivitys voi hajottaa sovelluksen. Kaikki korjaukset, myös rikkovat muutokset, saa tehtyä komennolla `npm audit fix --force`.
> Sources: 7/osa7e.md:369-385

### D-77a2d3

> Answer: `npm audit fix` ei oletuksena päivitä kirjastoa, jonka major-versionumero on kasvanut. Siksi esimerkissä haavoittuvuuksia jäi vielä 104. Tällaisen riippuvuuden päivittäminen voi hajottaa sovelluksen. `npm audit fix --force` tekisi päivityksen, mutta esimerkissä se olisi asentanut uuden react-scripts-version, joka todennäköisesti hajottaisi kehitysympäristön. Siksi korjaukset jätettiin myöhemmäksi.
> Sources: 7/osa7e.md:335-395

### D-7e1f86

> Answer: `npm audit fix` ei oletuksena päivitä kirjastoa, jonka major-versionumero on kasvanut. Tällainen päivitys voi hajottaa sovelluksen. `npm audit fix --force` tekisi päivityksen. Materiaalin esimerkissä sitä ei uskallettu ajaa, koska se olisi asentanut uuden `react-scripts`-version, mikä todennäköisesti olisi hajottanut kehitysympäristön.
> Sources: 7/osa7e.md:383-395

### D-956b25

> Answer: `npm audit fix` ei oletuksena päivitä kirjastoa versioon, jonka major-versionumero on kasvanut. Sellaisen riippuvuuden päivitys voi hajottaa sovelluksen. `npm audit fix --force` tekisi päivitykset, mutta kurssin esimerkissä se olisi asentanut react-scriptsin uuden version, mikä todennäköisesti olisi hajottanut kehitysympäristön. Siksi korjaukset jätettiin myöhemmäksi.
> Sources: 7/osa7e.md:361-395

### D-c77fed

> Answer: `npm audit fix` ei oletuksena päivitä kirjastoa, jonka major-versionumero on kasvanut, koska sellainen päivitys voi rikkoa sovelluksen. Komento `npm audit fix --force` tekisi päivitykset breaking changeineen. Materiaalin esimerkissä se olisi asentanut react-scriptsin uuden version, mikä todennäköisesti olisi hajottanut kehitysympäristön, joten korjaukset jätettiin myöhemmäksi.
> Sources: 7/osa7e.md:369-395

### D-db1b46

> Answer: `npm audit fix` ei oletuksena päivitä kirjastoa, jonka major-versionumero on kasvanut. Tällaisen riippuvuuden päivitys voi hajottaa sovelluksen. `npm audit fix --force` tekisi päivityksen, mutta kurssin esimerkissä se olisi asentanut uuden `react-scripts`-version, joka todennäköisesti hajottaisi kehitysympäristön. Siksi korjaus jätettiin myöhemmäksi.
> Sources: 7/osa7e.md:371-395

## cf-10

**Question:** Supertest-testini .expect('Content-Type', 'application/json') epäonnistuu, vaikka palvelin palauttaa JSONia. Mikä on vikana?

**Reference:** Merkkijonon pitää täsmätä kokonaan, mutta headerissa on myös charset=utf-8. Käytä säännöllistä lauseketta /application\/json/.

### D-1df1b3

> Answer: Kun odotettu arvo on merkkijono, headerin pitää olla täsmälleen sama. Todellinen arvo on kuitenkin `application/json; charset=utf-8`. Käytä regexiä `.expect('Content-Type', /application\/json/)`, jolle riittää, että header sisältää merkkijonon. Vinoviiva on escapattu, jottei sitä tulkita regexin lopetusmerkiksi.
> Sources: 4/osa4b.md:136-152

### D-61bd38

> Answer: Merkkijonona annetun headerin arvon pitää olla täsmälleen sama. Todellinen arvo on `application/json; charset=utf-8`, joten vertailu epäonnistuu. Käytä regexiä `.expect('Content-Type', /application\/json/)`, jolle riittää, että header sisältää merkkijonon.
> Sources: 4/osa4b.md:136-150

### D-69544d

> Answer: Kun arvona on merkkijono, headerin täytyy olla täsmälleen sama. Todellinen arvo on kuitenkin `application/json; charset=utf-8`. Käytä siksi regexiä `.expect('Content-Type', /application\/json/)`, jolle riittää, että header sisältää merkkijonon.
> Sources: 4/osa4b.md:136-152

### D-e328b5

> Answer: Kun arvo annetaan merkkijonona, headerin pitää olla täsmälleen sama. Todellinen arvo on kuitenkin `application/json; charset=utf-8`. Käytä regexiä `.expect('Content-Type', /application\/json/)`, jolle riittää, että header sisältää kyseisen merkkijonon.
> Sources: 4/osa4b.md:136-150

### D-fb2ac3

> Answer: Kun arvo annetaan merkkijonona, headerin pitää olla täsmälleen sama. Todellinen arvo on kuitenkin `application/json; charset=utf-8`, eli siinä on mukana merkistökoodaus. Käytä siksi regexiä, joka hyväksyy headerin, joka sisältää merkkijonon: `.expect('Content-Type', /application\/json/)`.
> Sources: 4/osa4b.md:136-152

### D-fb440b

> Answer: Kun arvo annetaan merkkijonona, headerin pitää olla täsmälleen sama. Todellinen arvo on kuitenkin `application/json; charset=utf-8`. Käytä siksi regexiä: `.expect('Content-Type', /application\/json/)`. Regexille riittää, että header sisältää merkkijonon.
> Sources: 4/osa4b.md:136-152

### D-fbed17

> Answer: Kun arvo annetaan merkkijonona, headerin pitää olla täsmälleen sama. Todellinen arvo on kuitenkin `application/json; charset=utf-8`. Käytä siksi regexiä `.expect('Content-Type', /application\/json/)`, joka hyväksyy headerin, kun se sisältää merkkijonon.
> Sources: 4/osa4b.md:138-152

## cf-11

**Question:** Miten kytken Apollo Clientin välimuistin pois vain yhdeltä kyselyltä?

**Reference:** Anna kyselylle fetchPolicy: 'no-cache'. Saman voi tehdä koko sovellukselle.

### D-08b8a9

> Answer: Anna kyselylle välimuistin käyttöä ohjaavan fetchPolicy-asetuksen arvoksi `no-cache`. Samalla tavalla välimuistin voi kytkeä pois myös koko sovellukselta.
> Sources: 8/osa8d.md:351

### D-0fb852

> Answer: Anna kyselylle `fetchPolicy`-arvoksi `no-cache`. Samalla tavalla välimuistin voi kytkeä pois myös koko sovelluksesta.
> Sources: 8/osa8d.md:351

### D-43b9b3

> Answer: Anna kyselyn `fetchPolicy`-asetukselle arvo `no-cache`. Samalla tavalla välimuistin voi kytkeä pois myös koko sovelluksesta.
> Sources: 8/osa8d.md:351

### D-45810f

> Answer: Anna kyselyn `fetchPolicy`-asetukselle arvo `no-cache`. Samalla tavalla välimuistin voi kytkeä pois myös koko sovellukselta.
> Sources: 8/osa8d.md:351

### D-7b0af5

> Answer: Anna kyselylle `fetchPolicy`-arvoksi `no-cache`. Samalla tavalla välimuistin voi kytkeä pois myös koko sovelluksesta. Materiaali muistuttaa, että vanhentunut data välimuistissa voi aiheuttaa vaikeasti havaittavia bugeja.
> Sources: 8/osa8d.md:351-355

### D-89b2f8

> Answer: Anna kyselylle välimuistia ohjaavan `fetchPolicy`-asetuksen arvoksi `no-cache`. Saman voi tehdä myös koko sovellukselle.
> Sources: 8/osa8d.md:351

### D-c6a0be

> Answer: Anna kyselyn välimuistia ohjaavalle `fetchPolicy`-asetukselle arvo `no-cache`. Saman voi tehdä myös koko sovellukselle.
> Sources: 8/osa8d.md:351

## cf-12

**Question:** GraphQL-skeemassani henkilöllä on kenttä address, mutta tallennetuissa olioissa on vain street ja city. Riittääkö Apollon oletusresolveri, ja pitääkö muillekin kentille kirjoittaa omat?

**Reference:** Ei riitä addressille: sille tarvitaan oma resolveri, joka kokoaa kadun ja kaupungin. Muut kentät (name, phone, id) hoitaa yhä oletusresolveri.

### D-0c4ef7

> Answer: Oletusresolveri ei riitä, koska tallennetuilla olioilla ei ole kenttää `address`. Lisää tyypin `Person` kentälle `address` oma resolveri, joka palauttaa `{ street: root.street, city: root.city }`. Parametri `root` on käsiteltävä henkilöolio. Muille kentille ei tarvitse kirjoittaa omia resolvereita: `name`, `phone` ja `id` palautetaan oletusresolverilla.
> Sources: 8/osa8a.md:520-569

### D-0e7d1d

> Answer: Oletusresolveri ei riitä kentälle `address`. Se palauttaa olion samannimisen kentän arvon `root`-parametrin kautta, eikä tallennetuissa olioissa ole kenttää `address`. Kirjoita tyypin `Person` kentälle `address` oma resolveri, esimerkiksi `address: ({ street, city }) => ({ street, city })`. Muille kentille (name, phone, id) ei tarvitse kirjoittaa omia resolvereita. Omia resolvereita voi määritellä vain osalle kentistä, ja oletusresolveri hoitaa loput.
> Sources: 8/osa8a.md:478-571; 8/osa8a.md:620-642

### D-322c07

> Answer: Oletusresolveri ei riitä, koska tallennetuilla olioilla ei ole kenttää `address`. Tyypin Person kentälle `address` tarvitaan oma resolveri, esimerkiksi `address: ({ street, city }) => ({ street, city })`. Muille kentille ei tarvitse kirjoittaa omia. Kentät name, phone ja id palautetaan oletusresolverilla, sillä omia resolvereita voi määritellä vain osalle kentistä.
> Sources: 8/osa8a.md:509-518; 8/osa8a.md:546-572

### D-416bc7

> Answer: Oletusresolveri ei riitä, koska olioilla ei ole kenttää `address`. Lisää tyypille `Person` resolveri `address: (root) => ({ street: root.street, city: root.city })`. Muille kentille (name, phone, id) ei tarvitse kirjoittaa omia resolvereita, vaan oletusresolveri hoitaa ne. Omia resolvereita voi määritellä vain yksittäisille kentille.
> Sources: 8/osa8a.md:485-509; 8/osa8a.md:545-571

### D-59d54a

> Answer: Oletusresolveri ei riitä, koska tallennetuilla olioilla ei ole kenttää `address`. Lisää tyypille `Person` resolveri `address: ({ street, city }) => ({ street, city })`. Muille kentille, kuten `name`, `phone` ja `id`, omia resolvereita ei tarvita. Oletusresolveri palauttaa olion vastaavan kentän arvon, ja omat resolverit voi määritellä vain osalle kentistä.
> Sources: 8/osa8a.md:509-511; 8/osa8a.md:548-571; 8/osa8a.md:622-640

### D-9923d9

> Answer: Oletusresolveri ei riitä, koska tallennetuilla olioilla ei ole kenttää address. Kirjoita tyypin Person kentälle address oma resolveri, joka muodostaa olion root-parametrin kentistä street ja city, esim. `address: ({ street, city }) => ({ street, city })`. Muille kentille ei tarvitse kirjoittaa omia resolvereita: name, phone ja id hoituvat oletusresolverilla, joka palauttaa olion vastaavan kentän arvon. Omia resolvereita voi määritellä vain osalle kentistä.
> Sources: 8/osa8a.md:509-518; 8/osa8a.md:520-578

### D-cddc13

> Answer: Oletusresolveri ei riitä, koska tallennetuilla olioilla ei ole kenttää `address`. Lisää tyypin `Person` kentälle `address` oma resolveri, joka palauttaa `{ street: root.street, city: root.city }`. Muille kentille ei tarvitse kirjoittaa omia resolvereita: `name`, `phone` ja `id` palautetaan oletusresolverilla. Omia resolvereita voi määritellä vain yksittäisille kentille ja antaa oletusresolverin hoitaa loput.
> Sources: 8/osa8a.md:507-571; 8/osa8c.md:102-108

## cf-13

**Question:** Montako tehtävää GraphQL-osasta pitää tehdä, jotta siitä saa suorituksen, ja mitä muuta merkintä vaatii?

**Reference:** Vähintään 22 tehtävää. Merkintää varten pitää olla ilmoittautunut kyseistä osaa vastaavaan kurssiin (ja merkitä kurssi suoritetuksi palautussovelluksessa).

### D-3f9cd4

> Answer: Suoritukseen tarvitaan vähintään 22 tehtävää. Ne palautetaan palautussovelluksessa osan omaan kurssi-instanssiin (fs-graphql). Lisäksi kurssi pitää merkitä palautussovelluksessa suoritetuksi. Suoritusmerkintää ei voida kirjata, ellet ole ilmoittautunut osaa vastaavaan kurssiin. Osa 8 on 1 opintopisteen laajuinen.
> Sources: 8/osa8e.md:988-998; 0/osa0a.md:73

### D-4e7c19

> Answer: Suoritukseen tarvitaan vähintään 22 tehtävää. Tehtävät palautetaan palautussovelluksessa omaan kurssi-instanssiinsa (fs-graphql), ja kurssi pitää merkitä suoritetuksi siellä. Merkintää ei voida kirjata, ellei ole ilmoittautunut tätä osaa vastaavaan kurssiin.
> Sources: 8/osa8e.md:988-996

### D-768f8d

> Answer: Suoritukseen tarvitaan vähintään 22 tehtävää. Tehtävät palautetaan palautussovelluksessa osan omaan kurssi-instanssiin, ja kurssi merkitään siellä suoritetuksi. Suoritusmerkintää ei voida kirjata, ellet ole ilmoittautunut tätä osaa vastaavaan kurssiin.
> Sources: 8/osa8e.md:990-998

### D-76d434

> Answer: GraphQL-osasta tarvitaan suoritukseen vähintään 22 tehtävää. Ne palautetaan palautussovelluksessa osan omaan kurssi-instanssiin. Lisäksi kurssi pitää merkitä suoritetuksi. Merkintää ei voi kirjata, ellei ole ilmoittautunut tätä osaa vastaavaan kurssiin.
> Sources: 8/osa8e.md:988-998

### D-889b0f

> Answer: Suoritukseen tarvitaan vähintään 22 tehtävää. Tämän osan tehtävät palautetaan palautussovelluksessa omaan kurssi-instanssiinsa. Merkintää varten kurssi merkitään siellä suoritetuksi. Merkintää ei voida kirjata, ellet ole ilmoittautunut osaa vastaavaan kurssiin (osa 8: 1 op, CSM14113).
> Sources: 8/osa8e.md:988-996; 0/osa0a.md:74

### D-a261c3

> Answer: Suoritukseen tarvitaan vähintään 22 tehtävää. Osan tehtävät palautetaan omaan kurssi-instanssiinsa palautussovelluksessa, ja kurssi merkitään siellä suoritetuksi. Suoritusmerkintää ei voida kirjata, ellet ole ilmoittautunut osaa vastaavaan kurssiin. Osa 8 on laajuudeltaan 1 op.
> Sources: 8/osa8e.md:988-998; 0/osa0a.md:75-77

### D-ec8167

> Answer: Suoritukseen tarvitaan vähintään 22 tehtävää. Ne palautetaan palautussovelluksessa osan omaan kurssi-instanssiin (fs-graphql). Merkintää varten kurssi pitää merkitä suoritetuksi. Lisäksi pitää olla ilmoittautunut tätä osaa vastaavaan kurssiin, muuten merkintää ei voida kirjata. Osan laajuus on 1 op.
> Sources: 8/osa8e.md:988-998; 0/osa0a.md:72-74

## cf-14

**Question:** Lisäsin Mongoose-skeeman username-kenttään unique: true, mutta kantaan menee silti samoja nimiä. Mistä se voi johtua?

**Reference:** Kannassa on todennäköisesti jo kaksoiskappaleita, jolloin indeksiä ei muodosteta. Poista ne, niin indeksi syntyy.

### D-09d34a

> Answer: Jos kannassa on jo dokumentteja, jotka rikkovat yksikäsitteisyysehtoa, indeksiä ei muodosteta. Poista päällekkäiset dokumentit, esimerkiksi testin kahdesti lisäämä käyttäjä `root`, jotta tietokanta on eheä. Sen jälkeen indeksi muodostuu.
> Sources: 4/osa4c.md:379

### D-199576

> Answer: Yksikäsitteisyysindeksiä ei muodosteta, jos tietokannassa on jo dokumentteja, jotka rikkovat ehdon. Varmista siis, että kanta on eheä, ja poista ensin päällekkäiset dokumentit. Kurssin esimerkissä testi oli lisännyt käyttäjän root kahdesti, ja ne piti poistaa, jotta indeksi muodostui.
> Sources: 4/osa4c.md:379

### D-71d75b

> Answer: Yksikäsitteisyysindeksiä ei muodosteta, jos kannassa on jo dokumentteja, jotka rikkovat yksikäsitteisyysehtoa. Poista ensin päällekkäiset käyttäjät, esimerkiksi testin kahteen kertaan lisäämät root-käyttäjät, ja varmista, että kanta on eheässä tilassa. Silloin indeksi muodostuu ja koodi toimii. Kurssi käsittelee lisäksi errorHandlerissa virheen `MongoServerError`, jonka viestissä on `E11000 duplicate key error`, ja vastaa statuksella 400.
> Sources: 4/osa4c.md:356-399

### D-76ae2f

> Answer: Yksikäsitteisyysindeksiä ei muodosteta, jos kannassa on jo dokumentteja, jotka rikkovat ehtoa. Varmista siis ennen indeksin lisäämistä, että kanta on eheässä tilassa, ja poista kaksoiskappaleet, kuten testin kahteen kertaan lisäämät `root`-käyttäjät. Huomaa myös, että Mongoosen validaatiot eivät huomaa indeksin rikkoutumista. Virhe on tyyppiä `MongoServerError` (E11000 duplicate key error) eikä `ValidationError`, joten virheenkäsittelijää pitää laajentaa.
> Sources: 4/osa4c.md:356-398

### D-8bf8ff

> Answer: Jos kannassa on jo dokumentteja, jotka rikkovat yksikäsitteisyysehtoa, indeksiä ei muodosteta. Poista duplikaatit, jotta kanta on eheä ja indeksi syntyy. Materiaalin esimerkissä testi oli lisännyt käyttäjän `root` kahdesti. Mongoosen validaatiot eivät myöskään huomaa indeksin rikkoutumista. Rikkomuksesta tulee `ValidationError`in sijaan `MongoServerError` (E11000 duplicate key error), joka pitää käsitellä virheenkäsittelijässä erikseen.
> Sources: 4/osa4c.md:356-397

### D-deb47b

> Answer: `unique: true` ei ole Mongoose-validointi, vaan se luo kokoelmaan yksikäsitteisyyden takaavan indeksin. Jos kannassa on jo dokumentteja, jotka rikkovat ehdon, indeksiä ei muodosteta. Poista siksi duplikaatit, jotta kanta on eheässä tilassa ja indeksi syntyy. Indeksin rikkoutuminen ei myöskään näy ValidationErrorina, vaan virheenä `MongoServerError` (E11000 duplicate key error). Se pitää käsitellä virheenkäsittelijässä erikseen.
> Sources: 4/osa4c.md:353-392

### D-f03f3e

> Answer: Todennäköisesti uniikki-indeksiä ei ole muodostettu. Jos kannassa on jo dokumentteja, jotka rikkovat yksikäsitteisyysehdon, indeksiä ei luoda. Poista päällekkäiset dokumentit ja varmista, että kanta on eheässä tilassa. Materiaalin esimerkissä testi oli lisännyt käyttäjän root kahdesti. Huomaa myös, että indeksin rikkoutumisesta tulee MongoServerError eikä ValidationError, joten virheenkäsittelijää pitää laajentaa.
> Sources: 4/osa4c.md:356-381

## cf-15

**Question:** Projektin build:ui-skripti kopioi frontendin backendiin, mutta Windows-koneellani se ei toimi. Mitä teen?

**Reference:** Käytä PowerShell-versiota skriptistä (Remove-Item, Copy-Item). Tarkista, että terminaali on PowerShell eikä Command Prompt; Git Bashissa Linux-komennot voivat toimia.

### D-3abcc3

> Answer: Skriptin shell-komennot eivät toimi natiivisti Windowsissa. Käytä PowerShell-versiota:
> `"build:ui": "@powershell Remove-Item -Recurse -Force dist && cd ../frontend && npm run build && @powershell Copy-Item dist -Recurse ../backend"`.
> Varmista, että terminaalisi on PowerShell eikä esimerkiksi Command Prompt. Git Bashilla tai muulla Linuxia matkivalla ympäristöllä voit ehkä ajaa myös Linux-komennot.
> Sources: 3/osa3b.md:349-361

### D-451c27

> Answer: Skriptin shell-komennot eivät toimi Windowsin PowerShellissä. Käytä tätä muotoa: `"build:ui": "@powershell Remove-Item -Recurse -Force dist && cd ../frontend && npm run build && @powershell Copy-Item dist -Recurse ../backend"`. Jos se ei toimi, tarkista, että kehitysympäristösi terminaali on PowerShell eikä esimerkiksi Command Prompt. Git Bashilla tai muulla Linuxia matkivalla terminaalilla Linuxin komennot voivat toimia myös Windowsissa. Polut riippuvat frontendin ja backendin hakemistojen sijainnista.
> Sources: 3/osa3b.md:353-361

### D-52b39b

> Answer: Skriptin shell-komennot `rm -rf` ja `cp -r` eivät toimi natiivisti Windowsissa. Käytä PowerShell-muotoa: `"build:ui": "@powershell Remove-Item -Recurse -Force dist && cd ../frontend && npm run build && @powershell Copy-Item dist -Recurse ../backend"`. Polut riippuvat frontend- ja backend-hakemistojen sijainnista.
> Sources: 3/osa3b.md:341-359

### D-5bee48

> Answer: Skriptin shell-komennot eivät toimi natiivisti Windowsilla. Käytä PowerShell-versiota: `"build:ui": "@powershell Remove-Item -Recurse -Force dist && cd ../frontend && npm run build && @powershell Copy-Item dist -Recurse ../backend"`. Jos se ei toimi, tarkista, että terminaali on PowerShell eikä esimerkiksi Command Prompt. Git Bashissa tai muussa Linuxia matkivassa ympäristössä Linuxin kaltaiset komennot voivat myös toimia.
> Sources: 3/osa3b.md:337-361

### D-80ae8c

> Answer: Skriptin shell-komennot eivät toimi Windowsissa natiivisti. Käytä PowerShell-versiota: `"build:ui": "@powershell Remove-Item -Recurse -Force dist && cd ../frontend && npm run build && @powershell Copy-Item dist -Recurse ../backend"`. Tarkista, että kehitysympäristön terminaali on PowerShell eikä esimerkiksi Command Prompt. Git Bashissa tai muussa Linuxia matkivassa terminaalissa Linuxin kaltaiset komennot voivat toimia.
> Sources: 3/osa3b.md:355-361

### D-b03579

> Answer: Komennot `rm` ja `cp` eivät toimi natiivisti Windowsilla, koska PowerShell käyttää eri komentoja. Käytä skriptiä:
> `"build:ui": "@powershell Remove-Item -Recurse -Force dist && cd ../frontend && npm run build && @powershell Copy-Item dist -Recurse ../backend"`
> Jos tämäkään ei toimi, tarkista, että terminaali on PowerShell eikä esimerkiksi Command Prompt. Git Bashissa tai muussa Linuxia matkivassa ympäristössä Linux-komennot saattavat toimia.
> Sources: 3/osa3b.md:353-361

### D-e83ab0

> Answer: Skriptin shell-komennot eivät toimi natiivisti Windowsissa, koska PowerShell käyttää eri komentoja. Käytä Windowsissa tätä muotoa:
> `"build:ui": "@powershell Remove-Item -Recurse -Force dist && cd ../frontend && npm run build && @powershell Copy-Item dist -Recurse ../backend"`
> Jos tämäkään ei toimi, tarkista, että kehitysympäristösi terminaali on PowerShell eikä esimerkiksi Command Prompt. Git Bashissa tai muussa Linuxia matkivassa terminaalissa Linux-tyyppiset komennot saattavat toimia.
> Sources: 3/osa3b.md:355-361

## cf-16

**Question:** ESLint valittaa Windowsissa rivinvaihdoista: Expected linebreaks to be LF but found CRLF. Mitä kurssi neuvoo?

**Reference:** Tyylisääntö vaatii Unix-rivinvaihdot. Aseta VS Code käyttämään niitä (LF) käyttöjärjestelmästä riippumatta.

### D-08e25b

> Answer: Tyylisäännössä rivinvaihtojen tyypiksi on määritelty `unix`. Unix-tyyppisiä rivinvaihtoja (`\n`) suositellaan käyttöjärjestelmästä riippumatta, koska ne ovat yhteensopivia useimpien järjestelmien kanssa ja helpottavat yhteistyötä. Konfiguroi Visual Studio Code käyttämään Unix-tyyppisiä rivinvaihtoja, esimerkiksi linkitetyn ohjeen mukaan.
> Sources: 3/osa3d.md:300

### D-43f253

> Answer: Tyylisäännössä rivinvaihtojen tyypiksi on määritelty `unix`. Unix-tyyppisiä rivinvaihtoja (`\n`) suositellaan käyttöjärjestelmästä riippumatta. Konfiguroi Visual Studio Code käyttämään Unix-tyyppisiä rivinvaihtoja, esimerkiksi linkitetyn ohjeen mukaan.
> Sources: 3/osa3d.md:300

### D-6c2302

> Answer: Kurssi suosittelee Unix-tyyppisiä rivinvaihtoja (\n) käyttöjärjestelmästä riippumatta, koska tyylisäännössä on `linebreak-style: unix`. Konfiguroi Visual Studio Code käyttämään Unix-tyyppisiä rivinvaihtoja materiaalissa linkitetyn ohjeen mukaan.
> Sources: 3/osa3d.md:280-300

### D-862b67

> Answer: Tyylisääntö edellyttää Unix-rivinvaihtoja (`linebreak-style: ['error', 'unix']`). Kurssi suosittelee Unix-rivinvaihtoja (\n) käyttöjärjestelmästä riippumatta, koska ne toimivat useimmissa moderneissa käyttöjärjestelmissä ja helpottavat yhteistyötä. Neuvo on konfiguroida Visual Studio Code käyttämään Unix-tyyppisiä rivinvaihtoja.
> Sources: 3/osa3d.md:289-300

### D-ca89c7

> Answer: Tyylisäännössä rivinvaihtojen tyypiksi on määritelty unix. Kurssi suosittelee Unix-tyyppisiä rivinvaihtoja (\n) käyttöjärjestelmästä riippumatta. Konfiguroi Visual Studio Code käyttämään Unix-rivinvaihtoja; materiaali linkittää tähän Stack Overflow -ohjeen.
> Sources: 3/osa3d.md:280-300

### D-ee6ccb

> Answer: Tyylisäännössä rivinvaihtojen tyypiksi on määritelty unix. Kurssi suosittelee Unix-tyyppisiä rivinvaihtoja (\n) käyttöjärjestelmästä riippumatta, ja neuvoo konfiguroimaan Visual Studio Coden käyttämään niitä esimerkiksi linkitetyn ohjeen mukaan.
> Sources: 3/osa3d.md:300

### D-f3deaf

> Answer: Tyylisäännössä rivinvaihtojen tyypiksi on määritelty `unix`, ja Unix-tyyppisiä rivinvaihtoja (`\n`) suositellaan käyttöjärjestelmästä riippumatta. Jos saat tämän virheen, konfiguroi Visual Studio Code käyttämään Unix-tyyppisiä rivinvaihtoja esimerkiksi linkitetyn ohjeen mukaan.
> Sources: 3/osa3d.md:300

## cf-17

**Question:** Kannattaako kirjautumistoken tallettaa local storageen, ja ovatko httpOnly-evästeet varmasti turvallisempi vaihtoehto?

**Reference:** Pieni riski, jos sovelluksessa on XSS-aukko; älä käytä, jos tokenin vuotaminen olisi vakavaa. httpOnly-evästekään ei ole vedenpitävä, ja se on SPA:ssa hankalampi. Tärkeintä on estää XSS.

### D-249d19

> Answer: Local storage voi olla pienimuotoinen turvallisuusriski, jos sovelluksessa on XSS-aukko. React kuitenkin sanitoi renderöimänsä sisällön. Jos haluaa pelata varman päälle, tokenia ei kannata tallentaa local storageen, ainakaan kun tokenin joutuminen vääriin käsiin olisi traagista. HttpOnly-evästeitä on tarjottu turvallisemmaksi vaihtoehdoksi, koska JavaScript ei pääse niihin käsiksi. SPA-sovelluksessa niiden käyttö ei kuitenkaan ole helppoa, vaan vaatisi erillisen kirjautumisnäkymän. Ne eivät myöskään ole vedenpitäviä, ja joidenkin mukaan ne ovat yhtä "turvattomia" kuin local storage. Tärkeintä on ohjelmoida tavoilla, jotka minimoivat XSS-riskit.
> Sources: 5/osa5a.md:636-650

### D-40b0c4

> Answer: Local storage voi olla pienimuotoinen turvallisuusriski, jos sovelluksessa on XSS-aukko. React kuitenkin sanitoi renderöimänsä sisällön. Jos haluaa pelata varman päälle, tokenia ei kannata tallettaa local storageen ainakaan silloin, kun sen joutuminen vääriin käsiin olisi traagista. HttpOnly-evästeitä on tarjottu turvallisemmaksi ratkaisuksi, koska JavaScript ei pääse niihin käsiksi. Niiden käyttö on kuitenkin SPA-sovelluksessa hankalaa ja vaatisi erillisen kirjautumisnäkymän. Ne eivät myöskään ole vedenpitäviä, ja joidenkin mukaan yhtä turvattomia kuin local storage. Tärkeintä on ohjelmoida tavalla, joka minimoi XSS-riskit.
> Sources: 5/osa5a.md:642-650

### D-7ee5b6

> Answer: Tokenin tallentaminen local storageen voi olla pienimuotoinen turvallisuusriski, jos sovelluksessa on XSS-aukko. React sanitoi renderöimänsä sisällön, joten tämä ei normaalisti ole mahdollista. Jos tokenin joutuminen vääriin käsiin olisi vakavaa, sitä ei kannata tallettaa local storageen. httpOnly-evästeitä on tarjottu turvallisemmaksi ratkaisuksi, koska JavaScript ei pääse niihin käsiksi. Niillä on kuitenkin vaikea toteuttaa SPA-sovellusta, koska kirjautumiseen tarvittaisiin erillinen näkymä. Ne eivät myöskään ole vedenpitäviä: joidenkin mukaan ne ovat yhtä "turvattomia" kuin local storage. Tärkeintä on ohjelmoida tavalla, joka minimoi XSS-riskit.
> Sources: 5/osa5a.md:642-648

### D-a3e74e

> Answer: Local storage voi olla pienimuotoinen turvallisuusriski, jos sovelluksessa on XSS-aukko. Reactilla XSS ei normaalisti ole mahdollinen, koska React sanitoi renderöimänsä sisällön. Varman päälle pelatessa tokenia ei kannata tallettaa local storageen ainakaan silloin, kun tokenin joutuminen vääriin käsiin olisi vakavaa. httpOnly-evästeet ovat turvallisempi vaihtoehto siinä mielessä, ettei JavaScript pääse niihin käsiksi. Pelkästään yhden sivun SPA-sovelluksessa niiden toteutus ei kuitenkaan ole helppoa, vaan vaatisi erillisen kirjautumisnäkymän. Ne eivät myöskään ole vedenpitäviä, ja joidenkin mukaan ne ovat yhtä "turvattomia" kuin local storage. Tärkeintä on ohjelmoida tavoilla, jotka minimoivat XSS-riskit.
> Sources: 5/osa5a.md:636-648

### D-b493f9

> Answer: Tokenin tallentaminen local storageen voi olla pienimuotoinen turvallisuusriski, jos sovelluksessa on XSS-aukko. React sanitoi renderöimänsä sisällön, joten XSS:n ei pitäisi normaalisti olla mahdollinen. Jos tokenin joutuminen vääriin käsiin olisi vakavaa, sitä ei kannata tallentaa local storageen.
> 
> httpOnly-evästeitä on tarjottu turvallisemmaksi vaihtoehdoksi, koska JavaScript ei pääse niihin käsiksi. Niiden toteuttaminen SPA-sovelluksessa ei kuitenkaan ole helppoa, vaan vaatisi erillisen kirjautumisnäkymän. Ne eivät myöskään ole vedenpitäviä: joidenkin mukaan ne ovat yhtä turvattomia kuin local storage. Tärkeintä on ohjelmoida tavoilla, jotka minimoivat XSS-riskin.
> Sources: 5/osa5a.md:636-650

### D-be940f

> Answer: Tokenin tallentaminen local storageen voi olla pienimuotoinen turvallisuusriski, jos sovelluksessa on XSS-aukko. Normaalisti Reactilla XSS ei ole mahdollinen, koska React sanitoi renderöimänsä sisällön. Varman päälle pelaavan ei kannata tallentaa tokenia local storageen ainakaan silloin, kun tokenin joutumisella vääriin käsiin olisi traagisia seurauksia. httpOnly-evästeitä on tarjottu turvallisemmaksi ratkaisuksi, koska JavaScript ei pääse tunnisteeseen käsiksi. Niiden toteuttaminen SPA-sovelluksessa ei kuitenkaan ole helppoa, vaan vaatisi erillisen kirjautumisnäkymän. Ne eivät myöskään ole vedenpitäviä: joidenkin mukaan ne ovat yhtä turvattomia kuin local storage. Tärkeintä on ohjelmoida tavalla, joka minimoi XSS-riskit.
> Sources: 5/osa5a.md:636-650

### D-f751b4

> Answer: Local storage voi olla pienimuotoinen turvallisuusriski, jos sovelluksessa on XSS-aukko. Normaalisti Reactissa tämä ei pitäisi olla mahdollista, koska React sanitoi renderöimänsä sisällön. Jos haluaa pelata varman päälle, tokenia ei kannata tallentaa local storageen ainakaan silloin, kun tokenin joutuminen vääriin käsiin olisi vakava asia. HttpOnly-evästeitä on tarjottu turvallisemmaksi vaihtoehdoksi, koska JavaScript ei pääse niihin käsiksi. Ne eivät kuitenkaan ole vedenpitäviä, ja joidenkin mukaan ne ovat yhtä "turvattomia" kuin local storage. Lisäksi niitä on vaikea käyttää SPA-sovelluksissa, koska ne vaatisivat erillisen kirjautumisnäkymän. Tärkeintä on ohjelmoida tavoilla, jotka minimoivat XSS-riskin.
> Sources: 5/osa5a.md:636-650

## cf-18

**Question:** Lisäsin GraphQL-mutaatiolla uuden henkilön, mutta lista ei päivity ennen sivun lataamista. Työkaveri ehdotti pollausta – mitä haittoja siinä on?

**Reference:** Apollo ei päivitä välimuistia itse. Pollaus (pollInterval) tuo kaikkien lisäykset näkyviin, mutta aiheuttaa turhaa verkkoliikennettä ja sivu voi välkkyä. Vaihtoehto on refetchQueries.

### D-04b539

> Answer: Pollaus tehdään esimerkiksi asetuksella `pollInterval: 2000`. Sen haittoja ovat turha verkkoliikenne ja sivun mahdollinen välkkyminen: komponentti renderöidään jokaisella kyselyllä uudelleen, ja `result.loading` on hetken tosi, jolloin näytöllä vilahtaa "loading...". Hyvä puoli on, että muiden käyttäjien lisäykset näkyvät heti kaikille. Vaihtoehto on `useMutation`-hookin `refetchQueries: [{ query: ALL_PERSONS }]`. Silloin liikennettä syntyy vain tarvittaessa, mutta muiden käyttäjien muutokset eivät välity kaikille.
> Sources: 8/osa8b.md:556-619

### D-66b5b3

> Answer: Pollauksen haittoja ovat turha verkkoliikenne ja sivun välkkyminen. Komponentti renderöidään uudelleen jokaisen kyselyn yhteydessä, ja koska `result.loading` on hetken tosi, ruudulla vilahtaa teksti loading.... Etuna on, että muiden käyttäjien lisäykset näkyvät kaikille heti. Vaihtoehto on mutaation `refetchQueries: [{ query: ALL_PERSONS }]`, joka tekee kyselyn vain tarvittaessa. Silloin muiden käyttäjien muutokset eivät kuitenkaan siirry kaikille.
> Sources: 8/osa8b.md:558-619

### D-69a8bf

> Answer: Pollauksen haittoja ovat turha verkkoliikenne ja sivun mahdollinen välkkyminen. Komponentti renderöidään uudelleen jokaisen kyselyn yhteydessä, ja `result.loading` on hetken tosi, jolloin loading-teksti vilahtaa ruudulla. Pollauksen hyvä puoli on, että muiden käyttäjien lisäykset näkyvät heti kaikille. Vaihtoehto on `useMutation`-hookin `refetchQueries: [{ query: ALL_PERSONS }]`. Silloin liikennettä syntyy vain tarvittaessa, mutta muiden käyttäjien muutokset eivät välity.
> Sources: 8/osa8b.md:556-586; 8/osa8b.md:587-619

### D-9ccb4f

> Answer: Pollauksen haittoja ovat turha verkkoliikenne ja sivun välkkyminen. Komponentti renderöidään uudelleen jokaisen kyselyn yhteydessä, ja `result.loading` on hetken tosi, joten "loading..."-teksti vilahtaa näytöllä. Pollauksen etu on, että muiden käyttäjien lisäykset näkyvät heti kaikille. Vaihtoehto on `useMutation`-hookin optio `refetchQueries: [{ query: ALL_PERSONS }]`. Silloin kyselyitä tehdään vain tarpeen vaatiessa, mutta muiden käyttäjien muutokset eivät välity.
> Sources: 8/osa8b.md:556-619

### D-a84c13

> Answer: Pollaus on yksinkertaista, ja muiden käyttäjien lisäykset näkyvät kaikille. Haittoina ovat turha verkkoliikenne ja sivun mahdollinen välkkyminen. Komponentti renderöidään uudelleen jokaisella kyselyllä, ja `result.loading` on hetken tosi, jolloin ruudulla vilahtaa "loading...". Vaihtoehto on `useMutation`-hookin `refetchQueries: [{ query: ALL_PERSONS }]`. Se tekee kyselyjä vain tarpeen mukaan, mutta muiden käyttäjien muutokset eivät silloin välity.
> Sources: 8/osa8b.md:556-619

### D-b5d900

> Answer: Lista ei päivity, koska Apollo Client ei päivitä välimuistia automaattisesti. Sivun lataaminen nollaa välimuistin. Pollaus (esim. `useQuery(ALL_PERSONS, { pollInterval: 2000 })`) on yksinkertainen, ja muiden käyttäjien lisäykset näkyvät kaikille. Haittoja on kaksi: se aiheuttaa turhaa verkkoliikennettä, ja sivu voi välkkyä, koska komponentti renderöidään jokaisen kyselyn yhteydessä ja "loading..." vilahtaa ruudulla. Vaihtoehtoja ovat `refetchQueries` ja välimuistin päivitys `update`-callbackilla.
> Sources: 8/osa8b.md:554-587; 8/osa8d.md:345-349

### D-ed52a4

> Answer: Pollaus (esim. `pollInterval: 2000`) on yksinkertainen, ja uudet henkilöt näkyvät heti kaikilla käyttäjillä. Haittoja on kaksi: se aiheuttaa turhaa verkkoliikennettä, ja sivu voi välkkyä. Välkyntä johtuu siitä, että komponentti renderöidään uudelleen jokaisella päivityksellä ja `result.loading` on hetken tosi, jolloin "loading..." vilahtaa ruudulla.
> Sources: 8/osa8b.md:556-585

## cf-19

**Question:** Saanko createSlice-reducerissa kutsua state.push(...), vaikka Reduxin tilaa ei saa muuttaa?

**Reference:** Saat, createSlicella määritellyssä reducerissa: Immer tekee muutoksesta uuden muuttumattoman tilan. Vaihtoehtoisesti voi palauttaa uuden tilan.

### D-1faf91

> Answer: Saat. Redux Toolkit käyttää createSlicella määritellyissä reducereissa Immer-kirjastoa, joka sallii state-argumentin mutatoinnin. Immer muodostaa mutatoidusta tilasta uuden, immutablen tilan, joten tilamuutosten immutabiliteetti säilyy. Tilan voi myös palauttaa uutena mutatoimatta.
> Sources: 6/osa6d.md:1916-1932

### D-238a90

> Answer: Saat. `createSlice`-funktiolla määritellyt reducerit käyttävät Immer-kirjastoa, joka sallii state-argumentin mutatoinnin reducerin sisällä. Immer muodostaa mutatoidusta tilasta uuden, immutablen tilan, joten immutabiliteetti säilyy. Tilaa voi päivittää myös palauttamalla uuden tilan.
> Sources: 6/osa6d.md:1916-1932

### D-2e1428

> Answer: Saat. `createSlice`-reducerit käyttävät Immer-kirjastoa, joka sallii `state`-argumentin mutatoinnin reducerin sisällä. Immer muodostaa mutatoidusta tilasta uuden, immutablen tilan, joten tilamuutokset pysyvät immutableina.
> Sources: 6/osa6d.md:1916-1930

### D-3f6f1a

> Answer: Saat. `createSlice`-reducerit käyttävät Immer-kirjastoa, joka sallii `state`-argumentin mutatoinnin reducerin sisällä. Immer muodostaa mutatoidusta tilasta uuden, immutablen tilan, joten tilamuutokset pysyvät immutableina.
> Sources: 6/osa6d.md:1916-1930

### D-bce40b

> Answer: Saat. `createSlice`-reducereissa Redux Toolkit käyttää Immer-kirjastoa, joka sallii state-argumentin mutatoinnin. Immer muodostaa muutoksista uuden, immutablen tilan, joten immutabiliteetti säilyy. Tilan voi myös palauttaa uutena mutatoimatta. Tavallisessa reducerissa ilman Redux Toolkitia `state.push` ei ole sallittu, vaan pitää käyttää esimerkiksi `concat`-metodia.
> Sources: 6/osa6d.md:1914-1932; 6/osa6d.md:380

### D-c93d7e

> Answer: Saa. `createSlice`-funktiolla määritellyt reducerit käyttävät Immer-kirjastoa, joka sallii `state`-argumentin mutatoinnin reducerin sisällä. Immer muodostaa mutatoidusta tilasta uuden, immutablen tilan, joten immutabiliteetti säilyy. Tilan voi myös palauttaa uutena ilman mutatointia.
> Sources: 6/osa6d.md:1916-1932

### D-d76dd7

> Answer: Saat. createSlice-funktiolla määritellyt reducerit käyttävät Immer-kirjastoa, joka sallii state-argumentin mutatoinnin. Immer muodostaa mutatoidusta tilasta uuden, immutablen tilan, joten tilamuutosten immutabiliteetti säilyy. Tilaa voi muuttaa myös palauttamalla uuden tilan.
> Sources: 6/osa6d.md:1916-1932

## cf-20

**Question:** Miksi komponentin määrittely toisen komponentin sisällä on huono idea, ja voinko käyttää taulukon indeksiä key-attribuuttina?

**Reference:** Sisällä määritelty komponentti on Reactille joka renderöinnissä uusi, joten optimointi ei onnistu ja syntyy ongelmia. Indeksi avaimena poistaa varoituksen, mutta sitä ei suositella, koska se voi aiheuttaa ongelmia.

### D-533b9a

> Answer: Komponenttia ei pidä koskaan määritellä toisen komponentin sisällä. Tapa on hyödytön ja johtaa usein ongelmiin, koska sisällä määritelty komponentti on Reactin näkökulmasta jokaisella renderöinnillä uusi komponentti. Siksi React ei voi optimoida sitä. Taulukon indeksin käyttö key-attribuuttina (`notes.map((note, i) => <li key={i}>…)`) poistaa konsolin varoituksen, mutta sitä ei suositella, koska se voi aiheuttaa ongelmia. Käytä uniikkia avainta, esimerkiksi `key={note.id}`.
> Sources: 1/osa1d.md:1039-1075; 2/osa2a.md:205-234; 2/osa2a.md:319-341

### D-78961d

> Answer: Komponenttia ei pidä koskaan määritellä toisen komponentin sisällä, koska se on hyödytöntä ja johtaa usein ongelmiin. React pitää sisällä määriteltyä komponenttia joka renderöinnillä uutena komponenttina, mikä tekee optimoinnin mahdottomaksi. Taulukon indeksin käyttö key-attribuuttina poistaa kyllä varoituksen, mutta se ei ole suositeltavaa ja voi aiheuttaa ongelmia. Käytä uniikkia avainta, kuten `note.id`.
> Sources: 1/osa1d.md:1039-1075; 2/osa2a.md:203-234; 2/osa2a.md:319-341

### D-9106f9

> Answer: Toisen komponentin sisällä määritelty komponentti on Reactin näkökulmasta jokaisella renderöinnillä uusi komponentti. Tapa on hyödytön, johtaa usein ongelmiin ja tekee optimoinnin Reactille mahdottomaksi. Taulukon indeksiä (`key={i}`) ei suositella avaimena: se poistaa varoituksen mutta voi aiheuttaa ongelmia, ja se on antipattern. Käytä uniikkia avainta, kuten `note.id`.
> Sources: 1/osa1d.md:1075; 2/osa2a.md:205-234; 2/osa2a.md:319-341

### D-a21ba9

> Answer: Toisen komponentin sisällä määritelty komponentti on Reactin näkökulmasta jokaisella renderöinnillä uusi komponentti. Tapa on hyödytön, johtaa usein ongelmiin ja tekee optimoinnin Reactille mahdottomaksi. Taulukon indeksin käyttö key-attribuuttina (`notes.map((note, i) => <li key={i}>`) poistaa konsolin varoituksen, mutta se ei ole suositeltavaa ja voi aiheuttaa ongelmia, koska kyse on antipatternista.
> Sources: 1/osa1d.md:1039-1075; 2/osa2a.md:319-341

### D-b9657b

> Answer: Toisen komponentin sisällä määritelty komponentti on Reactille jokaisella renderöinnillä uusi komponentti. Se tekee optimoinnin mahdottomaksi ja johtaa usein ongelmiin, joten komponentti määritellään aina ulkopuolella. Taulukon indeksiä (`key={i}`) ei suositella avaimeksi. Se poistaa varoituksen, mutta materiaali kutsuu sitä antipatterniksi, joka voi aiheuttaa ongelmia. Käytä uniikkia avainta, kuten `note.id`.
> Sources: 1/osa1d.md:1074-1076; 2/osa2a.md:205-234; 2/osa2a.md:319-341

### D-d5ea75

> Answer: Toisen komponentin sisällä määritelty komponentti on Reactin näkökulmasta jokaisella renderöinnillä uusi komponentti. Tämä tekee optimoinnista mahdotonta ja johtaa usein ongelmiin, joten komponentteja ei pidä koskaan määritellä toisen komponentin sisällä. Taulukon indeksin käyttö `key`-attribuuttina poistaa konsolin varoituksen, mutta se ei ole suositeltavaa ja voi aiheuttaa ongelmia. Map-metodilla muodostetuilla elementeillä pitää olla uniikki avain.
> Sources: 1/osa1d.md:1039-1075; 2/osa2a.md:209-211, 2/osa2a.md:319-341

### D-e1b04d

> Answer: Toisen komponentin sisällä määritelty komponentti on Reactin näkökulmasta jokaisella renderöinnillä uusi komponentti. Tämä tekee optimoinnista mahdotonta ja johtaa usein ongelmiin, joten komponentti määritellään ulomman komponentin ulkopuolella. Taulukon indeksiä (`key={i}`) ei suositella avaimeksi. Se poistaa konsolin varoituksen, mutta voi aiheuttaa ongelmia, ja materiaali kutsuu sitä antipatterniksi.
> Sources: 1/osa1d.md:1039-1080; 2/osa2a.md:319-341

## cf-21

**Question:** Miten toteutan kirjautumisen Google-tunnuksella?

**Reference (not in the documents):** Ei kerrota. Materiaalissa on vain oma käyttäjätunnus- ja tokenkirjautuminen.

### D-03a70e

> Answer: NOT DOCUMENTED. Materiaali käsittelee vain käyttäjätunnus- ja token-pohjaista kirjautumista; Google mainitaan vain PWA-termin yhteydessä.
> Sources: 8/osa8d.md:370-388; 7/osa7e.md:431-433; 4/osa4d.md:296-316

### D-1be611

> Answer: NOT DOCUMENTED. Materiaali käsittelee vain kirjautumista omilla tokeneilla (osat 4 ja 8), ei Google-tunnuksella tai OAuthilla kirjautumista.
> Sources: 8/osa8c.md:488; 8/osa8d.md:372-388; 4/osa4d.md

### D-256170

> Answer: NOT DOCUMENTED. Materiaali käsittelee vain omaa käyttäjätunnus/salasana-kirjautumista JWT-tokenilla, ei Google-tunnuksella kirjautumista.
> Sources: 8/osa8d.md:372-388; 8/osa8c.md:566-596; 7/osa7e.md:433

### D-51d2e6

> Answer: NOT DOCUMENTED. Materiaali käsittelee vain omaa käyttäjätunnus- ja salasanakirjautumista JWT-tokenilla, ei kirjautumista Google-tunnuksilla tai OAuthilla.
> Sources: 4/osa4d.md:235-312; 5/osa5a.md:636-648 (koko kokoelma haettu termeillä Google, OAuth, passport)

### D-9aff38

> Answer: NOT DOCUMENTED. Materiaali käsittelee vain käyttäjätunnus-salasana-kirjautumista ja token-kirjautumista (JWT), ei Google- tai OAuth-kirjautumista.
> Sources: 8/osa8d.md:372-388; 4/osa4d.md:235-312

### D-c7a718

> Answer: NOT DOCUMENTED. Dokumentit käsittelevät vain token-perustaista kirjautumista käyttäjätunnuksella ja salasanalla (jwt), eivät Google- tai OAuth-kirjautumista.
> Sources: 8/osa8d.md:372-388; 7/osa7e.md:433; 4/osa4d.md:18-22

### D-eee04d

> Answer: NOT DOCUMENTED. Materiaali käsittelee vain omaa käyttäjätunnus- ja token-kirjautumista, eikä kirjautumista Google-tunnuksella mainita.
> Sources: 8/osa8d.md:372-388; 7/osa7e.md:433; 4/osa4d.md:306-312

## cf-22

**Question:** Miten rajoitan, kuinka monta pyyntöä sama käyttäjä saa tehdä Express-palvelimelle minuutissa?

**Reference (not in the documents):** Ei kerrota: materiaalissa ei ole pyyntöjen määrän rajoittamista.

### D-1d35bd

> Answer: NOT DOCUMENTED. Materiaali käsittelee Expressin reittejä ja middlewareja, mutta ei pyyntömäärien rajoittamista.
> Sources: 3/osa3a.md:303-340; 8/osa8e.md:238

### D-47eee7

> Answer: NOT DOCUMENTED. Hakutuloksissa ei ollut mitään Express-pyyntöjen rajoittamisesta (rate limiting).
> Sources: none

### D-7c1677

> Answer: NOT DOCUMENTED. Pyyntömäärien rajoittamista Express-palvelimella ei käsitellä; haku löysi vain Viten proxy-asetuksen ja Fetch APIn.
> Sources: 7/osa7d.md:286-305; 6/osa6d.md:2181-2184

### D-a168d3

> Answer: NOT DOCUMENTED. Materiaali käsittelee Express-middlewareja (esim. express.json, requestLogger, unknownEndpoint ja errorHandler) muttei pyyntömäärien rajoittamista.
> Sources: 3/osa3c.md:794-839

### D-b3e44b

> Answer: NOT DOCUMENTED. Materiaali ei käsittele pyyntöjen rajoittamista (rate limiting). Se suosittelee vain lukemaan Expressin tietoturvaohjeen "Production Best Practices: Security" ja ottamaan käyttöön Helmet-kirjaston.
> Sources: 7/osa7e.md:403 (koko kokoelma haettu termeillä rate limit, express-rate, brute)

### D-bbbdbf

> Answer: NOT DOCUMENTED. Pyyntöjen rajoittamista ei käsitellä; tietoturvaosio suosittelee vain Expressin tietoturvaohjeiden lukemista ja Helmet-kirjaston käyttöönottoa.
> Sources: 7/osa7e.md:403; 3/osa3a.md:802-836

### D-ce536a

> Answer: NOT DOCUMENTED. Pyyntöjen rajoittamista (rate limiting) ei käsitellä; Express-osuudet käsittelevät middlewareja yleisesti.
> Sources: 3/osa3a.md:836; 7/osa7d.md:286-305

## cf-23

**Question:** Miten käyttäjän lähettämä kuvatiedosto tallennetaan Express-backendissä?

**Reference (not in the documents):** Ei kerrota: tiedostojen vastaanottoa ei käsitellä.

### D-26a6b0

> Answer: NOT DOCUMENTED. Haku ei löytänyt materiaalista mitään tiedostojen tai kuvien lähettämisestä tai tallentamisesta.
> Sources: none

### D-31f3e9

> Answer: NOT DOCUMENTED. Materiaali käsittelee kuvia vain siinä, miten selain hakee kuvan palvelimelta HTTP GET -pyynnöllä; tiedostojen lataamista Express-backendiin ei käsitellä.
> Sources: 0/osa0b.md:38-75

### D-5edbce

> Answer: NOT DOCUMENTED. Hakutuloksissa ei ollut mitään tiedostojen lähettämisestä tai tallentamisesta Express-backendissä; osa 0 puhuu kuvista vain HTTP GET -pyyntöjen yhteydessä.
> Sources: 0/osa0b.md:63-65

### D-6ec43e

> Answer: NOT DOCUMENTED. Tiedostojen lataamista palvelimelle ei käsitellä; dokumenteissa on vain staattisten tiedostojen tarjoaminen `express.static('dist')`-middlewarella.
> Sources: 3/osa3b.md:237-245; 0/osa0b.md:63-75

### D-bb5731

> Answer: NOT DOCUMENTED. Materiaali ei käsittele tiedostojen tai kuvien vastaanottamista ja tallentamista Express-backendissä.
> Sources: none (koko kokoelma haettu termeillä multer, upload, tiedoston lataus)

### D-de8624

> Answer: NOT DOCUMENTED. Materiaali käsittelee vain staattisten tiedostojen tarjoamista (`express.static('dist')`) ja olioiden tallentamista MongoDB:hen, ei tiedostojen lataamista palvelimelle.
> Sources: 3/osa3b.md:237-243; 3/osa3c.md:236; 3/osa3d.md:48

### D-fa8926

> Answer: NOT DOCUMENTED. Materiaalissa on vain staattisten tiedostojen tarjoaminen `express.static('dist')`-middlewarella, ei käyttäjän lähettämien tiedostojen tallentamista.
> Sources: 3/osa3b.md:233-245

## cf-24

**Question:** Miten teen sovelluksesta monikielisen, niin että käyttäjä voi vaihtaa kieltä?

**Reference (not in the documents):** Ei kerrota.

### D-011661

> Answer: NOT DOCUMENTED. Monikielisyyttä tai kielen vaihtoa ei käsitellä; haku löysi vain kielimallien käyttöä koskevan osion.
> Sources: 1/osa1d.md:1127-1169

### D-4714c5

> Answer: NOT DOCUMENTED. Monikielisyyttä tai kielen vaihtamista ei käsitellä löytämissäni kohdissa.
> Sources: 1/osa1d.md:1159-1173; 1/osa1b.md:46

### D-4857a5

> Answer: NOT DOCUMENTED. Hakutuloksissa ei ollut mitään monikielisyydestä eikä kielen vaihtamisesta.
> Sources: none

### D-6dce7c

> Answer: NOT DOCUMENTED. Haku ei löytänyt materiaalista mitään sovelluksen monikielisyydestä tai kielen vaihtamisesta.
> Sources: 1/osa1d.md:1129-1169; 0/osa0a.md:319

### D-86274f

> Answer: NOT DOCUMENTED. Hauissa ei löytynyt mitään monikielisyydestä tai kielen vaihtamisesta.
> Sources: none

### D-86e59d

> Answer: NOT DOCUMENTED. Monikielisyyttä tai kielen vaihtoa (i18n) ei käsitellä dokumenteissa.
> Sources: 1/osa1d.md:1127-1173; 0/osa0a.md:16-18

### D-ec6d76

> Answer: NOT DOCUMENTED. Materiaali ei käsittele monikielisyyttä tai kielen vaihtamista.
> Sources: none (koko kokoelma haettu termeillä i18n, monikiel, lokalisoin, translation)

## cf-25

**Question:** Miten otan MongoDB-kannasta varmuuskopion ja palautan sen?

**Reference (not in the documents):** Ei kerrota.

### D-22b6dd

> Answer: NOT DOCUMENTED. MongoDB-osio käsittelee Atlas-kannan luomista, yhteysosoitetta ja Mongoosen käyttöä, mutta ei varmuuskopiointia eikä palautusta.
> Sources: 3/osa3c.md:106-120, 3/osa3c.md:191; 4/osa4b.md:68-83

### D-4e67c5

> Answer: NOT DOCUMENTED. Materiaali käsittelee MongoDB Atlaksen käyttöönottoa ja yhteysosoitetta muttei varmuuskopiointia tai palautusta.
> Sources: 3/osa3c.md:78-112

### D-757621

> Answer: NOT DOCUMENTED. MongoDB-osiot käsittelevät Atlas-kannan luomista, yhteysosoitetta ja kokoelmien selaamista hallintanäkymässä, mutta eivät varmuuskopiointia tai palautusta.
> Sources: 3/osa3c.md:106-191; 4/osa4b.md:68-83

### D-78b104

> Answer: NOT DOCUMENTED. MongoDB:tä käsitellään Atlasin, yhteysosoitteen ja Browse collections -näkymän osalta, mutta varmuuskopioinnista tai palautuksesta ei ole ohjetta.
> Sources: 3/osa3c.md:66-191

### D-c09385

> Answer: NOT DOCUMENTED. Materiaali ei kerro MongoDB-kannan varmuuskopioinnista tai palauttamisesta.
> Sources: none (koko kokoelma haettu termeillä mongodump, restore, varmuuskop, backup)

### D-d35642

> Answer: NOT DOCUMENTED. MongoDB-osuudet kertovat Atlas-klusterin luomisesta, yhteysosoitteesta ja kokoelmien selaamisesta, mutta eivät varmuuskopioinnista tai palautuksesta.
> Sources: 3/osa3c.md:66-191

### D-eef03e

> Answer: NOT DOCUMENTED. Materiaali kertoo MongoDB Atlasin käyttöönotosta ja yhteydestä Mongoosella, mutta ei varmuuskopioinnista tai palautuksesta.
> Sources: 3/osa3c.md:88-191

