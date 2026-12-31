## cf-01
Answer: 100 tehtävää riittää arvosanaan 3 ja 5 opintopisteeseen. Arvosanaan 3 tarvitaan vähintään 94 tehtävää ja arvosanaan 4 vähintään 105. Laskuun otetaan mukaan kaikki osien 0–5 tehdyt tehtävät, myös tähdellä merkityt. Hyvä koetulos ei nosta arvosanaa, koska koe ei vaikuta arvosanaan. Virallinen suoritusmerkintä kuitenkin vaatii, että koe on läpäisty. Läpipääsyyn riittää 75 % kokeen pisteistä. Kokeeseen voi osallistua vasta, kun tehtäviä on tehty riittävästi 5 opintopisteen suoritukseen.
Sources: 0/osa0a.md:48-65

## cf-02
Answer: Vite vie selaimelle vain ne ympäristömuuttujat, joiden nimi alkaa etuliitteellä `VITE_`. Ilman etuliitettä muuttuja jää palvelinpuolelle, eikä sitä sisällytetä bundleen. Tämä on tarkoituksellinen turvallisuustoimenpide, joka estää salaisuuksia vuotamasta vahingossa. Nimeä muuttuja muotoon `VITE_BACKEND_URL` ja lue se koodissa `import.meta.env.VITE_BACKEND_URL`. Vite valitsee tiedostot moden mukaan: `npm run dev` käyttää tiedostoja .env ja .env.development, ja `npm run build` käyttää tiedostoja .env ja .env.production.
Sources: 7/osa7d.md:307-342; 2/osa2e.md:627-640

## cf-03
Answer: Kyllä vie. Fly.io ei käytä gitiä, joten .env menee palvelimelle ja sen arvot välittyvät sinne. Tietoturvallisempaa on luoda projektin juureen tiedosto `.dockerignore`, jonka sisältö on `.env`. Tietokannan osoite annetaan silloin komennolla `fly secrets set MONGODB_URI='mongodb+srv://...'`.
Sources: 3/osa3c.md:545-563; 3/osa3d.md:87-93

## cf-04
Answer: Lyhyt voimassaoloaika (esim. `expiresIn: 60*60` eli tunti) ei poista pääsyä heti. Token toimii voimassaoloaikansa loppuun, joten pääsy rajautuu vain siihen aikaan. Mitä lyhyempi aika, sitä turvallisempaa, mutta käyttäjän pitää kirjautua useammin.

Toinen tapa on palvelinpuolen sessio: API tallentaa tietokantaan tiedon jokaisesta myönnetystä tokenista ja tarkistaa jokaisen pyynnön yhteydessä, onko käyttöoikeus voimassa. Silloin oikeus voidaan poistaa välittömästi. Haittoina ovat backendiin tuleva lisämonimutkaisuus ja pieni vaikutus suorituskykyyn, koska tarkistus tietokannasta on hitaampi kuin tokenista itsestään. Usein sessiot tallennetaankin nopeaan avain-arvo-kantaan, kuten Redisiin.
Sources: 4/osa4d.md:235-312; 5/osa5a.md:636-640

## cf-05
Answer: Anna getByText-komennolle lisäoptio `{ exact: false }`, esim. `screen.getByText('Does not work anymore :(', { exact: false })`. Silloin haku löytää elementin, joka *sisältää* tekstin. Toinen tapa on `await screen.findByText(...)`. Huomaa, että toisin kuin muut ByText-komennot, findByText palauttaa promisen.
Sources: 5/osa5c.md:243-257

## cf-06
Answer: Lisää tiedostoon playwright.config.js asetukset `fullyParallel: false` ja `workers: 1`. Oletuksena testit ajetaan rinnakkain, mikä aiheuttaa ongelmia yhteistä tietokantaa käytettäessä. Kurssin esimerkissä odotusaikaa lyhennetään samalla asetuksella `timeout: 3000`.
Sources: 5/osa5d.md:199-211

## cf-07
Answer: fetch ei heitä virhettä automaattisesti, vaikka statuskoodi olisi esimerkiksi 404 tai 500. Virheenkäsittely pitää tehdä itse: tarkista `response.ok`, joka on true vain statuskoodeilla 200–299, ja heitä virhe, esim. `if (!response.ok) { throw new Error('Failed to fetch notes') }`.
Sources: 6/osa6d.md:2226-2240; 6/osa6b.md:357-369

