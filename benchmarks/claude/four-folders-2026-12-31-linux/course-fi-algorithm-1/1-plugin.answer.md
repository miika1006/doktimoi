## cf-01
Answer: 100 tehtävää ylittää 94 tehtävän rajan mutta ei 105:n rajaa, joten saat arvosanan 3 ja 5 opintopistettä. Laskuun otetaan mukaan kaikki osien 0–5 tehdyt tehtävät, myös tähdellä merkityt. Hyvä koetulos ei nosta arvosanaa, koska koe ei vaikuta arvosanaan. Virallinen suoritusmerkintä vaatii kuitenkin kokeen läpäisemisen, ja siihen riittää 75 % kokeen pisteistä. Kokeeseen voi osallistua vasta, kun tehtäviä on tehty riittävästi 5 opintopisteen suoritukseen.
Sources: 0/osa0a.md:48-64

## cf-02
Answer: Selaimelle näkyvien muuttujien nimen täytyy alkaa etuliitteellä `VITE_`. Ilman etuliitettä muuttuja jää vain palvelinpuolelle eikä päädy bundleen. Tämä on tarkoituksellinen turvatoimi, joka estää salaisuuksien vuotamisen. Nimeä muuttuja muotoon `VITE_BACKEND_URL` ja lue se koodissa `import.meta.env.VITE_BACKEND_URL`. Huomaa, että `npm run dev` käyttää tiedostoja `.env` ja `.env.development`, ja `npm run build` tiedostoja `.env` ja `.env.production`.
Sources: 7/osa7d.md:309-342; 2/osa2e.md:635-640

## cf-03
Answer: Kyllä vie. Fly.io ei käytä gitiä, joten `.gitignore` ei vaikuta, ja `.env` siirtyy palvelimelle. Tietoturvallisempi tapa on luoda projektin juureen `.dockerignore`-tiedosto, jonka sisältö on `.env`. Tietokannan osoite annetaan sen jälkeen komennolla `fly secrets set MONGODB_URI='mongodb+srv://...'`. Jos tämä komento unohtuu, tietokannan osoite on tuotannossa `undefined`. Renderissä muuttuja määritellään dashboardista.
Sources: 3/osa3c.md:545-563; 3/osa3d.md:89-121

## cf-04
Answer: Lyhyt voimassaoloaika ei poista pääsyä heti. Mitä lyhyempi aika on, sitä turvallisempaa, mutta väärissä käsissä token toimii silti, kunnes se vanhenee. Lyhyt aika myös haittaa API:n käyttäjää, koska kirjautuminen pitää tehdä useammin. Välitön poisto onnistuu palvelinpuolen sessiolla: palvelimen tietokantaan tallennetaan tieto jokaisesta myönnetystä tokenista, ja jokaisen pyynnön yhteydessä tarkistetaan, onko käyttöoikeus yhä voimassa. Tämän tavan haittoja ovat backendin monimutkaistuminen ja pieni suorituskykyvaikutus, koska tarkistus tietokannasta on hitaampaa kuin tokenista itsestään. Siksi sessiot talletetaan usein esimerkiksi Redisiin.
Sources: 4/osa4d.md:237-239; 4/osa4d.md:276; 4/osa4d.md:306-310; 5/osa5a.md:638-640

## cf-05
Answer: Anna komennolle lisäoptio `{ exact: false }`, esimerkiksi `screen.getByText('Does not work anymore :(', { exact: false })`. Vaihtoehtoisesti voit käyttää komentoa `await screen.findByText(...)`, joka palauttaa promisen. Komento `queryByText` ei heitä poikkeusta, jos elementtiä ei löydy.
Sources: 5/osa5c.md:225-258

## cf-06
Answer: Muuta tiedostoa `playwright.config.js` näin: `fullyParallel: false` ja `workers: 1`. Silloin testit ajetaan yksi kerrallaan. Oletuskonfiguraatiolla testit ajetaan rinnakkain, mikä aiheuttaa ongelmia yhteistä tietokantaa käytettäessä. Kurssin esimerkissä on samalla lyhennetty aikakatkaisu asetuksella `timeout: 3000`.
Sources: 5/osa5d.md:199-211

