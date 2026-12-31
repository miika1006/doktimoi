## cf-01
Answer: Arvosana ja opintopisteet määräytyvät kaikista osien 0–5 tehdyistä tehtävistä, myös tähdellä merkityistä. Rajat ovat: 72 tehtävää → arvosana 1, 83 → 2, 94 → 3, 105 → 4 ja 116 → 5, aina 5 op. 100 tehtävällä saa siis arvosanan 3 ja 5 op. Koe ei nosta arvosanaa, koska se ei vaikuta arvosanaan. Virallinen suoritusmerkintä kuitenkin vaatii kokeen läpäisemisen, ja siihen riittää 75 % kokeen pisteistä. Kokeeseen voi osallistua vasta, kun tehtäviä on tehty 5 op:n suoritukseen riittävästi.
Sources: 0/osa0a.md:48-65

## cf-02
Answer: Selaimeen näkyvät vain ympäristömuuttujat, joiden nimi alkaa etuliitteellä `VITE_`. Ilman etuliitettä muuttuja jää palvelinpuolelle eikä päädy bundleen. Tämä on tietoinen turvallisuusratkaisu, joka estää salaisuuksien vuotamisen. Nimeä muuttuja siis `VITE_BACKEND_URL` ja lue se koodissa muodossa `import.meta.env.VITE_BACKEND_URL`. `npm run dev` käyttää tiedostoja `.env` ja `.env.development`, ja `npm run build` tiedostoja `.env` ja `.env.production`.
Sources: 7/osa7d.md:307-342

## cf-03
Answer: Kyllä vie. Fly.io ei käytä gitiä, joten `.env` siirtyy palvelimelle ja sen arvot välittyvät sinne. Turvallisempaa on estää siirto tekemällä hakemiston juureen tiedosto `.dockerignore`, jonka sisältö on `.env`. Tietokannan osoite annetaan silloin komennolla `fly secrets set MONGODB_URI='mongodb+srv://...'`. Jos tämä unohtuu, tietokannan osoite on tuotannossa `undefined`.
Sources: 3/osa3c.md:545-561; 3/osa3d.md:87-113

## cf-04
Answer: Lyhyt voimassaoloaika (esim. `expiresIn: 60*60`) ei poista pääsyä heti. Token toimii vanhenemiseensa asti, mutta mitä lyhyempi aika, sitä turvallisempaa. Haittana lyhyestä ajasta on, että käyttäjän pitää kirjautua useammin. Välittömään poistoon tarvitaan palvelinpuolen sessio: jokainen myönnetty token tallennetaan tietokantaan, ja jokaisessa API-pyynnössä tarkistetaan, onko oikeus yhä voimassa. Tämän tavan haittoja ovat backendin monimutkaistuminen ja pieni vaikutus suorituskykyyn, koska tarkistus tietokannasta on hitaampi kuin tokenista itsestään. Usein sessiot tallennetaankin nopeaan avain–arvo-tietokantaan, kuten Redisiin.
Sources: 4/osa4d.md:235-312; 5/osa5a.md:636-640

## cf-05
Answer: Anna `getByText`-komennolle lisäoptio: `screen.getByText('Does not work anymore :(', { exact: false })`. Toinen tapa on `await screen.findByText(...)`. Huomaa, että toisin kuin muut ByText-komennot, `findByText` palauttaa promisen.
Sources: 5/osa5c.md:243-257

## cf-06
Answer: Lisää `playwright.config.js`-tiedostoon asetukset `fullyParallel: false` ja `workers: 1`. Oletuksena testit ajetaan rinnakkain, mikä aiheuttaa ongelmia, kun testit käyttävät yhteistä tietokantaa. Materiaalin esimerkissä asetetaan samalla `timeout: 3000`.
Sources: 5/osa5d.md:199-211

## cf-07
Answer: `fetch` ei heitä virhettä automaattisesti, vaikka statuskoodi olisi esimerkiksi 404 tai 500. Silloin `response.ok` on vain `false`; se on `true` ainoastaan statuskoodeilla 200–299. Virheenkäsittely tehdään itse: `if (!response.ok) { throw new Error('Failed to fetch notes') }`.
Sources: 6/osa6d.md:2205-2244; 6/osa6b.md:367-369

