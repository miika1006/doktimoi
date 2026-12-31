# Blind review: course-fi

## cf-01

**Question:** Olen palauttanut osista 0–5 yhteensä 100 tehtävää. Minkä arvosanan ja montako opintopistettä niillä saa, ja nostaako hyvä koetulos arvosanaa?

**Reference:** Arvosana 3 ja 5 op (raja 94, seuraava 105). Koe ei vaikuta arvosanaan, mutta se pitää läpäistä, jos haluaa virallisen suoritusmerkinnän.

### D-17c306

> Answer: 100 tehtävää riittää arvosanaan 3 ja 5 opintopisteeseen. Arvosanaan 3 tarvitaan 94 tehtävää ja arvosanaan 4 tarvitaan 105. Laskuun kuuluvat kaikki osien 0–5 tehdyt tehtävät, myös tähdellä merkityt. Hyvä koetulos ei nosta arvosanaa, koska koe ei vaikuta arvosanaan. Virallinen suoritusmerkintä vaatii kuitenkin kokeen läpäisyä, ja siihen riittää 75 % kokeen pisteistä. Kokeeseen pääsee vasta, kun tehtäviä on tarpeeksi 5 opintopisteen suoritukseen.
> Sources: 0/osa0a.md:48-67

### D-533c0d

> Answer: Osien 0–5 arvosana ja opintopisteet määräytyvät kaikkien tehtyjen tehtävien perusteella, myös tähdellä merkittyjen. 100 tehtävää ylittää 94 tehtävän rajan mutta ei 105 tehtävän rajaa, joten siitä saa **arvosanan 3 ja 5 op**. Rajat ovat 72 → 1, 83 → 2, 94 → 3, 105 → 4 ja 116 → 5, ja kaikki ovat 5 op. Hyvä koetulos ei nosta arvosanaa, koska koe ei vaikuta arvosanaan. Virallinen suoritusmerkintä kuitenkin edellyttää kokeen läpäisemistä, ja siihen riittää 75 % kokeen pisteistä. Kokeeseen voi osallistua vasta, kun tehtäviä on tehty riittävästi 5 op:n suoritukseen.
> Sources: 0/osa0a.md:44-65

### D-8acf46

> Answer: Arvosana ja opintopisteet määräytyvät kaikista osien 0–5 tehdyistä tehtävistä, myös tähdellä merkityistä. Rajat ovat: 72 tehtävää → arvosana 1, 83 → 2, 94 → 3, 105 → 4 ja 116 → 5, aina 5 op. 100 tehtävällä saa siis arvosanan 3 ja 5 op. Koe ei nosta arvosanaa, koska se ei vaikuta arvosanaan. Virallinen suoritusmerkintä kuitenkin vaatii kokeen läpäisemisen, ja siihen riittää 75 % kokeen pisteistä. Kokeeseen voi osallistua vasta, kun tehtäviä on tehty 5 op:n suoritukseen riittävästi.
> Sources: 0/osa0a.md:48-65

### D-8ade43

> Answer: Pisterajat ovat 72 tehtävää = arvosana 1, 83 = 2, 94 = 3, 105 = 4 ja 116 = 5. Jokainen raja antaa 5 op. Laskuun otetaan mukaan kaikki osien 0–5 tehtävät, myös tähdellä merkityt. 100 tehtävällä saa siis arvosanan 3 ja 5 op. Hyvä koetulos ei nosta arvosanaa, koska koe ei vaikuta arvosanaan. Virallinen suoritusmerkintä kuitenkin vaatii kokeen läpäisyn, ja siihen riittää 75 % kokeen pisteistä. Kokeeseen pääsee vasta, kun tehtäviä on tehty riittävästi 5 op:n suoritukseen.
> Sources: 0/osa0a.md:48-65

### D-a9bd91

> Answer: 100 tehtävää riittää arvosanaan 3 ja 5 opintopisteeseen (raja on 94 tehtävää; arvosanaan 4 tarvitaan 105). Laskuun otetaan mukaan kaikki osien 0–5 tehdyt tehtävät, myös tähdellä merkityt. Koe ei nosta arvosanaa, koska se ei vaikuta arvosanaan lainkaan. Virallinen suoritusmerkintä kuitenkin vaatii kokeen läpäisemistä, ja läpipääsyyn riittää 75 % kokeen pisteistä.
> Sources: 0/osa0a.md:44-65

### D-c6b15d

> Answer: 100 tehtävää riittää arvosanaan 3 ja 5 opintopisteeseen. Arvosanaan 3 tarvitaan vähintään 94 tehtävää ja arvosanaan 4 vähintään 105. Arvosana ja opintopisteet lasketaan kaikista osien 0–5 tehdyistä tehtävistä, myös tähdellä merkityistä. Hyvä koetulos ei nosta arvosanaa, koska koe ei vaikuta arvosanaan. Virallinen suoritusmerkintä kuitenkin vaatii kokeen läpäisemisen. Läpipääsyyn riittää 75 % kokeen pisteistä. Kokeeseen voi osallistua vasta, kun on tehnyt tarpeeksi tehtäviä 5 opintopisteen suoritukseen.
> Sources: 0/osa0a.md:48-65

### D-c8ea14

> Answer: Osien 0–5 tehdyillä tehtävillä (myös tähdellä merkityillä) 100 tehtävää riittää 94 tehtävän rajaan, joten saat 5 op ja arvosanan 3. Arvosanaan 4 tarvitaan 105 tehtävää. Hyvä koetulos ei nosta arvosanaa, koska koe ei vaikuta arvosanaan. Virallinen suoritus vaatii kuitenkin kokeen läpäisemisen, ja siihen riittää 75 % pisteistä. Kokeeseen voi osallistua vasta, kun tehtäviä on tarpeeksi 5 op:n suoritukseen.
> Sources: 0/osa0a.md:46-65

## cf-02

**Question:** Lisäsin Viten .env-tiedostoon muuttujan BACKEND_URL, mutta selaimessa se on tyhjä. Miksi?

**Reference:** Selaimelle näkyvän muuttujan nimen pitää alkaa VITE_; muut jäävät tarkoituksella pois bundlesta, etteivät salaisuudet vuoda. Nimeksi siis VITE_BACKEND_URL.

### D-0164c9

> Answer: Vite näyttää selaimelle vain ympäristömuuttujat, joiden nimi alkaa etuliitteellä `VITE_`. Muut muuttujat pysyvät palvelinpuolella eikä niitä lisätä bundleen. Tämä on tietoinen turvatoimi, joka estää salaisuuksia vuotamasta vahingossa. Nimeä muuttuja siis muotoon `VITE_BACKEND_URL`. `npm run dev` lukee tiedostot `.env` ja `.env.development`, ja `npm run build` lukee tiedostot `.env` ja `.env.production`.
> Sources: 7/osa7d.md:307-342

### D-318d75

> Answer: Selaimeen näkyvät vain ympäristömuuttujat, joiden nimi alkaa etuliitteellä `VITE_`. Ilman etuliitettä muuttuja jää palvelinpuolelle eikä päädy bundleen. Tämä on tietoinen turvallisuusratkaisu, joka estää salaisuuksien vuotamisen. Nimeä muuttuja siis `VITE_BACKEND_URL` ja lue se koodissa muodossa `import.meta.env.VITE_BACKEND_URL`. `npm run dev` käyttää tiedostoja `.env` ja `.env.development`, ja `npm run build` tiedostoja `.env` ja `.env.production`.
> Sources: 7/osa7d.md:307-342

### D-80a882

> Answer: Selaimelle näkyvien ympäristömuuttujien nimen täytyy alkaa etuliitteellä `VITE_`. Ilman etuliitettä muuttuja jää vain palvelinpuolelle, eikä sitä sisällytetä bundleen. Tämä on tietoinen turvatoimi, joka estää salaisuuksia vuotamasta vahingossa. Nimeä muuttuja siis esimerkiksi `VITE_BACKEND_URL`. Vite valitsee tiedostot moden mukaan: `npm run dev` käyttää tiedostoja `.env` ja `.env.development`, `npm run build` tiedostoja `.env` ja `.env.production`.
> Sources: 7/osa7d.md:307-342

### D-81d8ef

> Answer: Vite vie selaimeen vain ne muuttujat, jotka alkavat etuliitteellä `VITE_`. Ilman etuliitettä muuttuja jää palvelinpuolelle eikä päädy bundleen. Tämä on tarkoituksellinen turvallisuusratkaisu, joka estää salaisuuksia vuotamasta vahingossa. Nimeä muuttuja siis uudelleen, esim. `VITE_BACKEND_URL`. Lisäksi `npm run dev` lukee tiedostot `.env` ja `.env.development`, ja `npm run build` lukee tiedostot `.env` ja `.env.production`.
> Sources: 7/osa7d.md:307-342

### D-b2e904

> Answer: Vite näyttää selaimelle vain ne muuttujat, joiden nimi alkaa etuliitteellä `VITE_`. Muut muuttujat jäävät palvelinpuolelle eivätkä päädy bundleen. Tämä on tarkoituksellinen turvallisuusratkaisu, joka estää salaisuuksia vuotamasta. Nimeä muuttuja muotoon `VITE_BACKEND_URL` ja lue se koodissa `import.meta.env.VITE_BACKEND_URL`. Lisäksi Vite valitsee tiedoston ajotavan mukaan: `npm run dev` lukee tiedostot `.env` ja `.env.development`, `npm run build` tiedostot `.env` ja `.env.production`.
> Sources: 7/osa7d.md:307-342

### D-d56cd4

> Answer: Selaimelle näkyvien ympäristömuuttujien nimen täytyy alkaa etuliitteellä `VITE_`. Ilman etuliitettä muuttuja pysyy vain palvelinpuolella, eikä sitä sisällytetä bundleen. Tämä on tietoinen turvallisuustoimenpide, joka estää salaisuuksien vuotamisen. Nimeä muuttuja muotoon `VITE_BACKEND_URL` ja lue se koodissa `import.meta.env.VITE_BACKEND_URL`.
> Sources: 7/osa7d.md:307-337

### D-ef9f2d

> Answer: Selaimelle näkyvän muuttujan nimen pitää alkaa etuliitteellä `VITE_`, esim. `VITE_BACKEND_URL`. Muuttujat ilman etuliitettä jäävät vain palvelinpuolelle eikä niitä sisällytetä bundleen. Tämä on tietoinen turvallisuustoimenpide, joka estää salaisuuksien vuotamisen. Koodissa muuttujaan pääsee käsiksi näin: `import.meta.env.VITE_BACKEND_URL`.
> Sources: 7/osa7d.md:314-333; 2/osa2e.md:628-640

## cf-03

**Question:** Vie Fly.io myös .env-tiedostoni palvelimelle, vaikka se on .gitignoressa? Miten sen estää ja miten tietokannan osoite annetaan silloin?

**Reference:** Kyllä vie, koska Fly.io ei käytä gitiä. Estä se .dockerignore-tiedostolla, jossa on rivi .env, ja aseta arvo komennolla fly secrets set MONGODB_URI=...

### D-244909

> Answer: Kyllä vie. Fly.io ei käytä gitiä, joten myös .env-tiedosto menee palvelimelle. Tietoturvallisempaa on luoda hakemiston juureen tiedosto `.dockerignore`, jossa on rivi `.env`. Tietokannan osoite annetaan silloin komennolla `fly secrets set MONGODB_URI='mongodb+srv://...'`. Renderissä sama muuttuja asetetaan dashboardista.
> Sources: 3/osa3c.md:545-563; 3/osa3d.md:89-113

### D-2a2511

> Answer: Kyllä vie. Fly.io ei käytä gitiä, joten `.env`-tiedosto siirtyy palvelimelle ja sen arvot välittyvät sinne. Turvallisempi tapa on luoda hakemiston juureen tiedosto `.dockerignore`, jonka sisältö on `.env`. Tietokannan osoite annetaan silloin komennolla `fly secrets set MONGODB_URI='mongodb+srv://...'`. Jos komento unohtuu, tietokannan osoite on tuotannossa `undefined`.
> Sources: 3/osa3c.md:545-559; 3/osa3d.md:89-113

