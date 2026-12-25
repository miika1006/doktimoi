## cf-01
Answer: 100 tehtävää ylittää 94 tehtävän rajan mutta ei 105:n rajaa, joten saat arvosanan 3 ja 5 opintopistettä. Rajat ovat 72 → 1, 83 → 2, 94 → 3, 105 → 4 ja 116 → 5, ja kaikista riveistä saa 5 op. Laskuun otetaan mukaan kaikki osien 0–5 tehtävät, myös tähdellä merkityt. Koe ei vaikuta arvosanaan, joten hyvä koetulos ei nosta sitä. Virallinen suoritusmerkintä kuitenkin vaatii kokeen läpäisyä, ja siihen riittää 75 % kokeen pisteistä. Kokeeseen pääsee vasta, kun 5 op:n suoritukseen tarvittavat tehtävät on tehty.
Sources: 0/osa0a.md:48-65

## cf-02
Answer: Vite näyttää selaimelle vain ne ympäristömuuttujat, joiden nimi alkaa etuliitteellä `VITE_`. Ilman etuliitettä muuttuja jää vain palvelinpuolelle eikä päädy bundleen. Tämä on tarkoituksellinen turvallisuusratkaisu, joka estää salaisuuksia vuotamasta. Nimeä muuttuja muotoon `VITE_BACKEND_URL` ja lue se koodissa `import.meta.env.VITE_BACKEND_URL`. `npm run dev` lukee tiedostot `.env` ja `.env.development`, ja `npm run build` lukee tiedostot `.env` ja `.env.production`.
Sources: 7/osa7d.md:307-342; 2/osa2e.md:633-640

## cf-03
Answer: Kyllä vie. Fly.io ei käytä gitiä, joten myös .env-tiedosto menee palvelimelle ja sen arvot välittyvät sinne. Tietoturvallisempi tapa on luoda projektin juureen tiedosto `.dockerignore`, jonka sisältönä on rivi `.env`. Tietokannan osoite annetaan silloin komennolla `fly secrets set MONGODB_URI='mongodb+srv://...'`. Jos tämä komento unohtuu, osoite on palvelimella `undefined`.
Sources: 3/osa3c.md:545-559; 3/osa3d.md:93-113

## cf-04
Answer: Lyhyt voimassaoloaika (esim. `jwt.sign(..., { expiresIn: 60*60 })`) ei riitä, koska token toimii silti voimassaoloajan loppuun asti. Mitä lyhyempi voimassaolo, sitä turvallisempaa, mutta käyttäjän pitää kirjautua useammin. Pääsyn saa poistettua heti vain palvelinpuolen sessiolla: tieto jokaisesta myönnetystä tokenista talletetaan tietokantaan ja tarkistetaan jokaisen API-pyynnön yhteydessä. Tämän tavan haittoja ovat backendin monimutkaistuminen ja pieni vaikutus suorituskykyyn, koska tarkistus tietokannasta on hitaampaa kuin tokenista itsestään. Siksi sessiot talletetaan usein nopeaan avain-arvo-kantaan, kuten Redisiin.
Sources: 4/osa4d.md:235-312; 5/osa5a.md:638-640

## cf-05
Answer: Lisää komennolle optio: `screen.getByText('...', { exact: false })`. Toinen tapa on `await screen.findByText('...')`. Huomaa, että `findByText` palauttaa promisen, toisin kuin muut ByText-komennot. Jos elementin puuttuminen ei saa aiheuttaa poikkeusta, käytä `queryByText`.
Sources: 5/osa5c.md:226-259

## cf-06
Answer: Laita tiedostoon `playwright.config.js` asetukset `fullyParallel: false` ja `workers: 1`. Oletuksena Playwright ajaa testit rinnakkain, mikä aiheuttaa ongelmia, kun testit käyttävät yhteistä tietokantaa. Samassa esimerkissä odotusaika lyhennetään asetuksella `timeout: 3000`, mutta sitä ei tarvita testien sarjallistamiseen.
Sources: 5/osa5d.md:199-211

## cf-07
Answer: `fetch` ei heitä virhettä automaattisesti, vaikka statuskoodi olisi esimerkiksi 404 tai 500. `response.ok` on true vain statuskoodeilla 200–299. Tarkista se itse ja heitä virhe: `if (!response.ok) { throw new Error('Failed to fetch notes') }`. Lisäksi data pitää muuntaa käsin komennolla `await response.json()`.
Sources: 6/osa6b.md:340-371; 6/osa6d.md:2228-2246