## cf-08
Answer: TanStack Query päivittää oletuksena kyselyt, joiden tila on `stale`, aina kun ikkunan fokus (window focus) vaihtuu. Toiminnon saa pois kyselykohtaisesti määrittämällä `useQuery({ queryKey: ['notes'], queryFn: getNotes, refetchOnWindowFocus: false })`.
Sources: 6/osa6c.md:421-435

## cf-09
Answer: `npm audit fix` ei oletuksena päivitä kirjastoa, jonka major-versionumero on kasvanut. Tällainen päivitys voi rikkoa sovelluksen. `npm audit fix --force` tekisi päivitykset, mutta materiaalin esimerkissä se asentaisi uuden `react-scripts`-version, joka todennäköisesti hajottaisi kehitysympäristön. Siksi korjaukset jätettiin myöhemmäksi.
Sources: 7/osa7e.md:371-395

## cf-10
Answer: Kun odotusarvo on merkkijono, headerin pitää olla täsmälleen sama. Todellinen arvo on kuitenkin `application/json; charset=utf-8`, joten vertailu epäonnistuu. Käytä regexiä, joka hyväksyy arvon, joka sisältää merkkijonon: `.expect('Content-Type', /application\/json/)`.
Sources: 4/osa4b.md:136-152

## cf-11
Answer: Anna kyselyn `fetchPolicy`-asetukselle arvo `no-cache`. Samalla tavalla välimuistin voi kytkeä pois myös koko sovelluksesta.
Sources: 8/osa8d.md:351

## cf-12
Answer: Oletusresolveri ei riitä, koska tallennetuilla olioilla ei ole kenttää `address`. Tyypin `Person` kentälle `address` tarvitaan oma resolveri, joka palauttaa olion `{ street, city }` (esim. `address: ({ street, city }) => ({ street, city })`). Muita kenttiä, kuten `name`, `phone` ja `id`, ei tarvitse kirjoittaa itse, koska ne palautetaan oletusresolverilla.
Sources: 8/osa8a.md:548-587; 8/osa8a.md:622-640; 8/osa8c.md:100-107

## cf-13
Answer: Suoritukseen tarvitaan vähintään 22 tehtävää. Tehtävät palautetaan osan omaan kurssi-instanssiin palautussovelluksessa, ja kurssi pitää merkitä siellä suoritetuksi. Merkintää ei voida kirjata, jos et ole ilmoittautunut tätä osaa vastaavaan kurssiin.
Sources: 8/osa8e.md:988-998

## cf-14
Answer: Yksikäsitteisyysindeksiä ei muodosteta, jos tietokannassa on jo dokumentteja, jotka rikkovat ehtoa. Varmista, että kanta on eheässä tilassa, ja poista päällekkäiset dokumentit (esim. testin kahdesti lisäämä käyttäjä `root`), jotta indeksi muodostuu ja koodi toimii.
Sources: 4/osa4c.md:379

## cf-15
Answer: Skriptin shell-komennot eivät toimi Windowsissa natiivisti. Käytä PowerShell-versiota: `"build:ui": "@powershell Remove-Item -Recurse -Force dist && cd ../frontend && npm run build && @powershell Copy-Item dist -Recurse ../backend"`. Jos sekään ei toimi, tarkista, että kehitysympäristön terminaali on PowerShell eikä esimerkiksi Command Prompt. Git Bashissa tai muussa Linuxia matkivassa terminaalissa Linux-tyyppiset komennot saattavat toimia myös Windowsilla. Polut riippuvat frontendin ja backendin hakemistojen sijainnista.
Sources: 3/osa3b.md:351-361

## cf-16
Answer: Tyylisäännössä rivinvaihtojen tyypiksi on määritelty `unix`, ja kurssi suosittelee Unix-rivinvaihtoja (`\n`) käyttöjärjestelmästä riippumatta. Konfiguroi Visual Studio Code käyttämään Unix-tyyppisiä rivinvaihtoja.
Sources: 3/osa3d.md:300