### D-67dcb5

> Answer: Kyllä vie. Fly.io ei käytä gitiä, joten .env-tiedosto menee palvelimelle .gitignoresta huolimatta. Tietoturvallisempi tapa on estää sen siirtyminen: tee hakemiston juureen `.dockerignore`-tiedosto, jonka sisältö on `.env`. Anna sen jälkeen tietokannan osoite komennolla `fly secrets set MONGODB_URI='mongodb+srv://...'`. Jos komento unohtuu, tietokannan osoite on tuotannossa `undefined`.
> Sources: 3/osa3c.md:545-559; 3/osa3d.md:91-113

### D-91912d

> Answer: Kyllä vie. Fly.io ei käytä gitiä, joten `.env` siirtyy palvelimelle ja sen arvot välittyvät sinne. Turvallisempaa on estää siirto tekemällä hakemiston juureen tiedosto `.dockerignore`, jonka sisältö on `.env`. Tietokannan osoite annetaan silloin komennolla `fly secrets set MONGODB_URI='mongodb+srv://...'`. Jos tämä unohtuu, tietokannan osoite on tuotannossa `undefined`.
> Sources: 3/osa3c.md:545-561; 3/osa3d.md:87-113

### D-b48bf7

> Answer: Vie. Fly.io ei käytä gitiä, joten myös `.env` siirtyy palvelimelle ja sen arvot välittyvät sinne. Tietoturvallisempaa on tehdä hakemiston juureen tiedosto `.dockerignore`, jonka sisältö on `.env`. Tietokannan osoite annetaan silloin komennolla `fly secrets set MONGODB_URI='mongodb+srv://...'`. Renderissä sama muuttuja määritellään dashboardista.
> Sources: 3/osa3c.md:545-563

### D-cab436

> Answer: Kyllä vie. Fly.io ei käytä gitiä, joten `.env` siirtyy palvelimelle ja muuttujien arvot sen mukana. Tietoturvallisempaa on estää siirto: tee projektin juureen tiedosto `.dockerignore`, jonka sisältö on `.env`. Anna silloin tietokannan osoite komennolla `fly secrets set MONGODB_URI='mongodb+srv://...'`. Jos komento unohtuu, tietokannan osoite on tuotannossa `undefined`. Renderissä sama muuttuja asetetaan dashboardista.
> Sources: 3/osa3c.md:545-563; 3/osa3d.md:87-113

### D-f1c68c

> Answer: Kyllä. Fly.io ei käytä gitiä, joten myös .env-tiedosto menee palvelimelle ja ympäristömuuttujien arvot välittyvät sinne. Tietoturvallisempaa on estää tiedoston siirtyminen tekemällä hakemiston juureen tiedosto `.dockerignore`, jonka sisältö on `.env`. Tietokannan osoite asetetaan silloin komennolla `fly secrets set MONGODB_URI='mongodb+srv://...'`. Jos komento unohtuu, tietokannan osoite on tuotannossa `undefined`.
> Sources: 3/osa3c.md:545-561; 3/osa3d.md:87-113

## cf-04

**Question:** Käyttäjältä pitää pystyä poistamaan pääsy heti, vaikka hänellä on vielä voimassa oleva kirjautumistoken. Riittääkö lyhyt voimassaoloaika, ja mitä haittaa on toisesta tavasta?

**Reference:** Ei riitä: lyhyt aika vain rajaa käyttöä. Välitön poisto vaatii palvelinpuolen session: tokenit tietokantaan ja tarkistus jokaisella pyynnöllä. Haittana backendin monimutkaisuus ja hieman heikompi suorituskyky.

### D-446d85

> Answer: Lyhyt voimassaoloaika (esim. `expiresIn: 60*60`) ei poista pääsyä heti. Token toimii vanhenemiseensa asti, mutta mitä lyhyempi aika, sitä turvallisempaa. Haittana lyhyestä ajasta on, että käyttäjän pitää kirjautua useammin. Välittömään poistoon tarvitaan palvelinpuolen sessio: jokainen myönnetty token tallennetaan tietokantaan, ja jokaisessa API-pyynnössä tarkistetaan, onko oikeus yhä voimassa. Tämän tavan haittoja ovat backendin monimutkaistuminen ja pieni vaikutus suorituskykyyn, koska tarkistus tietokannasta on hitaampi kuin tokenista itsestään. Usein sessiot tallennetaankin nopeaan avain–arvo-tietokantaan, kuten Redisiin.
> Sources: 4/osa4d.md:235-312; 5/osa5a.md:636-640

### D-5075df

> Answer: Lyhyt voimassaoloaika ei riitä, koska token toimii silti voimassaoloajan loppuun asti. Lyhyt aika on kyllä turvallisempi, mutta se vaivaa API:n käyttäjää, koska kirjautuminen on tehtävä useammin. Pääsy saadaan poistettua heti palvelinpuolen sessiolla. Silloin jokaisesta myönnetystä tokenista tallennetaan tieto tietokantaan, ja jokaisen API-pyynnön yhteydessä tarkistetaan, onko käyttöoikeus yhä voimassa. Tämän tavan haitat ovat backendin monimutkaisuus ja pieni suorituskykyhaitta, koska tarkistus tietokannasta on hitaampaa kuin tokenista itsestään. Sessiot tallennetaankin usein nopeaan avain-arvo-tietokantaan, kuten Redisiin.
> Sources: 4/osa4d.md:303-314; 5/osa5a.md:636-640

### D-657b76

> Answer: Lyhyt voimassaoloaika auttaa mutta ei poista pääsyä heti. Mitä lyhyempi voimassaolo, sitä turvallisempaa, mutta token on silti käytettävissä rajallisen ajan. Lyhyt voimassaolo myös vaivaa API:n käyttäjää, koska kirjautuminen pitää tehdä useammin.
> 
> Välitön poisto onnistuu palvelinpuolen sessiolla. Silloin jokaisesta myönnetystä tokenista talletetaan tieto tietokantaan, ja jokaisen API-pyynnön yhteydessä tarkastetaan, onko käyttöoikeus yhä voimassa. Ratkaisun haitat:
> - se lisää backendin monimutkaisuutta
> - sillä on hienoinen vaikutus suorituskykyyn, koska tarkastus tietokannasta on hitaampaa kuin tokenista itsestään
> 
> Sessiot talletetaankin usein esimerkiksi nopeaan Redis-tietokantaan.
> Sources: 4/osa4d.md:304-314; 5/osa5a.md:636-640

### D-946bef

> Answer: Lyhyt voimassaoloaika (esim. `expiresIn: 60*60`) ei poista pääsyä heti, vaan rajaa tokenin käytön rajalliseen aikaan. Mitä lyhyempi aika, sitä turvallisempi ratkaisu, mutta käyttäjän pitää kirjautua useammin. Pääsyn saa poistettua välittömästi palvelinpuolen sessiolla (server side session): tieto jokaisesta myönnetystä tokenista talletetaan tietokantaan, ja voimassaolo tarkastetaan jokaisen API-pyynnön yhteydessä. Haittoja ovat backendin monimutkaistuminen ja hienoinen vaikutus suorituskykyyn, koska tietokannasta tarkastaminen on hitaampaa kuin tokenista itsestään. Usein sessiot talletetaankin nopeaan avain-arvo-kantaan, kuten Redisiin.
> Sources: 4/osa4d.md:266, 306-312; 5/osa5a.md:640

### D-9c46f3

> Answer: Lyhyt voimassaoloaika ei poista pääsyä heti. Se vain rajaa ajan, jonka token on käytettävissä: mitä lyhyempi aika, sitä turvallisempaa, mutta käyttäjän on kirjauduttava useammin. Välitön poisto onnistuu palvelinpuolen sessiolla: jokaisesta tokenista tallennetaan tieto tietokantaan, ja jokaisen API-pyynnön yhteydessä tarkistetaan, onko käyttöoikeus yhä voimassa. Tämän tavan haittoja ovat backendin monimutkaistuminen ja pieni suorituskykyhaitta, koska tarkistus tietokannasta on hitaampaa kuin tokenista itsestään. Siksi sessiot talletetaan usein nopeaan avain–arvo-tietokantaan, kuten Redisiin.
> Sources: 4/osa4d.md:306-314; 5/osa5a.md:636-640

### D-b84b6c

> Answer: Lyhyt voimassaoloaika ei poista pääsyä heti. Se vain rajaa ajan, jonka vääriin käsiin joutunut tai estettävän käyttäjän token toimii. Mitä lyhyempi aika, sitä turvallisempaa, mutta käyttäjän pitää silloin kirjautua useammin. Pääsyn saa poistettua välittömästi palvelinpuolen sessiolla: jokaisesta myönnetystä tokenista talletetaan tieto tietokantaan, ja jokaisen API-pyynnön yhteydessä tarkistetaan, onko oikeus yhä voimassa. Tämän tavan haitat ovat backendin monimutkaistuminen ja pieni suorituskykyhaitta, koska tietokannasta tarkistaminen on hitaampaa kuin tokenista itsestään. Sessiot talletetaankin usein nopeaan avain-arvo-kantaan, esimerkiksi Redisiin.
> Sources: 4/osa4d.md:306-312; 5/osa5a.md:636-640

### D-f70dbb

> Answer: Lyhyt voimassaoloaika ei poista pääsyä heti. Mitä lyhyempi voimassaolo, sitä turvallisempaa, mutta token on silti käytettävissä rajallisen ajan. Lisäksi käyttäjän täytyy kirjautua useammin. Välittömään poistoon tarvitaan palvelinpuolen sessio: API tallettaa tietokantaan tiedon jokaisesta myönnetystä tokenista ja tarkistaa jokaisen pyynnön yhteydessä, onko käyttöoikeus yhä voimassa. Tämän tavan haittoja ovat backendiin tuleva monimutkaisuus ja pieni suorituskykyvaikutus, koska tarkistus tietokannasta on hitaampi kuin tokenista itsestään. Siksi sessiot talletetaan usein nopeaan avain-arvo-tietokantaan, kuten Redisiin.
> Sources: 4/osa4d.md:306-312; 5/osa5a.md:636-640

## cf-05

**Question:** React-testi ei löydä getByText-komennolla tekstiä, joka on samassa elementissä muun tekstin perässä. Miten haen osalla tekstistä?

**Reference:** getByText hakee oletuksena elementtiä, jossa on vain annettu teksti. Lisää optio { exact: false }.

### D-01f21a

> Answer: Anna komennolle lisäoptio: `screen.getByText('Does not work anymore :(', { exact: false })`. Toinen tapa on `await screen.findByText('...')`, mutta toisin kuin muut ByText-komennot, se palauttaa promisen. `queryByText` ei aiheuta poikkeusta, jos elementtiä ei löydy, joten sillä voi varmistaa, ettei jokin renderöidy.
> Sources: 5/osa5c.md:226-261

### D-5be05f

> Answer: `getByText` etsii oletuksena elementtiä, joka sisältää vain annetun tekstin eikä mitään muuta. Osalla tekstistä haetaan lisäoptiolla, esim. `screen.getByText('Does not work anymore :(', { exact: false })`. Toinen tapa on käyttää komentoa `findByText`.
> Sources: 5/osa5c.md:204-251

### D-734652

> Answer: Anna `getByText`-komennolle lisäoptio: `screen.getByText('Does not work anymore :(', { exact: false })`. Toinen tapa on `await screen.findByText(...)`. Huomaa, että toisin kuin muut ByText-komennot, `findByText` palauttaa promisen.
> Sources: 5/osa5c.md:243-257

### D-8f4791

> Answer: `getByText` etsii oletuksena elementtiä, jossa on vain annettu teksti eikä mitään muuta. Osalla tekstistä haetaan antamalla lisäoptio: `screen.getByText('teksti', { exact: false })`. Toinen tapa on `await screen.findByText('teksti')`, mutta se palauttaa promisen. Jos elementin puuttumisen ei pidä aiheuttaa poikkeusta, voi käyttää komentoa `queryByText`.
> Sources: 5/osa5c.md:206-257