## cf-08
Answer: TanStack Queryn oletustoiminta on, että stale-tilassa olevat kyselyt päivitetään, kun window focus vaihtuu. Toiminnon saa pois antamalla useQuery-kutsulle asetuksen `refetchOnWindowFocus: false`.
Sources: 6/osa6c.md:421-435

## cf-09
Answer: `npm audit fix` ei oletuksena päivitä kirjastoa versioon, jonka major-versionumero on kasvanut. Sellaisen riippuvuuden päivitys voi hajottaa sovelluksen. `npm audit fix --force` tekisi päivitykset, mutta kurssin esimerkissä se olisi asentanut react-scriptsin uuden version, mikä todennäköisesti olisi hajottanut kehitysympäristön. Siksi korjaukset jätettiin myöhemmäksi.
Sources: 7/osa7e.md:361-395

## cf-10
Answer: Kun odotettu arvo on merkkijono, headerin pitää olla täsmälleen sama. Todellinen arvo on kuitenkin `application/json; charset=utf-8`. Käytä regexiä `.expect('Content-Type', /application\/json/)`, jolle riittää, että header sisältää merkkijonon. Vinoviiva on escapattu, jottei sitä tulkita regexin lopetusmerkiksi.
Sources: 4/osa4b.md:136-152

## cf-11
Answer: Anna kyselylle välimuistin käyttöä ohjaavan fetchPolicy-asetuksen arvoksi `no-cache`. Samalla tavalla välimuistin voi kytkeä pois myös koko sovellukselta.
Sources: 8/osa8d.md:351

## cf-12
Answer: Oletusresolveri ei riitä, koska tallennetuilla olioilla ei ole kenttää address. Kirjoita tyypin Person kentälle address oma resolveri, joka muodostaa olion root-parametrin kentistä street ja city, esim. `address: ({ street, city }) => ({ street, city })`. Muille kentille ei tarvitse kirjoittaa omia resolvereita: name, phone ja id hoituvat oletusresolverilla, joka palauttaa olion vastaavan kentän arvon. Omia resolvereita voi määritellä vain osalle kentistä.
Sources: 8/osa8a.md:509-518; 8/osa8a.md:520-578

## cf-13
Answer: Suoritukseen tarvitaan vähintään 22 tehtävää. Osan tehtävät palautetaan omaan kurssi-instanssiinsa palautussovelluksessa, ja kurssi merkitään siellä suoritetuksi. Suoritusmerkintää ei voida kirjata, ellet ole ilmoittautunut osaa vastaavaan kurssiin. Osa 8 on laajuudeltaan 1 op.
Sources: 8/osa8e.md:988-998; 0/osa0a.md:75-77

## cf-14
Answer: Yksikäsitteisyysindeksiä ei muodosteta, jos kannassa on jo dokumentteja, jotka rikkovat yksikäsitteisyysehtoa. Poista ensin päällekkäiset käyttäjät, esimerkiksi testin kahteen kertaan lisäämät root-käyttäjät, ja varmista, että kanta on eheässä tilassa. Silloin indeksi muodostuu ja koodi toimii. Kurssi käsittelee lisäksi errorHandlerissa virheen `MongoServerError`, jonka viestissä on `E11000 duplicate key error`, ja vastaa statuksella 400.
Sources: 4/osa4c.md:356-399

## cf-15
Answer: Komennot `rm` ja `cp` eivät toimi natiivisti Windowsilla, koska PowerShell käyttää eri komentoja. Käytä skriptiä:
`"build:ui": "@powershell Remove-Item -Recurse -Force dist && cd ../frontend && npm run build && @powershell Copy-Item dist -Recurse ../backend"`
Jos tämäkään ei toimi, tarkista, että terminaali on PowerShell eikä esimerkiksi Command Prompt. Git Bashissa tai muussa Linuxia matkivassa ympäristössä Linux-komennot saattavat toimia.
Sources: 3/osa3b.md:353-361