## cf-17
Answer: Local storage voi olla pienimuotoinen turvallisuusriski, jos sovelluksessa on XSS-aukko. React kuitenkin sanitoi renderöimänsä sisällön. Jos haluaa pelata varman päälle, tokenia ei kannata tallettaa local storageen ainakaan silloin, kun tokenin joutuminen vääriin käsiin olisi vakavaa. HttpOnly-evästeitä on tarjottu turvallisemmaksi vaihtoehdoksi, koska JavaScript ei pääse niihin käsiksi. Ne eivät silti ole vedenpitävä ratkaisu, ja joidenkin mukaan ne ovat yhtä "turvattomia" kuin local storage. Lisäksi SPA:n toteuttaminen niillä ei ole helppoa, koska kirjautumista varten tarvittaisiin erillinen näkymä. Tärkeintä on ohjelmoida tavoilla, jotka minimoivat XSS-riskit.
Sources: 5/osa5a.md:636-650

## cf-18
Answer: Pollaus (esim. `pollInterval: 2000`) on yksinkertainen ja tuo myös muiden käyttäjien lisäykset heti kaikille. Haittoja ovat turha verkkoliikenne ja sivun välkkyminen: komponentti renderöidään uudelleen jokaisella kyselyllä, ja `loading...` vilahtaa ruudulla. Vaihtoehto on mutaation `refetchQueries: [{ query: ALL_PERSONS }]`. Silloin liikennettä syntyy vain tarvittaessa, mutta muiden käyttäjien muutokset eivät siirry kaikille.
Sources: 8/osa8b.md:556-619

## cf-19
Answer: Saat. `createSlice`-funktiolla määritellyt reducerit käyttävät Immer-kirjastoa, joka sallii `state`-argumentin mutatoinnin reducerin sisällä. Immer muodostaa mutatoidusta tilasta uuden, immutablen tilan, joten muutosten immutabiliteetti säilyy. Tilan voi myös muuttaa mutatoimatta palauttamalla uuden tilan.
Sources: 6/osa6d.md:1916-1932

## cf-20
Answer: Komponenttia ei pidä koskaan määritellä toisen komponentin sisällä. Tapa on hyödytön ja johtaa usein ongelmiin. Reactin näkökulmasta sisällä määritelty komponentti on jokaisella renderöinnillä uusi komponentti, minkä vuoksi sen optimointi on Reactille mahdotonta. Taulukon indeksin käyttö `key`-attribuuttina poistaa konsolin varoituksen, mutta se ei ole suositeltavaa ja voi aiheuttaa ongelmia. Avaimeksi käytetään uniikkia arvoa, esimerkiksi `note.id`.
Sources: 1/osa1d.md:1039-1080; 2/osa2a.md:205-234; 2/osa2a.md:319-341

## cf-21
Answer: NOT DOCUMENTED. Materiaali käsittelee vain omaa käyttäjätunnus- ja salasanakirjautumista JWT-tokenilla; Google mainitaan vain PWA:n ja Google Analyticsin yhteydessä.
Sources: 4/osa4d.md:235-243; 8/osa8d.md:372-388; 7/osa7e.md:433; 7/osa7e.md:500

## cf-22
Answer: NOT DOCUMENTED. Materiaali käsittelee Expressin middlewareja ja niiden käyttöönottojärjestystä, mutta ei pyyntömäärien rajoittamista.
Sources: 3/osa3a.md:802-836; 3/osa3c.md:794-798

## cf-23
Answer: NOT DOCUMENTED. Materiaali käsittelee JSON-datan vastaanottoa (`express.json()`) ja staattisten tiedostojen tarjoamista (`express.static`), mutta ei tiedostojen lähettämistä palvelimelle tai niiden tallentamista.
Sources: 3/osa3a.md:535-559; 3/osa3b.md:233-245

## cf-24
Answer: NOT DOCUMENTED. Hauissa ei löytynyt mitään monikielisyydestä tai kielen vaihtamisesta.
Sources: none

## cf-25
Answer: NOT DOCUMENTED. Materiaali käsittelee MongoDB Atlaksen käyttöönottoa ja testikannan tyhjentämistä (`/api/testing/reset`), mutta ei varmuuskopiointia eikä palautusta.
Sources: 3/osa3c.md:66-191; 5/osa5d.md:531