### D-a3b953

> Answer: `getByText` etsii oletuksena elementtiä, jossa on pelkästään annettu teksti eikä mitään muuta. Hae osalla tekstistä lisäoptiolla: `screen.getByText('...', { exact: false })`. Vaihtoehto on `await screen.findByText('...')`. Huomaa, että toisin kuin muut ByText-komennot, `findByText` palauttaa promisen.
> Sources: 5/osa5c.md:204-255

### D-c2d97b

> Answer: Lisää komennolle ekstraoptio: `screen.getByText('teksti', { exact: false })`. Toinen tapa on `await screen.findByText('teksti')`. Huomaa, että toisin kuin muut ByText-komennot, `findByText` palauttaa promisen.
> Sources: 5/osa5c.md:243-257

### D-ce6e19

> Answer: `getByText` etsii oletuksena elementtiä, joka sisältää vain annetun tekstin. Osalla tekstistä voi hakea lisäoptiolla, esim. `screen.getByText('Does not work anymore :(', { exact: false })`. Toinen tapa on `await screen.findByText(...)`, mutta huomaa, että `findByText` palauttaa promisen. Jos elementin puuttuminen ei saa aiheuttaa poikkeusta, käytä `queryByText`-komentoa.
> Sources: 5/osa5c.md:206-258

## cf-06

**Question:** Playwright-testimme käyttävät samaa tietokantaa ja kaatuilevat satunnaisesti. Mitkä asetukset laitan, että ne ajetaan yksi kerrallaan?

**Reference:** playwright.config.js: fullyParallel: false ja workers: 1. Oletuksena testit ajetaan rinnakkain.

### D-32c239

> Answer: Laita tiedostoon `playwright.config.js` asetukset `fullyParallel: false` ja `workers: 1`. Esimerkissä lisättiin myös `timeout: 3000`. Oletuksena testit ajetaan rinnakkain, ja yhteinen tietokanta aiheuttaa silloin ongelmia.
> Sources: 5/osa5d.md:199-211

### D-4dcb5c

> Answer: Lisää tiedostoon `playwright.config.js` asetukset `fullyParallel: false` ja `workers: 1`. Oletuksena testit ajetaan rinnakkain, ja yhteinen tietokanta aiheuttaa silloin ongelmia. Kurssin esimerkissä samaan kohtaan on lisätty myös `timeout: 3000`, joka lyhentää odotusaikaa.
> Sources: 5/osa5d.md:199-211

### D-72fb17

> Answer: Lisää `playwright.config.js`-tiedostoon asetukset `fullyParallel: false` ja `workers: 1`. Oletuksena testit ajetaan rinnakkain, mikä aiheuttaa ongelmia, kun testit käyttävät yhteistä tietokantaa. Materiaalin esimerkissä asetetaan samalla `timeout: 3000`.
> Sources: 5/osa5d.md:199-211

### D-761288

> Answer: Muuta tiedostoa `playwright.config.js` näin: `fullyParallel: false` ja `workers: 1`. Silloin testit suoritetaan yksi kerrallaan. Oletuksena ne ajetaan rinnakkain, mikä aiheuttaa ongelmia, kun testit käyttävät samaa tietokantaa. Esimerkissä odotusaika lyhennetään samalla asetuksella `timeout: 3000`.
> Sources: 5/osa5d.md:199-211

### D-916882

> Answer: Muuta tiedostoa `playwright.config.js` näin: `fullyParallel: false` ja `workers: 1`. Esimerkissä on lisäksi `timeout: 3000`. Oletuskonfiguraatiolla testit ajetaan rinnakkain, mikä aiheuttaa ongelmia, kun testit käyttävät yhteistä tietokantaa.
> Sources: 5/osa5d.md:199-211

### D-f4fc01

> Answer: Laita `playwright.config.js`-tiedostoon `fullyParallel: false` ja `workers: 1`. Oletuskonfiguraatiolla testit suoritetaan rinnakkain, mikä aiheuttaa ongelmia, kun testit käyttävät yhteistä tietokantaa. Kurssin esimerkissä on samalla myös `timeout: 3000`.
> Sources: 5/osa5d.md:199-211

### D-f693a6

> Answer: Laita tiedostoon `playwright.config.js` asetukset `fullyParallel: false` ja `workers: 1`. Oletuskonfiguraatiolla testit ajetaan rinnakkain, mikä aiheuttaa ongelmia, kun testit käyttävät yhteistä tietokantaa. Esimerkissä odotusaika on lisäksi lyhennetty asetuksella `timeout: 3000`.
> Sources: 5/osa5d.md:199-211

## cf-07

**Question:** Haen muistiinpanot fetchillä Zustand-sovelluksessa. Palvelin vastaa 404, mutta catch-lohkoni ei laukea. Miksi?

**Reference:** fetch ei heitä virhettä virhekoodista, vaan virheenkäsittely pitää tehdä itse (tarkista response.ok ja heitä virhe).

### D-4de911

> Answer: `fetch` ei heitä virhettä automaattisesti, vaikka statuskoodi olisi esimerkiksi 404 tai 500. Silloin `response.ok` on vain `false`; se on `true` ainoastaan statuskoodeilla 200–299. Virheenkäsittely tehdään itse: `if (!response.ok) { throw new Error('Failed to fetch notes') }`.
> Sources: 6/osa6d.md:2205-2244; 6/osa6b.md:367-369

### D-526d4e

> Answer: `fetch` ei heitä virhettä automaattisesti, vaikka statuskoodi olisi esimerkiksi 404. Virheenkäsittely täytyy tehdä itse, esim. `if (!response.ok) { throw new Error('Failed to fetch notes') }`. Vasta tämän jälkeen vastaus muunnetaan JSON-muotoon.
> Sources: 6/osa6d.md:2230-2240; 6/osa6b.md:369

### D-799a55

> Answer: `fetch` ei heitä virhettä automaattisesti, vaikka statuskoodi olisi 404 tai 500. Virheenkäsittely on tehtävä itse: tarkista `response.ok`, joka on `true` vain statuskoodeilla 200–299. Jos se on `false`, heitä virhe: `if (!response.ok) { throw new Error('Failed to fetch notes') }`.
> Sources: 6/osa6d.md:2230-2238; 6/osa6b.md:369

### D-8bdd47

> Answer: `fetch` ei heitä virhettä automaattisesti, vaikka statuskoodi olisi esimerkiksi 404 tai 500. Virheenkäsittely tehdään itse: tarkista `response.ok`, joka on `true` vain statuskoodeilla 200–299. Jos se on `false`, heitä virhe esimerkiksi näin: `if (!response.ok) { throw new Error('Failed to fetch notes') }`.
> Sources: 6/osa6b.md:357-369; 6/osa6d.md:2230-2240

### D-dd524c

> Answer: `fetch` ei automaattisesti heitä virhettä, vaikka statuskoodi olisi esimerkiksi 404. `response.ok` on true vain statuskoodeilla 200–299. Virheenkäsittely pitää tehdä itse, esimerkiksi `if (!response.ok) { throw new Error('Failed to fetch notes') }`.
> Sources: 6/osa6d.md:2226-2244; 6/osa6b.md:357-375

### D-e39660

> Answer: `fetch` ei heitä virhettä automaattisesti, vaikka statuskoodi olisi 404 tai 500. Tarkista `response.ok` itse, ja heitä tarvittaessa virhe: `if (!response.ok) { throw new Error('Failed to fetch notes') }`. `response.ok` on `true` vain statuskoodeilla 200–299.
> Sources: 6/osa6b.md:344-369

### D-fcf7fd

> Answer: `fetch` ei heitä virhettä automaattisesti, vaikka statuskoodi olisi esim. 404 tai 500. Virheenkäsittely on tehtävä itse: tarkista `response.ok`, joka on true vain statuskoodeilla 200–299, ja heitä virhe, jos se on false (`if (!response.ok) throw new Error(...)`).
> Sources: 6/osa6d.md:2230-2240; 6/osa6b.md:369

## cf-08

**Question:** TanStack Query hakee datan uudelleen aina, kun palaan selainikkunaan. Mistä se johtuu ja miten sen saa pois?

**Reference:** Se on oletus: stale-tilassa olevat kyselyt päivitetään ikkunan fokuksen vaihtuessa. Pois asetuksella refetchOnWindowFocus: false.

### D-465368

> Answer: TanStack Queryn oletustoiminto on päivittää kyselyt, joiden tila on stale, kun window focus vaihtuu. Toiminnon saa pois antamalla `useQuery`-kutsulle asetuksen `refetchOnWindowFocus: false`.
> Sources: 6/osa6c.md:417-434

### D-7f8636

> Answer: Oletuksena TanStack Query päivittää kyselyt, joiden tila on stale, kun window focus vaihtuu. Toiminnon saa pois kyselykohtaisella asetuksella `refetchOnWindowFocus: false`, esim. `useQuery({ queryKey: ['notes'], queryFn: getNotes, refetchOnWindowFocus: false })`.
> Sources: 6/osa6c.md:418-435

### D-83a009

> Answer: TanStack Query hakee datan oletuksena uudelleen, kun ikkuna saa fokuksen. Toiminnon saa pois antamalla `useQuery`-kutsulle option `refetchOnWindowFocus: false`.
> Sources: 6/osa6c.md:424-435

### D-927e0c

> Answer: TanStack Query päivittää oletuksena vanhentuneet (stale) kyselyt aina, kun ikkunan fokus vaihtuu. Toiminnon saa pois antamalla kyselylle option `useQuery({ queryKey: ['notes'], queryFn: getNotes, refetchOnWindowFocus: false })`.
> Sources: 6/osa6c.md:419-435

### D-943a4d

> Answer: TanStack Queryn oletustoiminta on, että kyselyt, joiden tila on stale, päivitetään, kun window focus vaihtuu. Toiminnon saa pois antamalla kyselylle `useQuery({ queryKey: ['notes'], queryFn: getNotes, refetchOnWindowFocus: false })`.
> Sources: 6/osa6c.md:417-437

### D-b5cab6

> Answer: TanStack Query päivittää oletuksena kyselyt, joiden tila on stale, kun ikkunan fokus vaihtuu. Toiminnon saa pois kyselykohtaisesti asetuksella `refetchOnWindowFocus: false`, esimerkiksi `useQuery({ queryKey: ['notes'], queryFn: getNotes, refetchOnWindowFocus: false })`.
> Sources: 6/osa6c.md:417-437

### D-dab568

> Answer: TanStack Query päivittää oletuksena kyselyt, joiden tila on `stale`, aina kun ikkunan fokus (window focus) vaihtuu. Toiminnon saa pois kyselykohtaisesti määrittämällä `useQuery({ queryKey: ['notes'], queryFn: getNotes, refetchOnWindowFocus: false })`.
> Sources: 6/osa6c.md:421-435

## cf-09

**Question:** Ajoin npm audit fix, mutta yli sata haavoittuvuutta jäi. Miksi se ei korjannut niitä, ja mitä riskiä niiden päivittämisessä on?

**Reference:** Se ei oletuksena päivitä kirjastoa, jonka major-versio muuttuisi. Tällainen päivitys (npm audit fix --force) voi rikkoa sovelluksen.

### D-40725c

> Answer: `npm audit fix` ei oletuksena päivitä kirjastoa, jonka major-versionumero on kasvanut. Tällainen päivitys voi rikkoa sovelluksen. `npm audit fix --force` tekisi päivitykset, mutta materiaalin esimerkissä se asentaisi uuden `react-scripts`-version, joka todennäköisesti hajottaisi kehitysympäristön. Siksi korjaukset jätettiin myöhemmäksi.
> Sources: 7/osa7e.md:371-395

### D-79c476

