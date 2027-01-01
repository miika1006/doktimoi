## cf-01
Answer: 100 tehtävää riittää arvosanaan 3 ja 5 opintopisteeseen. Arvosana 3 vaatii vähintään 94 tehtävää ja arvosana 4 vähintään 105. Laskuun kuuluvat kaikki osien 0–5 tehdyt tehtävät, myös tähdellä merkityt. Koe ei nosta arvosanaa, koska se ei vaikuta arvosanaan lainkaan. Virallinen suoritusmerkintä vaatii silti kokeen läpäisemistä, ja siihen riittää 75 % kokeen pisteistä. Kokeeseen voi osallistua vasta, kun tehtäviä on tarpeeksi 5 opintopisteen suoritukseen.
Sources: 0/osa0a.md:48-64

## cf-02
Answer: Vite näyttää selaimelle vain ne ympäristömuuttujat, joiden nimi alkaa etuliitteellä `VITE_`. Ilman etuliitettä muuttuja jää palvelinpuolelle eikä päädy bundleen. Tämä on tarkoituksellinen turvallisuusratkaisu, joka estää salaisuuksia vuotamasta vahingossa. Nimeä muuttuja siis `VITE_BACKEND_URL` ja lue se koodissa `import.meta.env.VITE_BACKEND_URL`. `npm run dev` käyttää tiedostoja `.env` ja `.env.development`, ja `npm run build` käyttää tiedostoja `.env` ja `.env.production`.
Sources: 7/osa7d.md:307-342

## cf-03
Answer: Vie. Fly.io ei käytä gitiä, joten `.env`-tiedosto siirtyy palvelimelle ja sen arvot välittyvät sinne. Turvallisempi tapa on luoda hakemiston juureen `.dockerignore`-tiedosto, jonka sisältönä on rivi `.env`. Tietokannan osoite annetaan silloin komennolla `fly secrets set MONGODB_URI='mongodb+srv://...'`. Jos komento unohtuu, tietokannan osoite on tuotannossa `undefined`. Renderissä muuttuja määritellään dashboardista.
Sources: 3/osa3c.md:545-563; 3/osa3d.md:87-120

## cf-04
Answer: Lyhyt voimassaoloaika ei poista pääsyä heti. Token toimii silti voimassaoloajan loppuun asti, joskin vain rajallisen ajan. Mitä lyhyempi aika, sitä turvallisempaa, mutta käyttäjän täytyy kirjautua useammin. Välitön poisto onnistuu palvelinpuolen sessiolla: jokaisesta myönnetystä tokenista tallennetaan tieto tietokantaan, ja jokaisessa API-pyynnössä tarkistetaan, onko käyttöoikeus yhä voimassa. Sen haittoja ovat backendin lisääntyvä monimutkaisuus ja pieni suorituskykyhaitta, koska tarkistus tietokannasta on hitaampi kuin tokenista itsestään. Siksi sessiot tallennetaan usein nopeaan avain-arvo-tietokantaan, esimerkiksi Redisiin.
Sources: 4/osa4d.md:235-243; 4/osa4d.md:306-312; 5/osa5a.md:638-640

## cf-05
Answer: Lisää komennolle optio `{ exact: false }`, esimerkiksi `screen.getByText('Does not work anymore :(', { exact: false })`. Toinen vaihtoehto on `await screen.findByText('...')`. Huomaa, että toisin kuin muut ByText-komennot, `findByText` palauttaa promisen.
Sources: 5/osa5c.md:206; 5/osa5c.md:243-257

## cf-06
Answer: Laita tiedostoon `playwright.config.js` asetukset `fullyParallel: false` ja `workers: 1`. Oletuksena testit ajetaan rinnakkain, mikä aiheuttaa ongelmia, kun testit käyttävät yhteistä tietokantaa. Kurssin esimerkissä odotusaika lyhennettiin samalla muutamaan sekuntiin asetuksella `timeout: 3000`.
Sources: 5/osa5d.md:199-211

## cf-07
Answer: `fetch` ei heitä virhettä automaattisesti, vaikka statuskoodi olisi esimerkiksi 404. Virheenkäsittely tehdään käsin. `response.ok` on `true` vain statuskoodeilla 200–299, joten tarkista se ja heitä virhe itse: `if (!response.ok) { throw new Error('Failed to fetch notes') }`.
Sources: 6/osa6d.md:2226-2240; 6/osa6b.md:367-369