## cf-16
Answer: Tyylisäännössä rivinvaihtojen tyypiksi on määritelty unix. Kurssi suosittelee Unix-tyyppisiä rivinvaihtoja (\n) käyttöjärjestelmästä riippumatta. Konfiguroi Visual Studio Code käyttämään Unix-rivinvaihtoja; materiaali linkittää tähän Stack Overflow -ohjeen.
Sources: 3/osa3d.md:280-300

## cf-17
Answer: Tokenin tallentaminen local storageen voi olla pienimuotoinen turvallisuusriski, jos sovelluksessa on XSS-aukko. React sanitoi renderöimänsä sisällön, joten XSS:n ei pitäisi normaalisti olla mahdollinen. Jos tokenin joutuminen vääriin käsiin olisi vakavaa, sitä ei kannata tallentaa local storageen.

httpOnly-evästeitä on tarjottu turvallisemmaksi vaihtoehdoksi, koska JavaScript ei pääse niihin käsiksi. Niiden toteuttaminen SPA-sovelluksessa ei kuitenkaan ole helppoa, vaan vaatisi erillisen kirjautumisnäkymän. Ne eivät myöskään ole vedenpitäviä: joidenkin mukaan ne ovat yhtä turvattomia kuin local storage. Tärkeintä on ohjelmoida tavoilla, jotka minimoivat XSS-riskin.
Sources: 5/osa5a.md:636-650

## cf-18
Answer: Pollaus (esim. `pollInterval: 2000`) on yksinkertainen, ja uudet henkilöt näkyvät heti kaikilla käyttäjillä. Haittoja on kaksi: se aiheuttaa turhaa verkkoliikennettä, ja sivu voi välkkyä. Välkyntä johtuu siitä, että komponentti renderöidään uudelleen jokaisella päivityksellä ja `result.loading` on hetken tosi, jolloin "loading..." vilahtaa ruudulla.
Sources: 8/osa8b.md:556-585

## cf-19
Answer: Saat. Redux Toolkit käyttää createSlicella määritellyissä reducereissa Immer-kirjastoa, joka sallii state-argumentin mutatoinnin. Immer muodostaa mutatoidusta tilasta uuden, immutablen tilan, joten tilamuutosten immutabiliteetti säilyy. Tilan voi myös palauttaa uutena mutatoimatta.
Sources: 6/osa6d.md:1916-1932

## cf-20
Answer: Toisen komponentin sisällä määritelty komponentti on Reactin näkökulmasta jokaisella renderöinnillä uusi komponentti. Tämä tekee optimoinnista mahdotonta ja johtaa usein ongelmiin, joten komponentti määritellään ulomman komponentin ulkopuolella. Taulukon indeksiä (`key={i}`) ei suositella avaimeksi. Se poistaa konsolin varoituksen, mutta voi aiheuttaa ongelmia, ja materiaali kutsuu sitä antipatterniksi.
Sources: 1/osa1d.md:1039-1080; 2/osa2a.md:319-341

## cf-21
Answer: NOT DOCUMENTED. Materiaali käsittelee vain käyttäjätunnus-salasana-kirjautumista ja token-kirjautumista (JWT), ei Google- tai OAuth-kirjautumista.
Sources: 8/osa8d.md:372-388; 4/osa4d.md:235-312

## cf-22
Answer: NOT DOCUMENTED. Materiaali käsittelee Express-middlewareja (esim. express.json, requestLogger, unknownEndpoint ja errorHandler) muttei pyyntömäärien rajoittamista.
Sources: 3/osa3c.md:794-839

## cf-23
Answer: NOT DOCUMENTED. Materiaalissa on vain staattisten tiedostojen tarjoaminen `express.static('dist')`-middlewarella, ei käyttäjän lähettämien tiedostojen tallentamista.
Sources: 3/osa3b.md:233-245

## cf-24
Answer: NOT DOCUMENTED. Hauissa ei löytynyt mitään monikielisyydestä tai kielen vaihtamisesta.
Sources: none

## cf-25
Answer: NOT DOCUMENTED. Materiaali käsittelee MongoDB Atlaksen käyttöönottoa ja yhteysosoitetta muttei varmuuskopiointia tai palautusta.
Sources: 3/osa3c.md:78-112