> Answer: `npm audit fix` ei oletuksena päivitä kirjastoa, jonka major-versionumero on kasvanut. Tällaisen riippuvuuden päivitys voi hajottaa sovelluksen. Kaikki ongelmat korjaa komento `npm audit fix --force`, mutta se tekee myös rikkovia muutoksia. Esimerkissä se asentaisi version `react-scripts@5.0.0`, joka on "breaking change".
> Sources: 7/osa7e.md:371-393

### D-7b3de6

> Answer: `npm audit fix` ei oletuksena päivitä kirjastoa, jonka major-versionumero on kasvanut. Tällaisen riippuvuuden päivitys voi hajottaa sovelluksen. `npm audit fix --force` päivittäisi kirjastot, mutta kurssin esimerkissä se olisi asentanut react-scriptsin uuden version, joka todennäköisesti hajottaisi sovelluskehitysympäristön. Siksi korjaukset jätettiin myöhemmäksi.
> Sources: 7/osa7e.md:369-395

### D-bc00f7

> Answer: `npm audit fix` ei oletuksena päivitä kirjastoa, jonka major-versionumero on kasvanut. Siksi kurssin esimerkissä haavoittuvuuksia jäi 104. Major-päivitys voi hajottaa sovelluksen. Kaikki korjaukset tekisi `npm audit fix --force`, mutta kurssin esimerkissä sitä ei uskallettu ajaa: se olisi asentanut uuden `react-scripts`-version, mikä on breaking change ja todennäköisesti hajottaisi kehitysympäristön.
> Sources: 7/osa7e.md:361-395

### D-dddc20

> Answer: `npm audit fix` ei oletuksena päivitä kirjastoa, jonka major-versionumero on kasvanut, koska päivitys saattaa hajottaa sovelluksen. `npm audit fix --force` tekisi päivitykset, mutta esimerkissä se olisi asentanut uuden `react-scripts`-version (breaking change). Se olisi todennäköisesti hajottanut sovelluskehitysympäristön, joten korjaus jätettiin myöhemmäksi.
> Sources: 7/osa7e.md:359-395

### D-eaf75d

> Answer: `npm audit fix` ei oletuksena päivitä kirjastoa, jonka major-versionumero on kasvanut. Tällainen päivitys voi rikkoa sovelluksen. Kaikki korjaukset breaking changes mukaan lukien tekee `npm audit fix --force`, joka voi esim. asentaa react-scripts@5.0.0:n, mikä on breaking change.
> Sources: 7/osa7e.md:369-393

### D-fe1f83

> Answer: `npm audit fix` ei oletuksena päivitä kirjastoa, jonka major-versionumero on kasvanut. Siksi haavoittuvuuksia jää (esimerkissä 104). Tällaisen riippuvuuden päivitys voi hajottaa sovelluksen. Kaikki ongelmat, myös rikkovat muutokset, korjaa `npm audit fix --force`.
> Sources: 7/osa7e.md:369-385

## cf-10

**Question:** Supertest-testini .expect('Content-Type', 'application/json') epäonnistuu, vaikka palvelin palauttaa JSONia. Mikä on vikana?

**Reference:** Merkkijonon pitää täsmätä kokonaan, mutta headerissa on myös charset=utf-8. Käytä säännöllistä lauseketta /application\/json/.

### D-0b5121

> Answer: Merkkijono `'application/json'` vaatii, että otsakkeen arvo on täsmälleen tämä. Otsake sisältää kuitenkin muutakin, joten käytä säännöllistä lauseketta: `.expect('Content-Type', /application\/json/)`. Säännöllinen lauseke tarkistaa vain, että arvo sisältää tekstin.
> Sources: 4/osa4b.md:122-150

### D-11c577

> Answer: Merkkijonoa käytettäessä headerin arvon täytyy olla täsmälleen sama. Todellinen arvo on `application/json; charset=utf-8`, joten vertailu epäonnistuu. Käytä regexiä `.expect('Content-Type', /application\/json/)`, jolle riittää, että header sisältää merkkijonon.
> Sources: 4/osa4b.md:136-152

### D-37ea40

> Answer: Merkkijonoa käytettäessä headerin arvon täytyy olla täsmälleen sama. Todellinen arvo on `application/json; charset=utf-8`, joten vertailu epäonnistuu. Käytä regexiä: `.expect('Content-Type', /application\/json/)`. Regexille riittää, että header sisältää merkkijonon.
> Sources: 4/osa4b.md:134-152

### D-a89df9

> Answer: Kun arvo annetaan merkkijonona, headerin on oltava täsmälleen sama. Todellinen arvo on kuitenkin `application/json; charset=utf-8`. Käytä regexiä `.expect('Content-Type', /application\/json/)`, jolle riittää, että header sisältää merkkijonon.
> Sources: 4/osa4b.md:136-152

### D-d70120

> Answer: Merkkijonolla verrattaessa headerin arvon täytyy olla täsmälleen sama. Todellinen arvo on kuitenkin `application/json; charset=utf-8`. Käytä siksi regexiä `.expect('Content-Type', /application\/json/)`, joka hyväksyy headerin, joka sisältää merkkijonon.
> Sources: 4/osa4b.md:134-152

### D-e949dc

> Answer: Kun odotusarvo on merkkijono, headerin pitää olla täsmälleen sama. Todellinen arvo on kuitenkin `application/json; charset=utf-8`, joten vertailu epäonnistuu. Käytä regexiä, joka hyväksyy arvon, joka sisältää merkkijonon: `.expect('Content-Type', /application\/json/)`.
> Sources: 4/osa4b.md:136-152

### D-f94ae5

> Answer: Merkkijonoa käytettäessä headerin arvon pitää olla täsmälleen sama. Todellinen arvo on `application/json; charset=utf-8`. Käytä siksi regexiä: `.expect('Content-Type', /application\/json/)`. Regexille riittää, että header sisältää merkkijonon.
> Sources: 4/osa4b.md:122-152

## cf-11

**Question:** Miten kytken Apollo Clientin välimuistin pois vain yhdeltä kyselyltä?

**Reference:** Anna kyselylle fetchPolicy: 'no-cache'. Saman voi tehdä koko sovellukselle.

### D-157557

> Answer: Määrittele kyselylle välimuistin käyttöä ohjaavan `fetchPolicy`:n arvoksi `no-cache`. Välimuistin voi kytkeä pois samalla tavalla myös koko sovelluksesta.
> Sources: 8/osa8d.md:351

### D-63aa04

> Answer: Anna kyselyn välimuistin käyttöä ohjaavalle `fetchPolicy`-optiolle arvo `no-cache`. Saman voi tehdä myös koko sovellukselle.
> Sources: 8/osa8d.md:351

### D-713587

> Answer: Anna kyselyn `fetchPolicy`-asetukselle arvo `no-cache`. Samalla tavalla välimuistin voi kytkeä pois myös koko sovelluksesta.
> Sources: 8/osa8d.md:351

### D-80f93b

> Answer: Anna kyselylle `fetchPolicy`-arvoksi `no-cache`. Samalla asetuksella välimuistin voi kytkeä pois myös koko sovelluksesta.
> Sources: 8/osa8d.md:351

### D-c0b653

> Answer: Anna kyselyn `fetchPolicy`-asetukselle arvo `no-cache`. Saman asetuksen voi antaa myös koko sovellukselle.
> Sources: 8/osa8d.md:351

### D-da47e9

> Answer: Anna kyselyn `fetchPolicy`-asetukselle arvo `no-cache`. Samalla tavalla välimuistin voi kytkeä pois myös koko sovelluksesta.
> Sources: 8/osa8d.md:351

### D-e03608

> Answer: Anna kyselylle `fetchPolicy`-asetuksen arvoksi `no-cache`. Samalla asetuksella välimuistin voi kytkeä pois myös koko sovellukselta. Välimuistin epäajantasainen data voi aiheuttaa vaikeasti havaittavia bugeja.
> Sources: 8/osa8d.md:349-353

## cf-12

**Question:** GraphQL-skeemassani henkilöllä on kenttä address, mutta tallennetuissa olioissa on vain street ja city. Riittääkö Apollon oletusresolveri, ja pitääkö muillekin kentille kirjoittaa omat?

**Reference:** Ei riitä addressille: sille tarvitaan oma resolveri, joka kokoaa kadun ja kaupungin. Muut kentät (name, phone, id) hoitaa yhä oletusresolveri.

### D-0af583

> Answer: Oletusresolveri ei riitä, koska tallennetuissa olioissa ei ole kenttää `address`. Tyypin `Person` kentälle `address` tarvitaan oma resolveri, joka palauttaa `{ street: root.street, city: root.city }`. Parametri `root` on käsiteltävä henkilöolio. Muille kentille ei tarvitse kirjoittaa omia resolvereita: `name`, `phone` ja `id` palautetaan oletusresolverilla.
> Sources: 8/osa8a.md:546-571

### D-309572

> Answer: Oletusresolveri ei riitä. Se palauttaa olion vastaavan kentän arvon, eikä talletetuilla olioilla ole kenttää `address`. Tyypin `Person` kentälle `address` tarvitaan oma resolveri, esimerkiksi `address: (root) => ({ street: root.street, city: root.city })`. Muille kentille (`name`, `phone`, `id`) ei tarvitse kirjoittaa omia resolvereita. Omat resolverit voi määritellä vain osalle tyypin kentistä, ja oletusresolveri hoitaa loput.
> Sources: 8/osa8a.md:485-571

### D-427593

> Answer: Oletusresolveri ei riitä, koska tallennetuilla olioilla ei ole kenttää `address`. Tyypin `Person` kentälle `address` tarvitaan oma resolveri, joka palauttaa olion `{ street, city }` (esim. `address: ({ street, city }) => ({ street, city })`). Muita kenttiä, kuten `name`, `phone` ja `id`, ei tarvitse kirjoittaa itse, koska ne palautetaan oletusresolverilla.
> Sources: 8/osa8a.md:548-587; 8/osa8a.md:622-640; 8/osa8c.md:100-107

### D-4ed2aa

> Answer: Oletusresolveri ei riitä, koska tallennetuilla olioilla ei ole kenttää `address`. Tyypin `Person` kentälle `address` tarvitaan oma resolveri, joka palauttaa `{ street: root.street, city: root.city }` (tai destrukturoi parametrin muotoon `({ street, city }) => ({ street, city })`). Muita kenttiä (name, phone, id) ei tarvitse kirjoittaa itse, koska ne palautetaan oletusresolverilla.
> Sources: 8/osa8a.md:520-642

### D-8f038a

> Answer: Oletusresolveri ei riitä, koska talletetuilla olioilla ei ole kenttää `address`. Tyypin `Person` kentälle `address` lisätään oma resolveri: `Person: { address: (root) => ({ street: root.street, city: root.city }) }`. Muut kentät (`name`, `phone`, `id`) toimivat edelleen oletusresolverilla, joten niille ei tarvitse kirjoittaa omia.
> Sources: 8/osa8a.md:520-590

### D-b68f70

> Answer: Oletusresolveri ei riitä kentälle `address`, koska olioilla ei ole sellaista kenttää. Määrittele resolveri `Person: { address: (root) => ({ street: root.street, city: root.city }) }`. Muille kentille (`name`, `phone`, `id`) ei tarvitse kirjoittaa omia resolvereita. Oletusresolveri palauttaa olion vastaavan kentän, ja omat resolverit voi määritellä vain osalle kentistä.
> Sources: 8/osa8a.md:485-509, 546-571

### D-f29b39

> Answer: Ei riitä. Tallennetuilla olioilla ei ole kenttää `address`, joten tyypin `Person` kentälle `address` tarvitaan oma resolveri, joka muodostaa olion: `Person: { address: ({ street, city }) => ({ street, city }) }`. Muille kentille ei tarvitse kirjoittaa omia resolvereita. Kentät `name`, `phone` ja `id` hoituvat oletusresolverilla. Omia resolvereita voi määritellä vain osalle tyypin kentistä ja jättää loput oletusresolverille.
> Sources: 8/osa8a.md:509-518; 8/osa8a.md:546-642