## cf-08
Answer: TanStack Query päivittää oletuksena vanhentuneet (stale) kyselyt, kun window focus vaihtuu. Ominaisuuden saa pois asettamalla kyselylle `refetchOnWindowFocus: false`, esimerkiksi `useQuery({ queryKey: ['notes'], queryFn: getNotes, refetchOnWindowFocus: false })`.
Sources: 6/osa6c.md:421-435

## cf-09
Answer: `npm audit fix` ei oletuksena päivitä kirjastoa, jonka major-versionumero on kasvanut. Tällaisen riippuvuuden päivitys voi hajottaa sovelluksen. Päivitykset saa tehtyä komennolla `npm audit fix --force`, mutta sekin voi tuoda rikkovia muutoksia. Kurssin esimerkissä se olisi asentanut react-scriptsin uuden version, mikä todennäköisesti olisi hajottanut kehitysympäristön, joten korjaus jätettiin myöhemmäksi.
Sources: 7/osa7e.md:369-395

## cf-10
Answer: Merkkijonoa käytettäessä headerin arvon täytyy olla täsmälleen sama. Todellinen arvo on `application/json; charset=utf-8`, eli siinä on mukana myös merkistökoodaus. Käytä merkkijonon sijaan säännöllistä lauseketta: `.expect('Content-Type', /application\/json/)`. Regexille riittää, että header sisältää kyseisen merkkijonon.
Sources: 4/osa4b.md:138-152

## cf-11
Answer: Aseta kyselylle `fetchPolicy`-arvoksi `no-cache`. Saman voi tehdä myös koko sovellukselle.
Sources: 8/osa8d.md:351

## cf-12
Answer: Oletusresolveri ei riitä, koska tallennetuilla olioilla ei ole kenttää `address`. Tyypin `Person` kentälle `address` tehdään oma resolveri, joka palauttaa `{ street: root.street, city: root.city }` tai destrukturoi ne: `address: ({ street, city }) => ({ street, city })`. Muille kentille (`name`, `phone`, `id`) omia resolvereita ei tarvita, koska niihin käytetään oletusresolveria.
Sources: 8/osa8a.md:520-587; 8/osa8a.md:622-640

## cf-13
Answer: GraphQL-osasta (osa 8, 1 op) tarvitaan vähintään 22 tehtävää. Tehtävät palautetaan palautussovelluksessa osan omaan kurssi-instanssiin, ja kurssi merkitään siellä suoritetuksi. Merkintää ei voi kirjata, ellei ole ilmoittautunut tätä osaa vastaavaan kurssiin.
Sources: 8/osa8e.md:988-998; 0/osa0a.md:73

## cf-14
Answer: `unique: true` luo yksikäsitteisyysindeksin, mutta indeksiä ei muodosteta, jos tietokannassa on jo dokumentteja, jotka rikkovat yksikäsitteisyysehtoa. Poista ensin kaksoiskappaleet (esimerkiksi testin kahteen kertaan lisäämä `root`), niin indeksi muodostuu. Mongoosen validaatiot eivät myöskään huomaa indeksin rikkoutumista. Silloin syntyy `ValidationError`in sijaan `MongoServerError` ('E11000 duplicate key error'), joka on käsiteltävä virheenkäsittelijässä erikseen.
Sources: 4/osa4c.md:356-398

## cf-15
Answer: Komennot `rm` ja `cp` eivät toimi Windowsissa natiivisti, koska PowerShell käyttää eri komentoja. Käytä skriptiä `"build:ui": "@powershell Remove-Item -Recurse -Force dist && cd ../frontend && npm run build && @powershell Copy-Item dist -Recurse ../backend"`. Tarkista myös, että terminaalisi on PowerShell eikä esimerkiksi Command Prompt. Git Bashissa tai muussa Linuxia matkivassa ympäristössä Linux-komennot voivat toimia sellaisenaan. Polut riippuvat frontendin ja backendin hakemistojen sijainnista.
Sources: 3/osa3b.md:353-362

## cf-16
Answer: Kurssi suosittelee Unix-tyyppisiä rivinvaihtoja (`\n`) käyttöjärjestelmästä riippumatta, koska tyylisäännössä rivinvaihtojen tyypiksi on määritelty `unix`. Konfiguroi Visual Studio Code käyttämään Unix-tyyppisiä rivinvaihtoja. Materiaali linkittää tähän ohjeen.
Sources: 3/osa3d.md:280-300