## cf-08
Answer: TanStack Query päivittää oletuksena ne kyselyt, joiden tila on stale, kun window focus vaihtuu. Toiminnon saa pois antamalla kyselylle asetuksen `refetchOnWindowFocus: false`, esimerkiksi `useQuery({ queryKey: ['notes'], queryFn: getNotes, refetchOnWindowFocus: false })`.
Sources: 6/osa6c.md:417-435

## cf-09
Answer: `npm audit fix` ei oletuksena päivitä kirjastoa, jonka major-versionumero on kasvanut. Siksi esimerkissä haavoittuvuuksia jäi vielä 104. Tällaisen riippuvuuden päivittäminen voi hajottaa sovelluksen. `npm audit fix --force` tekisi päivityksen, mutta esimerkissä se olisi asentanut uuden react-scripts-version, joka todennäköisesti hajottaisi kehitysympäristön. Siksi korjaukset jätettiin myöhemmäksi.
Sources: 7/osa7e.md:335-395

## cf-10
Answer: Kun arvo annetaan merkkijonona, headerin pitää olla täsmälleen sama. Todellinen arvo on kuitenkin `application/json; charset=utf-8`, eli siinä on mukana merkistökoodaus. Käytä siksi regexiä, joka hyväksyy headerin, joka sisältää merkkijonon: `.expect('Content-Type', /application\/json/)`.
Sources: 4/osa4b.md:136-152

## cf-11
Answer: Anna kyselylle `fetchPolicy`-arvoksi `no-cache`. Samalla tavalla välimuistin voi kytkeä pois myös koko sovelluksesta. Materiaali muistuttaa, että vanhentunut data välimuistissa voi aiheuttaa vaikeasti havaittavia bugeja.
Sources: 8/osa8d.md:351-355

## cf-12
Answer: Oletusresolveri ei riitä, koska olioilla ei ole kenttää `address`. Lisää tyypille `Person` resolveri `address: (root) => ({ street: root.street, city: root.city })`. Muille kentille (name, phone, id) ei tarvitse kirjoittaa omia resolvereita, vaan oletusresolveri hoitaa ne. Omia resolvereita voi määritellä vain yksittäisille kentille.
Sources: 8/osa8a.md:485-509; 8/osa8a.md:545-571

## cf-13
Answer: Suoritukseen tarvitaan vähintään 22 tehtävää. Tehtävät palautetaan palautussovelluksessa omaan kurssi-instanssiinsa (fs-graphql), ja kurssi pitää merkitä suoritetuksi siellä. Merkintää ei voida kirjata, ellei ole ilmoittautunut tätä osaa vastaavaan kurssiin.
Sources: 8/osa8e.md:988-996

## cf-14
Answer: `unique: true` ei ole Mongoose-validointi, vaan se luo kokoelmaan yksikäsitteisyyden takaavan indeksin. Jos kannassa on jo dokumentteja, jotka rikkovat ehdon, indeksiä ei muodosteta. Poista siksi duplikaatit, jotta kanta on eheässä tilassa ja indeksi syntyy. Indeksin rikkoutuminen ei myöskään näy ValidationErrorina, vaan virheenä `MongoServerError` (E11000 duplicate key error). Se pitää käsitellä virheenkäsittelijässä erikseen.
Sources: 4/osa4c.md:353-392

## cf-15
Answer: Skriptin shell-komennot `rm -rf` ja `cp -r` eivät toimi natiivisti Windowsissa. Käytä PowerShell-muotoa: `"build:ui": "@powershell Remove-Item -Recurse -Force dist && cd ../frontend && npm run build && @powershell Copy-Item dist -Recurse ../backend"`. Polut riippuvat frontend- ja backend-hakemistojen sijainnista.
Sources: 3/osa3b.md:341-359

## cf-16
Answer: Tyylisääntö edellyttää Unix-rivinvaihtoja (`linebreak-style: ['error', 'unix']`). Kurssi suosittelee Unix-rivinvaihtoja (\n) käyttöjärjestelmästä riippumatta, koska ne toimivat useimmissa moderneissa käyttöjärjestelmissä ja helpottavat yhteistyötä. Neuvo on konfiguroida Visual Studio Code käyttämään Unix-tyyppisiä rivinvaihtoja.
Sources: 3/osa3d.md:289-300