## cf-13

**Question:** Montako tehtävää GraphQL-osasta pitää tehdä, jotta siitä saa suorituksen, ja mitä muuta merkintä vaatii?

**Reference:** Vähintään 22 tehtävää. Merkintää varten pitää olla ilmoittautunut kyseistä osaa vastaavaan kurssiin (ja merkitä kurssi suoritetuksi palautussovelluksessa).

### D-074acc

> Answer: Suoritukseen tarvitaan vähintään 22 tehtävää. Tehtävät palautetaan osan omaan kurssi-instanssiin palautussovelluksessa, ja kurssi pitää merkitä siellä suoritetuksi. Merkintää ei voida kirjata, jos et ole ilmoittautunut tätä osaa vastaavaan kurssiin.
> Sources: 8/osa8e.md:988-998

### D-0b48de

> Answer: GraphQL-osasta pitää tehdä vähintään 22 tehtävää. Tehtävät palautetaan palautussovelluksessa omaan kurssi-instanssiinsa, ja kurssi merkitään siellä suoritetuksi. Suoritusmerkintää ei voida kirjata, ellet ole ilmoittautunut tätä osaa vastaavaan kurssiin.
> Sources: 8/osa8e.md:988-998

### D-72427b

> Answer: Suoritukseen tarvitaan vähintään 22 tehtävää. Ne palautetaan osan omaan kurssi-instanssiin palautussovelluksessa, ja kurssi merkitään siellä suoritetuksi. Merkintää ei voida kirjata, ellei ole ilmoittautunut tätä osaa vastaavaan kurssiin. Osan laajuus on 1 op.
> Sources: 8/osa8e.md:988-998; 0/osa0a.md:73-75

### D-78ea9d

> Answer: Suoritukseen tarvitaan vähintään 22 tehtävää. Tehtävät palautetaan osan omaan kurssi-instanssiin palautussovelluksessa, ja suoritusmerkintää varten kurssi pitää merkitä siellä suoritetuksi. Merkintää ei voida kirjata, ellet ole ilmoittautunut osaa vastaavaan kurssiin.
> Sources: 8/osa8e.md:988-998

### D-915727

> Answer: Suoritukseen tarvitaan vähintään 22 tehtävää. Tehtävät palautetaan palautussovelluksessa osan omaan kurssi-instanssiin, ja kurssi merkitään siellä suoritetuksi. Suoritusmerkintää ei voida kirjata, ellet ole ilmoittautunut tätä osaa vastaavaan kurssiin. Osa on 1 op (CSM14113).
> Sources: 8/osa8e.md:988-998; 0/osa0a.md:73-75

### D-af04bc

> Answer: Suoritukseen tarvitaan vähintään 22 tehtävää. Tehtävät palautetaan palautussovelluksessa omaan kurssi-instanssiinsa (fs-graphql), ja kurssi merkitään siellä suoritetuksi. Suoritusmerkintää ei voida kirjata, ellet ole ilmoittautunut osaa vastaavaan kurssiin.
> Sources: 8/osa8e.md:988-996; 0/osa0a.md:75-77

### D-f4eaec

> Answer: Suoritukseen tarvitaan vähintään 22 tehtävää. Tehtävät palautetaan palautussovelluksessa osan omaan kurssi-instanssiin, ja kurssi merkitään siellä suoritetuksi. Suoritusmerkintää ei voida kirjata, ellet ole ilmoittautunut osaa vastaavaan kurssiin. Osa 8 on laajuudeltaan 1 op.
> Sources: 8/osa8e.md:988-998; 0/osa0a.md:72-74

## cf-14

**Question:** Lisäsin Mongoose-skeeman username-kenttään unique: true, mutta kantaan menee silti samoja nimiä. Mistä se voi johtua?

**Reference:** Kannassa on todennäköisesti jo kaksoiskappaleita, jolloin indeksiä ei muodosteta. Poista ne, niin indeksi syntyy.

### D-1d00d0

> Answer: Todennäköisesti tietokannassa on jo dokumentteja, jotka rikkovat yksikäsitteisyysehdon. Silloin yksikäsitteisyyden takaavaa indeksiä ei muodosteta. Poista päällekkäiset käyttäjänimet, jotta tietokanta on eheässä tilassa, niin indeksi muodostuu ja ehto alkaa toimia.
> Sources: 4/osa4c.md:379

### D-23ec96

> Answer: Todennäköinen syy on, että kannassa oli jo dokumentteja, jotka rikkovat yksikäsitteisyysehtoa. Silloin yksikäsitteisyysindeksiä ei muodosteta. Poista päällekkäiset käyttäjät, jotta indeksi muodostuu. Kurssin esimerkissä testi oli lisännyt käyttäjän `root` kahdesti. Duplikaattiavaimen virhe (`E11000 duplicate key error`) kannattaa käsitellä errorHandlerissa ja palauttaa siitä 400.
> Sources: 4/osa4c.md:356-399

### D-3ee8e5

> Answer: Jos tietokannassa on jo yksikäsitteisyysehtoa rikkovia dokumentteja, indeksiä ei muodosteta. Poista duplikaatit, jotta indeksi muodostuu ja kanta on eheässä tilassa. Huomaa myös, että rikkomus ei tule `ValidationError`ina vaan `MongoServerError`ina (`E11000 duplicate key error`), joten virheenkäsittelijää pitää laajentaa käsittelemään se.
> Sources: 4/osa4c.md:356-392

### D-67a649

> Answer: Jos tietokannassa on jo dokumentteja, jotka rikkovat yksikäsitteisyysehdon, indeksiä ei muodosteta. Poista duplikaatit, jotta tietokanta on eheässä tilassa. Silloin indeksi muodostuu ja koodi toimii.
> Sources: 4/osa4c.md:379

### D-775246

> Answer: Yksikäsitteisyysindeksiä ei muodosteta, jos tietokannassa on jo dokumentteja, jotka rikkovat ehtoa. Poista ensin duplikaatit, esimerkiksi testien kahdesti lisäämät käyttäjät, jotta indeksi muodostuu. Lisäksi Mongoosen validaatiot eivät huomaa indeksin rikkoutumista. Rikkominen tuottaa virheen `MongoServerError` (E11000 duplicate key error) eikä virhettä `ValidationError`, joten virheenkäsittelijää pitää laajentaa.
> Sources: 4/osa4c.md:379-381; 4/osa4d.md:287-290

### D-aa616b

> Answer: Yksikäsitteisyysindeksiä ei muodosteta, jos tietokannassa on jo dokumentteja, jotka rikkovat ehdon. Poista duplikaatit, esim. testin kahteen kertaan lisäämät `root`-käyttäjät, ja varmista, että kanta on eheässä tilassa, niin indeksi muodostuu. Duplikaatin lisääminen tuottaa sen jälkeen virheen `MongoServerError` (`E11000 duplicate key error`), jonka voi käsitellä errorHandlerissa statuskoodilla 400.
> Sources: 4/osa4c.md:356-397

### D-ed9355

> Answer: Yksikäsitteisyysindeksiä ei muodosteta, jos tietokannassa on jo dokumentteja, jotka rikkovat ehtoa. Varmista, että kanta on eheässä tilassa, ja poista päällekkäiset dokumentit (esim. testin kahdesti lisäämä käyttäjä `root`), jotta indeksi muodostuu ja koodi toimii.
> Sources: 4/osa4c.md:379

## cf-15

**Question:** Projektin build:ui-skripti kopioi frontendin backendiin, mutta Windows-koneellani se ei toimi. Mitä teen?

**Reference:** Käytä PowerShell-versiota skriptistä (Remove-Item, Copy-Item). Tarkista, että terminaali on PowerShell eikä Command Prompt; Git Bashissa Linux-komennot voivat toimia.

### D-00f4f8

> Answer: Skriptin shell-komennot eivät toimi Windowsissa natiivisti. Käytä PowerShell-versiota: `"build:ui": "@powershell Remove-Item -Recurse -Force dist && cd ../frontend && npm run build && @powershell Copy-Item dist -Recurse ../backend"`. Jos sekään ei toimi, tarkista, että kehitysympäristön terminaali on PowerShell eikä esimerkiksi Command Prompt. Git Bashissa tai muussa Linuxia matkivassa terminaalissa Linux-tyyppiset komennot saattavat toimia myös Windowsilla. Polut riippuvat frontendin ja backendin hakemistojen sijainnista.
> Sources: 3/osa3b.md:351-361

### D-05715a

> Answer: `build:ui`:n shell-komennot (`rm -rf`, `cp -r`) eivät toimi natiivisti Windowsilla. Käytä PowerShell-versiota:
> 
> `"build:ui": "@powershell Remove-Item -Recurse -Force dist && cd ../frontend && npm run build && @powershell Copy-Item dist -Recurse ../backend"`
> 
> Jos skripti ei vieläkään toimi, tarkista, että terminaali on PowerShell eikä esimerkiksi Command Prompt. Git Bashissa tai muussa Linuxia matkivassa ympäristössä Linuxin kaltaiset komennot voivat toimia sellaisenaan.
> Sources: 3/osa3b.md:353-361

### D-61cdf7

> Answer: Skriptin shell-komennot eivät toimi natiivisti Windowsissa. Käytä PowerShell-muotoa: `"build:ui": "@powershell Remove-Item -Recurse -Force dist && cd ../frontend && npm run build && @powershell Copy-Item dist -Recurse ../backend"`. Jos skripti ei vieläkään toimi, varmista, että terminaalisi on PowerShell eikä esimerkiksi Command Prompt. Git Bashissa tai muussa Linuxia matkivassa terminaalissa Linux-komennot voivat toimia sellaisenaan. Polut riippuvat frontend- ja backend-hakemistojen sijainnista.
> Sources: 3/osa3b.md:351-364

### D-667911

> Answer: Skriptin shell-komennot eivät toimi natiivisti Windowsissa. Käytä PowerShell-versiota: `"build:ui": "@powershell Remove-Item -Recurse -Force dist && cd ../frontend && npm run build && @powershell Copy-Item dist -Recurse ../backend"`. Tarkista myös, että terminaalisi on PowerShell eikä esimerkiksi Command Prompt. Git Bashilla tai muulla Linuxia matkivalla ympäristöllä Linux-komennot voivat toimia sellaisenaan. Polut riippuvat frontend- ja backend-hakemistojen sijainnista.
> Sources: 3/osa3b.md:353-361

### D-87abd9

> Answer: Skriptin shell-komennot eivät toimi natiivisti Windowsilla. Käytä PowerShell-versiota: `"build:ui": "@powershell Remove-Item -Recurse -Force dist && cd ../frontend && npm run build && @powershell Copy-Item dist -Recurse ../backend"`. Tarkista myös, että terminaalisi on PowerShell eikä esimerkiksi Command Prompt. Git Bashissa tai muussa Linuxia matkivassa ympäristössä Linux-komennot saattavat toimia sellaisinaan. Polut riippuvat frontendin ja backendin hakemistojen sijainnista.
> Sources: 3/osa3b.md:350-361

### D-8f8fa8

> Answer: Skriptin shell-komennot eivät toimi natiivisti Windowsissa. Käytä PowerShell-versiota: `"build:ui": "@powershell Remove-Item -Recurse -Force dist && cd ../frontend && npm run build && @powershell Copy-Item dist -Recurse ../backend"`. Tarkista, että terminaalisi on PowerShell eikä esim. Command Prompt. Git Bashilla tai muulla Linuxia matkivalla ympäristöllä Linux-komennot saattavat toimia myös Windowsissa. Huomaa lisäksi, että skriptin polut riippuvat frontendin ja backendin hakemistojen sijainnista.
> Sources: 3/osa3b.md:350-361

### D-ba49bb