## cf-17
Answer: Local storage voi olla pienimuotoinen turvallisuusriski, jos sovelluksessa on XSS-aukko. Reactissa tämä ei "normaalisti" ole mahdollista, koska React sanitoi renderöimänsä sisällön. Jos tokenin joutuminen vääriin käsiin olisi vakavaa, sitä ei kannata tallettaa local storageen. HttpOnly-evästeitä on tarjottu turvallisemmaksi, koska JavaScript ei pääse niihin käsiksi. Niiden toteuttaminen SPA-sovelluksessa ei kuitenkaan ole helppoa, koska se vaatisi erillisen kirjautumisnäkymän. Ne eivät myöskään ole vedenpitäviä, ja joidenkin mukaan ne ovat yhtä "turvattomia" kuin local storage. Tärkeintä on ohjelmoida tavoilla, jotka minimoivat XSS-riskit.
Sources: 5/osa5a.md:636-648

## cf-18
Answer: Pollauksen haittoja ovat turha verkkoliikenne ja sivun mahdollinen välkkyminen. Komponentti renderöidään jokaisen kyselyn päivityksen yhteydessä uudelleen, ja `result.loading` on hetken tosi, jolloin ruudulla vilahtaa "loading...". Hyvänä puolena se on yksinkertainen, ja muiden käyttäjien lisäykset näkyvät kaikille heti. Vaihtoehto on mutaation `refetchQueries: [{ query: ALL_PERSONS }]`. Silloin liikennettä syntyy vain tarpeeseen, mutta muiden käyttäjien muutokset eivät siirry kaikille.
Sources: 8/osa8b.md:556-619

## cf-19
Answer: Saat. Redux Toolkit käyttää `createSlice`lla määritellyissä reducereissa Immer-kirjastoa, joka sallii `state`-argumentin mutatoinnin reducerin sisällä. Immer muodostaa mutatoidusta tilasta uuden, immutablen tilan, joten tilamuutosten immutabiliteetti säilyy. Tilaa voi myös päivittää mutatoimatta palauttamalla uuden tilan. Mutatointi on usein hyödyllistä etenkin monimutkaisen tilan päivittämisessä.
Sources: 6/osa6d.md:1916-1932

## cf-20
Answer: Toisen komponentin sisällä määritelty komponentti on Reactin näkökulmasta jokaisella renderöinnillä uusi komponentti. Tämä tekee optimoinnin Reactille mahdottomaksi, ja tapa on hyödytön ja johtaa usein ongelmiin. Määrittele komponentti siksi aina toisen komponentin ulkopuolella. Taulukon indeksi (`key={i}`) saa konsolin varoituksen katoamaan, mutta se ei ole suositeltavaa ja voi aiheuttaa ongelmia, koska se on antipattern. Käytä avaimena esimerkiksi `note.id`:tä.
Sources: 1/osa1d.md:1039-1078; 2/osa2a.md:320-341

## cf-21
Answer: NOT DOCUMENTED. Materiaali käsittelee vain käyttäjätunnukseen ja salasanaan perustuvaa token-kirjautumista, ei kirjautumista Google-tunnuksella eikä OAuthia.
Sources: 8/osa8d.md:372-388; 5/osa5a.md:636-648

## cf-22
Answer: NOT DOCUMENTED. Materiaali ei käsittele pyyntömäärien rajoittamista (rate limiting) Express-palvelimessa.
Sources: 3/osa3a.md:303-322

## cf-23
Answer: NOT DOCUMENTED. Materiaali ei käsittele tiedostojen lähettämistä tai tallentamista Expressissä; tallentamisesta puhutaan vain olioiden tallentamisena MongoDB:hen.
Sources: 3/osa3c.md:236; 3/osa3d.md:48

## cf-24
Answer: NOT DOCUMENTED. Materiaali ei käsittele sovelluksen monikielisyyttä eikä käyttöliittymän kielen vaihtamista.
Sources: none

## cf-25
Answer: NOT DOCUMENTED. Materiaali käsittelee MongoDB:n käyttöönottoa ja yhteysosoitetta, mutta ei varmuuskopiointia eikä palautusta.
Sources: 3/osa3c.md:98-112