## cf-07
Answer: `fetch` ei heitä virhettä automaattisesti, vaikka statuskoodi olisi esimerkiksi 404, joten virheenkäsittely pitää tehdä itse. Tarkista `response.ok`, joka on true vain statuskoodeilla 200–299, ja heitä virhe itse: `if (!response.ok) { throw new Error('Failed to fetch notes') }`.
Sources: 6/osa6b.md:357-375; 6/osa6d.md:2236-2240

## cf-08
Answer: TanStack Queryn kyselyt, joiden tila on stale, päivitetään oletuksena aina, kun window focus vaihtuu. Toiminnon saa pois päältä antamalla kyselylle `refetchOnWindowFocus: false`, esimerkiksi `useQuery({ queryKey: ['notes'], queryFn: getNotes, refetchOnWindowFocus: false })`.
Sources: 6/osa6c.md:417-435

## cf-09
Answer: `npm audit fix` ei oletuksena päivitä kirjastoa, jonka major-versionumero on kasvanut. Tällaisen riippuvuuden päivitys voi hajottaa sovelluksen. `npm audit fix --force` tekisi päivityksen, mutta kurssin esimerkissä se olisi asentanut uuden `react-scripts`-version, joka todennäköisesti hajottaisi kehitysympäristön. Siksi korjaus jätettiin myöhemmäksi.
Sources: 7/osa7e.md:371-395

## cf-10
Answer: Kun arvona on merkkijono, headerin täytyy olla täsmälleen sama. Todellinen arvo on kuitenkin `application/json; charset=utf-8`. Käytä siksi regexiä `.expect('Content-Type', /application\/json/)`, jolle riittää, että header sisältää merkkijonon.
Sources: 4/osa4b.md:136-152

## cf-11
Answer: Anna kyselyn `fetchPolicy`-asetukselle arvo `no-cache`. Samalla tavalla välimuistin voi kytkeä pois myös koko sovelluksesta.
Sources: 8/osa8d.md:351

## cf-12
Answer: Oletusresolveri ei riitä, koska tallennetuilla olioilla ei ole kenttää `address`. Lisää tyypille `Person` resolveri `address: ({ street, city }) => ({ street, city })`. Muille kentille, kuten `name`, `phone` ja `id`, omia resolvereita ei tarvita. Oletusresolveri palauttaa olion vastaavan kentän arvon, ja omat resolverit voi määritellä vain osalle kentistä.
Sources: 8/osa8a.md:509-511; 8/osa8a.md:548-571; 8/osa8a.md:622-640

## cf-13
Answer: Suoritukseen tarvitaan vähintään 22 tehtävää. Tehtävät palautetaan palautussovelluksessa osan omaan kurssi-instanssiin, ja kurssi merkitään siellä suoritetuksi. Suoritusmerkintää ei voida kirjata, ellet ole ilmoittautunut tätä osaa vastaavaan kurssiin.
Sources: 8/osa8e.md:990-998

## cf-14
Answer: Yksikäsitteisyysindeksiä ei muodosteta, jos kannassa on jo dokumentteja, jotka rikkovat ehtoa. Varmista siis ennen indeksin lisäämistä, että kanta on eheässä tilassa, ja poista kaksoiskappaleet, kuten testin kahteen kertaan lisäämät `root`-käyttäjät. Huomaa myös, että Mongoosen validaatiot eivät huomaa indeksin rikkoutumista. Virhe on tyyppiä `MongoServerError` (E11000 duplicate key error) eikä `ValidationError`, joten virheenkäsittelijää pitää laajentaa.
Sources: 4/osa4c.md:356-398

## cf-15
Answer: Skriptin shell-komennot eivät toimi Windowsin PowerShellissä. Käytä tätä muotoa: `"build:ui": "@powershell Remove-Item -Recurse -Force dist && cd ../frontend && npm run build && @powershell Copy-Item dist -Recurse ../backend"`. Jos se ei toimi, tarkista, että kehitysympäristösi terminaali on PowerShell eikä esimerkiksi Command Prompt. Git Bashilla tai muulla Linuxia matkivalla terminaalilla Linuxin komennot voivat toimia myös Windowsissa. Polut riippuvat frontendin ja backendin hakemistojen sijainnista.
Sources: 3/osa3b.md:353-361

## cf-16
Answer: Tyylisäännössä rivinvaihtojen tyypiksi on määritelty `unix`, ja Unix-tyyppisiä rivinvaihtoja (`\n`) suositellaan käyttöjärjestelmästä riippumatta. Jos saat tämän virheen, konfiguroi Visual Studio Code käyttämään Unix-tyyppisiä rivinvaihtoja esimerkiksi linkitetyn ohjeen mukaan.
Sources: 3/osa3d.md:300