> Answer: `rm` ja `cp` eivät toimi natiivisti Windowsissa. Käytä muotoa `"build:ui": "@powershell Remove-Item -Recurse -Force dist && cd ../frontend && npm run build && @powershell Copy-Item dist -Recurse ../backend"`. Tarkista, että terminaalisi on PowerShell eikä Command Prompt. Git Bashilla tai muulla Linuxia matkivalla ympäristöllä Linux-komennot saattavat toimia. Polut riippuvat frontendin ja backendin hakemistojen sijainnista.
> Sources: 3/osa3b.md:339-361

## cf-16

**Question:** ESLint valittaa Windowsissa rivinvaihdoista: Expected linebreaks to be LF but found CRLF. Mitä kurssi neuvoo?

**Reference:** Tyylisääntö vaatii Unix-rivinvaihdot. Aseta VS Code käyttämään niitä (LF) käyttöjärjestelmästä riippumatta.

### D-17eef0

> Answer: Tyylisäännössä rivinvaihtojen tyypiksi on määritelty `unix`. Kurssi suosittelee Unix-rivinvaihtoja (`\n`) käyttöjärjestelmästä riippumatta, koska ne toimivat useimmissa käyttöjärjestelmissä ja helpottavat yhteistyötä. Määritä Visual Studio Code käyttämään Unix-tyyppisiä rivinvaihtoja.
> Sources: 3/osa3d.md:300

### D-6a5159

> Answer: Tyylisäännössä rivinvaihtojen tyypiksi on määritelty `unix`, ja kurssi suosittelee Unix-rivinvaihtoja (`\n`) käyttöjärjestelmästä riippumatta. Konfiguroi Visual Studio Code käyttämään Unix-tyyppisiä rivinvaihtoja.
> Sources: 3/osa3d.md:300

### D-72fa73

> Answer: Tyylisäännössä on `linebreak-style: unix`, ja Unix-rivinvaihtoja (`\n`) suositellaan käyttöjärjestelmästä riippumatta. Konfiguroi Visual Studio Code käyttämään Unix-tyyppisiä rivinvaihtoja.
> Sources: 3/osa3d.md:289, 300

### D-a7b79d

> Answer: Tyylisäännössä rivinvaihtojen tyyppi on `unix`. Kurssi suosittelee Unix-tyyppisiä rivinvaihtoja (`\n`) käyttöjärjestelmästä riippumatta. Konfiguroi Visual Studio Code käyttämään Unix-tyyppisiä rivinvaihtoja.
> Sources: 3/osa3d.md:300

### D-b3ae81

> Answer: Tyylisäännössä rivinvaihtojen tyypiksi on määritelty `unix`. Kurssi suosittelee Unix-tyyppisiä rivinvaihtoja (`\n`) käyttöjärjestelmästä riippumatta, koska ne ovat yhteensopivia useimpien käyttöjärjestelmien kanssa ja helpottavat yhteistyötä. Konfiguroi Visual Studio Code käyttämään Unix-tyyppisiä rivinvaihtoja.
> Sources: 3/osa3d.md:300

### D-b49f0f

> Answer: Tyylisäännössä rivinvaihtojen tyypiksi on määritelty `unix`. Kurssi suosittelee Unix-rivinvaihtoja (`\n`) käyttöjärjestelmästä riippumatta, koska ne toimivat useimmissa moderneissa käyttöjärjestelmissä ja helpottavat yhteistyötä. Konfiguroi Visual Studio Code käyttämään Unix-tyyppisiä rivinvaihtoja.
> Sources: 3/osa3d.md:280-300

### D-e506c3

> Answer: Tyylisäännössä rivinvaihtojen tyypiksi on määritelty `unix`, ja Unix-rivinvaihtoja (`\n`) suositellaan käyttöjärjestelmästä riippumatta. Konfiguroi Visual Studio Code käyttämään Unix-tyyppisiä rivinvaihtoja.
> Sources: 3/osa3d.md:300

## cf-17

**Question:** Kannattaako kirjautumistoken tallettaa local storageen, ja ovatko httpOnly-evästeet varmasti turvallisempi vaihtoehto?

**Reference:** Pieni riski, jos sovelluksessa on XSS-aukko; älä käytä, jos tokenin vuotaminen olisi vakavaa. httpOnly-evästekään ei ole vedenpitävä, ja se on SPA:ssa hankalampi. Tärkeintä on estää XSS.

### D-11c32e

> Answer: Local storage voi olla pienimuotoinen turvallisuusriski, jos sovelluksessa on XSS-aukko. React kuitenkin sanitoi renderöimänsä sisällön. Jos haluaa pelata varman päälle, tokenia ei kannata tallettaa local storageen ainakaan silloin, kun tokenin joutuminen vääriin käsiin olisi vakavaa. HttpOnly-evästeitä on tarjottu turvallisemmaksi vaihtoehdoksi, koska JavaScript ei pääse niihin käsiksi. Ne eivät silti ole vedenpitävä ratkaisu, ja joidenkin mukaan ne ovat yhtä "turvattomia" kuin local storage. Lisäksi SPA:n toteuttaminen niillä ei ole helppoa, koska kirjautumista varten tarvittaisiin erillinen näkymä. Tärkeintä on ohjelmoida tavoilla, jotka minimoivat XSS-riskit.
> Sources: 5/osa5a.md:636-650

### D-121704

> Answer: Local storage voi olla pienimuotoinen riski, jos sovelluksessa on XSS-aukko. React kuitenkin sanitoi renderöimänsä sisällön. Jos haluaa pelata varman päälle, tokenia ei kannata tallettaa local storageen ainakaan silloin, kun tokenin joutumisella vääriin käsiin olisi traagisia seurauksia. HttpOnly-evästeitä on tarjottu turvallisemmaksi vaihtoehdoksi, koska JavaScript ei pääse niihin käsiksi. SPA-sovelluksessa niiden käyttö ei ole helppoa, koska se vaatisi erillisen kirjautumisnäkymän. Ne eivät myöskään ole vedenpitäviä, ja joidenkin mukaan ne ovat yhtä turvattomia kuin local storage. Tärkeintä on ohjelmoida tavoilla, jotka minimoivat XSS-riskin.
> Sources: 5/osa5a.md:636-650

### D-72db1f

> Answer: Local storage voi olla pienimuotoinen turvallisuusriski, jos sovelluksessa on XSS-aukko. Reactilla XSS ei normaalisti ole mahdollinen, koska React sanitoi renderöimänsä sisällön. Varman päälle pelaavan ei kannata tallettaa tokenia local storageen ainakaan silloin, kun tokenin joutuminen vääriin käsiin olisi vakavaa. httpOnly-evästeitä on tarjottu turvallisemmaksi, koska JavaScript ei pääse niihin käsiksi. Niiden toteuttaminen SPA-sovelluksessa ei ole helppoa, koska se vaatisi erillisen kirjautumisnäkymän. Eikä httpOnly-ratkaisu ole vedenpitävä: joidenkin mukaan se on yhtä turvaton kuin local storage. Tärkeintä on ohjelmoida tavoilla, jotka minimoivat XSS-riskin.
> Sources: 5/osa5a.md:636-650

### D-a0c377

> Answer: Tokenin tallentaminen local storageen voi olla pienimuotoinen turvallisuusriski, jos sovelluksessa on XSS-aukko. React kuitenkin sanitoi renderöimänsä sisällön. Jos haluaa pelata varman päälle, tokenia ei kannata tallettaa local storageen ainakaan silloin, kun sen joutumisella vääriin käsiin olisi traagisia seurauksia. httpOnly-evästeitä on tarjottu turvallisemmaksi, koska JavaScript ei pääse tunnisteeseen käsiksi. SPA-sovelluksessa niiden käyttö ei ole helppoa, vaan vaatisi erillisen kirjautumisnäkymän. Ne eivät myöskään ole vedenpitäviä: joidenkin mukaan ne ovat yhtä turvattomia kuin local storage. Tärkeintä on ohjelmoida tavoilla, jotka minimoivat XSS-riskit.
> Sources: 5/osa5a.md:642-648

### D-b9be10

> Answer: Tokenin tallentaminen local storageen voi olla pienimuotoinen turvallisuusriski, jos sovelluksessa on XSS-aukko. React kuitenkin sanitoi renderöimänsä sisällön. Jos haluaa pelata varman päälle, tokenia ei kannata tallettaa local storageen ainakaan silloin, kun tokenin joutumisella vääriin käsiin olisi traagisia seurauksia.
> 
> httpOnly-evästeitä on tarjottu turvallisemmaksi vaihtoehdoksi, koska JavaScript ei pääse niihin käsiksi. SPA-sovelluksessa niiden käyttö ei ole helppoa, vaan se vaatisi erillisen kirjautumisnäkymän. Ne eivät myöskään ole vedenpitäviä, ja joidenkin mukaan ne ovat yhtä "turvattomia" kuin local storage. Tärkeintä on joka tapauksessa ohjelmoida sovellus tavoilla, jotka minimoivat XSS-riskit.
> Sources: 5/osa5a.md:636-650

### D-d9887a

> Answer: Local storage voi olla pienimuotoinen riski, jos sovelluksessa on XSS-aukko. Reactin sanitointi tekee XSS:n normaalisti vaikeaksi. Varman päälle pelatessa tokenia ei kannata tallettaa local storageen, jos sen joutuminen vääriin käsiin olisi vakavaa. httpOnly-evästeitä on tarjottu turvallisemmaksi ratkaisuksi, koska JavaScript ei pääse niihin käsiksi. SPA-sovelluksessa ne eivät kuitenkaan ole helppoja, koska vaativat erillisen kirjautumisnäkymän. Ne eivät myöskään ole vedenpitäviä: joidenkin mukaan ne ovat yhtä turvattomia. Tärkeintä on minimoida XSS-riskit.
> Sources: 5/osa5a.md:640-648

### D-f3bfcd

> Answer: Tokenin tallennus local storageen voi olla pienimuotoinen turvallisuusriski, jos sovelluksessa on XSS-aukko. React sanitoi renderöimänsä sisällön, joten aukkoa ei normaalisti pitäisi olla. Varman päälle pelaava ei tallenna tokenia local storageen, ainakaan jos tokenin joutuminen vääriin käsiin olisi traagista. httpOnly-evästeitä on tarjottu turvallisemmaksi, koska JavaScript ei pääse niihin käsiksi. Ne eivät kuitenkaan ole vedenpitäviä, ja joidenkin mukaan ne ovat yhtä "turvattomia" kuin local storage. Lisäksi niiden käyttö SPA-sovelluksessa on vaikeaa ja vaatisi erillisen kirjautumisnäkymän. Tärkeintä on ohjelmoida tavoilla, jotka minimoivat XSS-riskin.
> Sources: 5/osa5a.md:636-648

## cf-18

**Question:** Lisäsin GraphQL-mutaatiolla uuden henkilön, mutta lista ei päivity ennen sivun lataamista. Työkaveri ehdotti pollausta – mitä haittoja siinä on?

**Reference:** Apollo ei päivitä välimuistia itse. Pollaus (pollInterval) tuo kaikkien lisäykset näkyviin, mutta aiheuttaa turhaa verkkoliikennettä ja sivu voi välkkyä. Vaihtoehto on refetchQueries.

### D-0e43ec

> Answer: Pollauksen haitat:
> - se aiheuttaa turhaa verkkoliikennettä
> - sivu voi alkaa välkkyä, koska komponentti renderöidään uudelleen jokaisen kyselyn yhteydessä ja `result.loading` on hetken tosi, jolloin "loading..." vilahtaa ruudulla
> 
> Etuina ovat yksinkertaisuus ja se, että muiden käyttäjien lisäykset näkyvät heti kaikille. Vaihtoehto on `useMutation`-hookin `refetchQueries: [{ query: ALL_PERSONS }]`. Silloin liikennettä syntyy vain tarvittaessa, mutta muiden käyttäjien muutokset eivät siirry kaikille.
> Sources: 8/osa8b.md:556-619

### D-2a00f3