## cf-17
Answer: Local storage voi olla pienimuotoinen turvallisuusriski, jos sovelluksessa on XSS-aukko. Reactilla XSS ei normaalisti ole mahdollinen, koska React sanitoi renderöimänsä sisällön. Varman päälle pelatessa tokenia ei kannata tallettaa local storageen ainakaan silloin, kun tokenin joutuminen vääriin käsiin olisi vakavaa. httpOnly-evästeet ovat turvallisempi vaihtoehto siinä mielessä, ettei JavaScript pääse niihin käsiksi. Pelkästään yhden sivun SPA-sovelluksessa niiden toteutus ei kuitenkaan ole helppoa, vaan vaatisi erillisen kirjautumisnäkymän. Ne eivät myöskään ole vedenpitäviä, ja joidenkin mukaan ne ovat yhtä "turvattomia" kuin local storage. Tärkeintä on ohjelmoida tavoilla, jotka minimoivat XSS-riskit.
Sources: 5/osa5a.md:636-648

## cf-18
Answer: Lista ei päivity, koska Apollo Client ei päivitä välimuistia automaattisesti. Sivun lataaminen nollaa välimuistin. Pollaus (esim. `useQuery(ALL_PERSONS, { pollInterval: 2000 })`) on yksinkertainen, ja muiden käyttäjien lisäykset näkyvät kaikille. Haittoja on kaksi: se aiheuttaa turhaa verkkoliikennettä, ja sivu voi välkkyä, koska komponentti renderöidään jokaisen kyselyn yhteydessä ja "loading..." vilahtaa ruudulla. Vaihtoehtoja ovat `refetchQueries` ja välimuistin päivitys `update`-callbackilla.
Sources: 8/osa8b.md:554-587; 8/osa8d.md:345-349

## cf-19
Answer: Saat. `createSlice`-reducereissa Redux Toolkit käyttää Immer-kirjastoa, joka sallii state-argumentin mutatoinnin. Immer muodostaa muutoksista uuden, immutablen tilan, joten immutabiliteetti säilyy. Tilan voi myös palauttaa uutena mutatoimatta. Tavallisessa reducerissa ilman Redux Toolkitia `state.push` ei ole sallittu, vaan pitää käyttää esimerkiksi `concat`-metodia.
Sources: 6/osa6d.md:1914-1932; 6/osa6d.md:380

## cf-20
Answer: Toisen komponentin sisällä määritelty komponentti on Reactin näkökulmasta jokaisella renderöinnillä uusi komponentti. Tapa on hyödytön, johtaa usein ongelmiin ja tekee optimoinnin Reactille mahdottomaksi. Taulukon indeksin käyttö key-attribuuttina (`notes.map((note, i) => <li key={i}>`) poistaa konsolin varoituksen, mutta se ei ole suositeltavaa ja voi aiheuttaa ongelmia, koska kyse on antipatternista.
Sources: 1/osa1d.md:1039-1075; 2/osa2a.md:319-341

## cf-21
Answer: NOT DOCUMENTED. Materiaali käsittelee vain omaa käyttäjätunnus- ja salasanakirjautumista JWT-tokenilla, ei kirjautumista Google-tunnuksilla tai OAuthilla.
Sources: 4/osa4d.md:235-312; 5/osa5a.md:636-648 (koko kokoelma haettu termeillä Google, OAuth, passport)

## cf-22
Answer: NOT DOCUMENTED. Materiaali ei käsittele pyyntöjen rajoittamista (rate limiting). Se suosittelee vain lukemaan Expressin tietoturvaohjeen "Production Best Practices: Security" ja ottamaan käyttöön Helmet-kirjaston.
Sources: 7/osa7e.md:403 (koko kokoelma haettu termeillä rate limit, express-rate, brute)

## cf-23
Answer: NOT DOCUMENTED. Materiaali ei käsittele tiedostojen tai kuvien vastaanottamista ja tallentamista Express-backendissä.
Sources: none (koko kokoelma haettu termeillä multer, upload, tiedoston lataus)

## cf-24
Answer: NOT DOCUMENTED. Materiaali ei käsittele monikielisyyttä tai kielen vaihtamista.
Sources: none (koko kokoelma haettu termeillä i18n, monikiel, lokalisoin, translation)

## cf-25
Answer: NOT DOCUMENTED. Materiaali ei kerro MongoDB-kannan varmuuskopioinnista tai palauttamisesta.
Sources: none (koko kokoelma haettu termeillä mongodump, restore, varmuuskop, backup)