## cf-17
Answer: Local storage voi olla pienimuotoinen turvallisuusriski, jos sovelluksessa on XSS-aukko. React kuitenkin sanitoi renderöimänsä sisällön. Jos haluaa pelata varman päälle, tokenia ei kannata tallettaa local storageen ainakaan silloin, kun sen joutuminen vääriin käsiin olisi traagista. HttpOnly-evästeitä on tarjottu turvallisemmaksi ratkaisuksi, koska JavaScript ei pääse niihin käsiksi. Niiden käyttö on kuitenkin SPA-sovelluksessa hankalaa ja vaatisi erillisen kirjautumisnäkymän. Ne eivät myöskään ole vedenpitäviä, ja joidenkin mukaan yhtä turvattomia kuin local storage. Tärkeintä on ohjelmoida tavalla, joka minimoi XSS-riskit.
Sources: 5/osa5a.md:642-650

## cf-18
Answer: Pollauksen haittoja ovat turha verkkoliikenne ja sivun mahdollinen välkkyminen. Komponentti renderöidään uudelleen jokaisen kyselyn yhteydessä, ja `result.loading` on hetken tosi, jolloin loading-teksti vilahtaa ruudulla. Pollauksen hyvä puoli on, että muiden käyttäjien lisäykset näkyvät heti kaikille. Vaihtoehto on `useMutation`-hookin `refetchQueries: [{ query: ALL_PERSONS }]`. Silloin liikennettä syntyy vain tarvittaessa, mutta muiden käyttäjien muutokset eivät välity.
Sources: 8/osa8b.md:556-586; 8/osa8b.md:587-619

## cf-19
Answer: Saat. `createSlice`-funktiolla määritellyt reducerit käyttävät Immer-kirjastoa, joka sallii state-argumentin mutatoinnin reducerin sisällä. Immer muodostaa mutatoidusta tilasta uuden, immutablen tilan, joten immutabiliteetti säilyy. Tilaa voi päivittää myös palauttamalla uuden tilan.
Sources: 6/osa6d.md:1916-1932

## cf-20
Answer: Toisen komponentin sisällä määritelty komponentti on Reactin näkökulmasta jokaisella renderöinnillä uusi komponentti. Tapa on hyödytön, johtaa usein ongelmiin ja tekee optimoinnin Reactille mahdottomaksi. Taulukon indeksiä (`key={i}`) ei suositella avaimena: se poistaa varoituksen mutta voi aiheuttaa ongelmia, ja se on antipattern. Käytä uniikkia avainta, kuten `note.id`.
Sources: 1/osa1d.md:1075; 2/osa2a.md:205-234; 2/osa2a.md:319-341

## cf-21
Answer: NOT DOCUMENTED. Dokumentit käsittelevät vain token-perustaista kirjautumista käyttäjätunnuksella ja salasanalla (jwt), eivät Google- tai OAuth-kirjautumista.
Sources: 8/osa8d.md:372-388; 7/osa7e.md:433; 4/osa4d.md:18-22

## cf-22
Answer: NOT DOCUMENTED. Pyyntöjen rajoittamista (rate limiting) ei käsitellä; Express-osuudet käsittelevät middlewareja yleisesti.
Sources: 3/osa3a.md:836; 7/osa7d.md:286-305

## cf-23
Answer: NOT DOCUMENTED. Tiedostojen lataamista palvelimelle ei käsitellä; dokumenteissa on vain staattisten tiedostojen tarjoaminen `express.static('dist')`-middlewarella.
Sources: 3/osa3b.md:237-245; 0/osa0b.md:63-75

## cf-24
Answer: NOT DOCUMENTED. Monikielisyyttä tai kielen vaihtoa (i18n) ei käsitellä dokumenteissa.
Sources: 1/osa1d.md:1127-1173; 0/osa0a.md:16-18

## cf-25
Answer: NOT DOCUMENTED. MongoDB-osuudet kertovat Atlas-klusterin luomisesta, yhteysosoitteesta ja kokoelmien selaamisesta, mutta eivät varmuuskopioinnista tai palautuksesta.
Sources: 3/osa3c.md:66-191