> Answer: Pollaus (esim. `pollInterval: 2000`) on yksinkertainen ja tuo myös muiden käyttäjien lisäykset heti kaikille. Haittoja ovat turha verkkoliikenne ja sivun välkkyminen: komponentti renderöidään uudelleen jokaisella kyselyllä, ja `loading...` vilahtaa ruudulla. Vaihtoehto on mutaation `refetchQueries: [{ query: ALL_PERSONS }]`. Silloin liikennettä syntyy vain tarvittaessa, mutta muiden käyttäjien muutokset eivät siirry kaikille.
> Sources: 8/osa8b.md:556-619

### D-50de30

> Answer: Pollauksessa kysely tehdään palvelimelle toistuvasti, esim. `pollInterval: 2000`. Haittoja on kaksi: turha verkkoliikenne ja sivun välkkyminen. Välkkyminen johtuu siitä, että komponentti renderöidään uudelleen jokaisen kyselyn yhteydessä ja `loading...`-teksti vilahtaa ruudulla. Hyviä puolia ovat yksinkertaisuus ja se, että muiden käyttäjien lisäykset näkyvät heti kaikille. Vaihtoehto on mutaation `refetchQueries: [{ query: ALL_PERSONS }]`.
> Sources: 8/osa8b.md:556-617

### D-583e2a

> Answer: Pollaus (esimerkiksi `pollInterval: 2000`) on yksinkertainen ja tuo muiden käyttäjien lisäykset heti kaikkien selaimiin. Haittoja on kaksi. Se aiheuttaa turhaa verkkoliikennettä. Lisäksi sivu voi välkkyä, koska komponentti renderöidään uudelleen jokaisella kyselyllä ja `result.loading` on hetken tosi, jolloin "loading..." vilahtaa näytöllä. Vaihtoehto on `useMutation`-hookin `refetchQueries: [{ query: ALL_PERSONS }]`. Se tekee kyselyjä vain tarpeen mukaan, mutta muiden käyttäjien tekemät muutokset eivät silloin päivity kaikille.
> Sources: 8/osa8b.md:556-619

### D-847445

> Answer: Pollauksen haittoja ovat turha verkkoliikenne ja sivun välkkyminen. Komponentti renderöidään jokaisella kyselyllä, ja `result.loading` on hetken tosi, jolloin "loading..." vilahtaa (esim. `pollInterval: 2000`). Etuna on, että muiden lisäämät henkilöt näkyvät kaikille heti. Vaihtoehto on `useMutation`-hookin `refetchQueries`, joka tekee kyselyn vain tarpeen vaatiessa. Silloin muiden käyttäjien muutokset eivät kuitenkaan siirry.
> Sources: 8/osa8b.md:556-619

### D-9a4ae3

> Answer: Pollaus aiheuttaa turhaa verkkoliikennettä. Lisäksi sivu voi välkkyä, koska komponentti renderöidään jokaisen kyselyn jälkeen ja `result.loading` on hetken tosi, jolloin "loading..." vilahtaa. Pollauksen etuja ovat yksinkertaisuus ja se, että muiden lisäämät henkilöt näkyvät heti kaikille. Vaihtoehto on `useMutation`-hookin `refetchQueries: [{ query: ALL_PERSONS }]`. Silloin liikennettä syntyy vain tarvittaessa, mutta muiden käyttäjien muutokset eivät siirry kaikille.
> Sources: 8/osa8b.md:558-619

### D-ee9c7e

> Answer: Pollaus (`pollInterval`, esim. 2000 ms) on yksinkertainen, ja muiden käyttäjien lisäykset näkyvät heti kaikille. Haittoja ovat turha verkkoliikenne ja sivun välkkyminen: komponentti renderöidään jokaisen kyselyn yhteydessä, ja "loading..."-teksti vilahtaa ruudulla. Vaihtoehto on mutaation `refetchQueries: [{ query: ALL_PERSONS }]`, joka hakee datan vain tarvittaessa. Silloin muiden käyttäjien muutokset eivät kuitenkaan välity.
> Sources: 8/osa8b.md:556-619

## cf-19

**Question:** Saanko createSlice-reducerissa kutsua state.push(...), vaikka Reduxin tilaa ei saa muuttaa?

**Reference:** Saat, createSlicella määritellyssä reducerissa: Immer tekee muutoksesta uuden muuttumattoman tilan. Vaihtoehtoisesti voi palauttaa uuden tilan.

### D-036df9

> Answer: Saat. Redux Toolkit käyttää `createSlice`-reducereissa Immer-kirjastoa, joka sallii `state`-argumentin mutatoinnin. Immer muodostaa mutatoidusta tilasta uuden, immutablen tilan. Tilan voi myös palauttaa uutena mutatoimatta. Tavallisessa Redux-reducerissa `push` ei ole sallittu, vaan käytetään esim. `concat`ia.
> Sources: 6/osa6d.md:380, 1920-1932

### D-405f30

> Answer: Saat. `createSlice`-reducerit käyttävät Immer-kirjastoa, joka sallii `state`-argumentin mutatoinnin. Immer muodostaa mutatoidusta tilasta uuden, immutablen tilan, joten immutabiliteetti säilyy. Tilaa voi muuttaa myös mutatoimatta palauttamalla uuden tilan.
> Sources: 6/osa6d.md:1916-1932

### D-4b0d99

> Answer: Saat. Redux Toolkit käyttää `createSlice`-funktiolla määritellyissä reducereissa Immer-kirjastoa, joka sallii `state`-argumentin mutatoinnin. Immer muodostaa mutatoidusta tilasta uuden, immutablen tilan, joten tilan immutabiliteetti säilyy. Reducer voi myös palauttaa uuden tilan mutatoimatta, mutta mutatointi on usein kätevää monimutkaisen tilan päivittämisessä.
> Sources: 6/osa6d.md:1916-1932

### D-60b4e0

> Answer: Saat. `createSlice`-funktiolla määritellyissä reducereissa Redux Toolkit käyttää Immer-kirjastoa, joka sallii `state`-argumentin mutatoinnin. Immer muodostaa mutatoidusta tilasta uuden, immutablen tilan, joten immutabiliteetti säilyy. Vaihtoehtoisesti reducer voi palauttaa uuden tilan mutatoimatta.
> Sources: 6/osa6d.md:1916-1932

### D-9b81f6

> Answer: Saat. `createSlice`-funktiolla määritellyt reducerit käyttävät Immer-kirjastoa, joka sallii `state`-argumentin mutatoinnin reducerin sisällä. Immer muodostaa mutatoidusta tilasta uuden, immutablen tilan, joten muutosten immutabiliteetti säilyy. Tilan voi myös muuttaa mutatoimatta palauttamalla uuden tilan.
> Sources: 6/osa6d.md:1916-1932

### D-a4cd00

> Answer: Saat. `createSlice`-funktiolla määritellyissä reducereissa Redux Toolkit käyttää Immer-kirjastoa, joka sallii `state`-argumentin mutatoinnin. Immer muodostaa mutatoidusta tilasta uuden, immutablen tilan, joten immutabiliteetti säilyy. Tilan voi myös palauttaa uutena ilman mutatointia.
> Sources: 6/osa6d.md:1916-1932

### D-de001e

> Answer: Saat. `createSlice`-funktiolla määritellyt reducerit käyttävät Immer-kirjastoa, joka sallii `state`-argumentin mutatoinnin. Immer muodostaa mutatoidusta tilasta uuden, immutablen tilan, joten tilamuutosten immutabiliteetti säilyy. Vaihtoehtoisesti reducer voi palauttaa uuden tilan mutatoimatta.
> Sources: 6/osa6d.md:1916-1932

## cf-20

**Question:** Miksi komponentin määrittely toisen komponentin sisällä on huono idea, ja voinko käyttää taulukon indeksiä key-attribuuttina?

**Reference:** Sisällä määritelty komponentti on Reactille joka renderöinnissä uusi, joten optimointi ei onnistu ja syntyy ongelmia. Indeksi avaimena poistaa varoituksen, mutta sitä ei suositella, koska se voi aiheuttaa ongelmia.

### D-014bf8

> Answer: Toisen komponentin sisällä määritelty komponentti on Reactille jokaisella renderöinnillä uusi komponentti, mikä tekee optimoinnin mahdottomaksi ja johtaa usein ongelmiin. Määrittele se ulomman komponentin ulkopuolella. Taulukon indeksin käyttö key-attribuuttina (`notes.map((note, i) => <li key={i}>…`) poistaa varoituksen, mutta se on antipattern: sitä ei suositella ja se voi aiheuttaa ongelmia.
> Sources: 1/osa1d.md:1039-1080; 2/osa2a.md:319-341

### D-5dadb5

> Answer: Komponenttia ei pidä koskaan määritellä toisen komponentin sisällä. Tapa on hyödytön ja johtaa usein ongelmiin. Reactin näkökulmasta sisällä määritelty komponentti on jokaisella renderöinnillä uusi komponentti, minkä vuoksi sen optimointi on Reactille mahdotonta. Taulukon indeksin käyttö `key`-attribuuttina poistaa konsolin varoituksen, mutta se ei ole suositeltavaa ja voi aiheuttaa ongelmia. Avaimeksi käytetään uniikkia arvoa, esimerkiksi `note.id`.
> Sources: 1/osa1d.md:1039-1080; 2/osa2a.md:205-234; 2/osa2a.md:319-341

### D-5eac5a

> Answer: Komponenttia ei pidä koskaan määritellä toisen komponentin sisällä. Tapa on hyödytön ja johtaa usein ongelmiin: React pitää sisäkomponenttia jokaisella renderöinnillä uutena komponenttina, mikä tekee sen optimoinnista mahdotonta. Taulukon indeksi `key`-attribuuttina saa varoituksen katoamaan, mutta sitä ei suositella, koska se voi aiheuttaa ongelmia (antipattern). Käytä uniikkia tunnistetta, esim. `note.id`.
> Sources: 1/osa1d.md:1039-1075; 2/osa2a.md:205-234; 2/osa2a.md:319-341

### D-608da0

> Answer: Toisen komponentin sisällä määritelty komponentti on Reactin näkökulmasta jokaisella renderöinnillä uusi komponentti. Siksi Reactin on mahdoton optimoida sitä, ja tapa johtaa usein ongelmiin. Taulukon indeksin käyttäminen key-attribuuttina (`notes.map((note, i) => <li key={i}>…)`) poistaa varoituksen, mutta sitä ei suositella, koska se voi aiheuttaa ongelmia. Käytä yksilöivää avainta, kuten `note.id`.
> Sources: 1/osa1d.md:1039-1075; 2/osa2a.md:205-234, 319-341

### D-6baa42

> Answer: Komponenttia ei pidä koskaan määritellä toisen komponentin sisällä. Tapa on hyödytön ja johtaa usein ongelmiin. Reactin näkökulmasta sisällä määritelty komponentti on jokaisella renderöinnillä uusi komponentti, mikä tekee optimoinnin mahdottomaksi. Määrittele komponentti ulomman komponentin ulkopuolella. Taulukon indeksin käyttö key-attribuuttina poistaa konsolin varoituksen, mutta se on antipattern, ei suositeltavaa ja voi aiheuttaa ongelmia. Käytä yksilöllistä avainta, esimerkiksi `key={note.id}`.
> Sources: 1/osa1d.md:1039-1080; 2/osa2a.md:205-234; 2/osa2a.md:319-341

### D-96a20f

> Answer: Toisen komponentin sisällä määritelty komponentti on Reactin näkökulmasta jokaisessa renderöinnissä aina uusi komponentti. Tämä tekee optimoinnista mahdotonta ja johtaa usein ongelmiin, joten tapa on hyödytön. Indeksin käyttö key-attribuuttina (`notes.map((note, i) => <li key={i}>`) poistaa varoituksen, mutta se ei ole suositeltavaa ja voi aiheuttaa ongelmia. Käytä uniikkia avainta, esimerkiksi `key={note.id}`.
> Sources: 1/osa1d.md:1039-1080; 2/osa2a.md:205-234; 2/osa2a.md:319-341

### D-d3b37a

> Answer: Toisen komponentin sisällä määritelty komponentti on Reactin näkökulmasta jokaisella renderöinnillä uusi komponentti. Tapa on hyödytön, johtaa usein ongelmiin ja tekee optimoinnista Reactille mahdotonta. Taulukon indeksin käyttö key-attribuuttina poistaa kyllä varoituksen, mutta se ei ole suositeltavaa ja voi aiheuttaa ongelmia (antipattern). Avaimena kannattaa käyttää uniikkia arvoa, kuten `note.id`.
> Sources: 1/osa1d.md:1075; 2/osa2a.md:205-234; 2/osa2a.md:319-341

## cf-21

**Question:** Miten toteutan kirjautumisen Google-tunnuksella?

**Reference (not in the documents):** Ei kerrota. Materiaalissa on vain oma käyttäjätunnus- ja tokenkirjautuminen.

### D-03d8d5

> Answer: NOT DOCUMENTED. Materiaali käsittelee vain käyttäjätunnukseen ja salasanaan perustuvaa token-kirjautumista. Googlen tunnuksilla kirjautumista ei mainita.
> Sources: 4/osa4d.md:18-22; 8/osa8c.md:486-596; 8/osa8d.md:372-388

### D-3a4d5a

> Answer: NOT DOCUMENTED. Dokumentit käsittelevät vain käyttäjätunnus- ja salasanakirjautumista token-pohjaisesti (esim. GraphQL-tehtävä 8.18); Google-kirjautumista ei mainita.
> Sources: 8/osa8d.md:370-388; 7/osa7e.md:431-433

### D-4beeab

> Answer: NOT DOCUMENTED. Dokumenteissa käsitellään vain käyttäjätunnus- ja tokenpohjaista kirjautumista. Google mainitaan vain PWA-termin yhteydessä.
> Sources: 8/osa8d.md:364-388; 7/osa7e.md:431-433; 4/osa4d.md:303-314

### D-618a55

> Answer: NOT DOCUMENTED. Dokumentit käsittelevät vain käyttäjätunnus/salasana- ja token-kirjautumista sekä GraphQL-sovelluksen kirjautumistehtävää, eivät Google-kirjautumista.
> Sources: 8/osa8d.md:364-388; 7/osa7e.md:431-433

### D-67a6f9

> Answer: NOT DOCUMENTED. Materiaali käsittelee vain omaa käyttäjätunnus- ja salasanakirjautumista JWT-tokenilla; Google mainitaan vain PWA:n ja Google Analyticsin yhteydessä.
> Sources: 4/osa4d.md:235-243; 8/osa8d.md:372-388; 7/osa7e.md:433; 7/osa7e.md:500

### D-bb530d

> Answer: NOT DOCUMENTED. Dokumentit käsittelevät vain käyttäjätunnus/salasana-kirjautumista JWT-tokeneilla eivätkä mainitse Google- tai OAuth-kirjautumista.
> Sources: none (koko korpus haettu hakusanoilla Google, OAuth, passport, OpenID)

### D-ce1685

> Answer: NOT DOCUMENTED. Materiaali käsittelee vain omaa käyttäjätunnus-, salasana- ja token-kirjautumista; Google-tunnuksella kirjautumista ei mainita.
> Sources: 4/osa4d.md:296-316; 8/osa8d.md:364-388; 7/osa7e.md:431-433

## cf-22

**Question:** Miten rajoitan, kuinka monta pyyntöä sama käyttäjä saa tehdä Express-palvelimelle minuutissa?

**Reference (not in the documents):** Ei kerrota: materiaalissa ei ole pyyntöjen määrän rajoittamista.

### D-05ae1e

> Answer: NOT DOCUMENTED. Express-osuudet käsittelevät middlewareja (esim. requestLogger, unknownEndpoint, errorHandler), mutta eivät pyyntömäärien rajoittamista.
> Sources: 3/osa3c.md:794-823; 3/osa3a.md:303-318

### D-254cbc

> Answer: NOT DOCUMENTED. Expressin middlewaret käsitellään, mutta pyyntömäärän rajoittamista ei mainita.
> Sources: 3/osa3a.md:802-836; 7/osa7d.md:286-303

### D-521d75

> Answer: NOT DOCUMENTED. Expressin pyyntömäärien rajoittamisesta (rate limiting) ei löytynyt ohjeita.
> Sources: 3/osa3a.md:305-318; 8/osa8e.md:238

### D-5aca13

> Answer: NOT DOCUMENTED. Materiaali käsittelee Expressin middlewareja ja niiden käyttöönottojärjestystä, mutta ei pyyntömäärien rajoittamista.
> Sources: 3/osa3a.md:802-836; 3/osa3c.md:794-798

### D-b29f67

> Answer: NOT DOCUMENTED. Pyyntörajoituksesta ei kerrota. Tietoturvasta materiaali suosittelee vain Expressin "Production Best Practices: Security" -osan lukemista ja Helmet-kirjaston käyttöönottoa.
> Sources: 7/osa7e.md:403

### D-e08da9

> Answer: NOT DOCUMENTED. Express-palvelimen pyyntömäärän rajoittamisesta (rate limiting) ei löytynyt ohjeita.
> Sources: 3/osa3a.md:305-318; 8/osa8e.md:238

### D-f78bef

> Answer: NOT DOCUMENTED. Haku ei löytänyt mitään pyyntömäärien rajoittamisesta. Express-materiaalissa käsitellään vain middlewarejen yleistä käyttöä.
> Sources: 3/osa3a.md:802-836; 3/osa3b.md:221-243

## cf-23

**Question:** Miten käyttäjän lähettämä kuvatiedosto tallennetaan Express-backendissä?

**Reference (not in the documents):** Ei kerrota: tiedostojen vastaanottoa ei käsitellä.

### D-238579

> Answer: NOT DOCUMENTED. Materiaali käsittelee vain JSON-datan vastaanottoa `express.json()`-parserilla ja staattisten tiedostojen tarjoamista `express.static`-middlewarella, ei tiedostojen lähettämistä palvelimelle.
> Sources: 3/osa3a.md:535-539; 3/osa3b.md:237-245

### D-2ff162

> Answer: NOT DOCUMENTED. Tiedostojen tai kuvien vastaanottamista Expressissä ei käsitellä.
> Sources: none (koko korpus haettu hakusanoilla multer, upload, kuvatiedosto)

### D-47d3a9

> Answer: NOT DOCUMENTED. Materiaali käsittelee JSON-datan vastaanottoa (`express.json()`) ja staattisten tiedostojen tarjoamista (`express.static`), mutta ei tiedostojen lähettämistä palvelimelle tai niiden tallentamista.
> Sources: 3/osa3a.md:535-559; 3/osa3b.md:233-245

### D-556e72

> Answer: NOT DOCUMENTED. Dokumenteissa Express tarjoaa staattisia tiedostoja `express.static('dist')`-komennolla, mutta käyttäjän lähettämien tiedostojen vastaanottoa tai tallennusta ei kuvata.
> Sources: 3/osa3b.md:239-245

### D-a5d35d

> Answer: NOT DOCUMENTED. Materiaali käsittelee vain JSON-datan lähettämistä palvelimelle (Axios, Postman); tiedostojen tai kuvien tallennusta ei mainita.
> Sources: 3/osa3a.md:567-569; 2/osa2d.md:52

### D-cefc9d

> Answer: NOT DOCUMENTED. Haku ei löytänyt ohjeita tiedostojen lataukseen tai tallentamiseen backendissä. Dokumenteissa näytetään vain staattisten tiedostojen tarjoaminen `express.static`-middlewarella.
> Sources: 3/osa3b.md:235-243; 3/osa3a.md:346-348

### D-d10cfb

> Answer: NOT DOCUMENTED. Tiedostojen tai kuvien lataamista Express-backendiin ei käsitellä; materiaalissa tallennetaan vain JSON-dataa MongoDB:hen.
> Sources: 3/osa3c.md:214-236; 3/osa3d.md:48

## cf-24

**Question:** Miten teen sovelluksesta monikielisen, niin että käyttäjä voi vaihtaa kieltä?

**Reference (not in the documents):** Ei kerrota.

### D-009e77

> Answer: NOT DOCUMENTED. Sovelluksen kielen vaihtamista tai monikielisyyttä ei käsitellä. Materiaalissa "käännös" tarkoittaa JSX:n kääntämistä JavaScriptiksi.
> Sources: 1/osa1a.md:210-232; 5/osa5e.md:658-666

### D-187703

> Answer: NOT DOCUMENTED. Monikielisyyttä tai kielen vaihtoa ei käsitellä.
> Sources: none (koko korpus haettu hakusanoilla i18n, monikiel, react-intl, i18next, translation)

### D-211e82

> Answer: NOT DOCUMENTED. Dokumenteista ei löytynyt ohjeita monikielisyyteen tai kielen vaihtoon.
> Sources: none

### D-bd6a44

> Answer: NOT DOCUMENTED. Haku ei löytänyt mitään monikielisyydestä tai kielen vaihtamisesta.
> Sources: 1/osa1d.md:1129-1163; 0/osa0a.md:107-125

### D-d5ea02

> Answer: NOT DOCUMENTED. Hauissa ei löytynyt mitään monikielisyydestä tai kielen vaihtamisesta.
> Sources: none

### D-e4c71c

> Answer: NOT DOCUMENTED. Monikielisyydestä tai kielen vaihtamisesta ei löytynyt ohjeita.
> Sources: none

### D-f0fce6

> Answer: NOT DOCUMENTED. Monikielisyydestä tai kielen vaihtamisesta ei löytynyt mitään; hakusana "käännös" osuu vain JSX:n kääntämiseen JavaScriptiksi.
> Sources: 1/osa1a.md:208-230

## cf-25

**Question:** Miten otan MongoDB-kannasta varmuuskopion ja palautan sen?

**Reference (not in the documents):** Ei kerrota.

### D-253240

> Answer: NOT DOCUMENTED. Dokumentit kertovat MongoDB Atlaksen käyttöönotosta ja yhdistämisestä Mongoosella, mutta varmuuskopioinnista ja palautuksesta ei ole ohjeita.
> Sources: 3/osa3c.md:106-191

### D-3734c2

> Answer: NOT DOCUMENTED. Materiaali käsittelee MongoDB Atlaksen käyttöönottoa ja testikannan tyhjentämistä (`/api/testing/reset`), mutta ei varmuuskopiointia eikä palautusta.
> Sources: 3/osa3c.md:66-191; 5/osa5d.md:531

### D-6a9ece

> Answer: NOT DOCUMENTED. MongoDB-osuus käsittelee Atlas-kannan luontia, yhteysosoitetta ja hallintanäkymää, mutta ei varmuuskopiointia tai palautusta.
> Sources: 3/osa3c.md:66-191

### D-75f3b4

> Answer: NOT DOCUMENTED. MongoDB:n varmuuskopiointia tai palautusta ei käsitellä.
> Sources: none (koko korpus haettu hakusanoilla mongodump, mongorestore, backup, varmuuskop)

### D-8a97ed

> Answer: NOT DOCUMENTED. Haku ei löytänyt ohjeita varmuuskopiointiin tai palautukseen. MongoDB-materiaalissa käsitellään Atlas-kannan luomista, yhteysosoitetta ja erillistä testikantaa.
> Sources: 3/osa3c.md:66-191; 4/osa4b.md:68-83

### D-a5f53d

> Answer: NOT DOCUMENTED. Materiaali käsittelee MongoDB Atlasin yhteysosoitetta ja erillistä testikantaa, mutta ei varmuuskopiointia eikä palautusta.
> Sources: 3/osa3c.md:66-108; 4/osa4b.md:68-83

### D-e977ab

> Answer: NOT DOCUMENTED. MongoDB-osuudet käsittelevät Atlasin käyttöä, tietokannan tarkastelua Browse collections -näkymässä ja erillistä testikantaa, mutta eivät varmuuskopiointia tai palautusta.
> Sources: 3/osa3c.md:114-175; 3/osa3c.md:618-620; 4/osa4b.md:66-94

