I answered 20 of the 25 questions from the corpus. Five (cf-21 to cf-25) are not documented. For each of those I ran both a hybrid search and exact-term searches, and none found the topic.

## cf-01
Answer: Arvosana 3 ja 5 opintopistettä. Osien 0–5 kaikki tehdyt tehtävät lasketaan, myös tähdellä merkityt. Rajat ovat 72 tehtävää = 1, 83 = 2, 94 = 3, 105 = 4 ja 116 = 5, ja kaikilla tasoilla saa 5 op. Koetulos ei nosta arvosanaa, koska koe ei vaikuta arvosanaan. Virallinen suoritusmerkintä kuitenkin vaatii kokeen läpäisemisen, ja läpipääsyyn riittää 75 % kokeen pisteistä. Kokeeseen voi osallistua vasta, kun on tehnyt riittävästi tehtäviä 5 op:n suoritukseen.
Sources: 0/osa0a.md:48-65

## cf-02
Answer: Selaimelle näkyvien Vite-ympäristömuuttujien nimen täytyy alkaa etuliitteellä `VITE_`. Ilman sitä muuttuja pysyy vain palvelinpuolella eikä päädy bundleen, mikä on tietoinen turvatoimi salaisuuksien vuotamisen estämiseksi. Nimeä siis muuttuja muotoon `VITE_BACKEND_URL` ja lue se koodissa `import.meta.env.VITE_BACKEND_URL`. Kehityspalvelin pitää käynnistää uudelleen, kun ympäristömuuttujia muutetaan. `npm run dev` käyttää tiedostoja `.env` ja `.env.development`, `npm run build` tiedostoja `.env` ja `.env.production`.
Sources: 7/osa7d.md:307-342; 2/osa2e.md:633-642

## cf-03
Answer: Kyllä. Fly.io ei käytä gitiä, joten myös `.env` menee palvelimelle ja sen arvot välittyvät sinne. Tietoturvallisempaa on estää siirto tekemällä hakemiston juureen tiedosto `.dockerignore`, jonka sisältö on `.env`. Tietokannan osoite annetaan silloin komennolla `fly secrets set MONGODB_URI='mongodb+srv://...'`. Jos tämä unohtuu, tietokannan osoite on tuotannossa `undefined`.
Sources: 3/osa3c.md:545-559; 3/osa3d.md:77-120 (gno-hakutuloksen kappale)

## cf-04
Answer: Lyhyt voimassaoloaika (esim. `expiresIn: 60*60`) ei poista pääsyä heti. Se vain rajaa tokenin käytön rajalliseen aikaan: mitä lyhyempi aika, sitä turvallisempaa, mutta kirjautuminen pitää tehdä useammin. Vanhentunut token käsitellään virheenä `TokenExpiredError`, johon vastataan 401. Välittömään poistoon tarvitaan palvelinpuolen sessio: jokaisesta myönnetystä tokenista talletetaan tieto tietokantaan ja voimassaolo tarkistetaan jokaisen pyynnön yhteydessä. Tämän haittoina ovat backendiin tuleva lisämonimutkaisuus ja hienoinen suorituskykyvaikutus, koska tietokantatarkistus on hitaampaa kuin tokenista itsestään tarkistettava voimassaolo. Siksi sessiot talletetaan usein esim. Redisiin.
Sources: 4/osa4d.md:235-312; 5/osa5a.md:636-640

## cf-05
Answer: `getByText` etsii oletuksena elementtiä, joka sisältää vain annetun tekstin eikä mitään muuta. Jos haluat etsiä elementtiä, joka *sisältää* tekstin, lisää optio `{ exact: false }`, esim. `screen.getByText('Does not work anymore :(', { exact: false })`. Toinen vaihtoehto on `await screen.findByText(...)`.
Sources: 5/osa5c.md:206-255

## cf-06
Answer: Lisää tiedostoon `playwright.config.js` asetukset `fullyParallel: false` ja `workers: 1`. Oletuksena testit ajetaan rinnakkain, mikä aiheuttaa ongelmia, kun testit käyttävät yhteistä tietokantaa. Kurssin esimerkissä odotusaika lyhennetään samalla asetuksella `timeout: 3000`.
Sources: 5/osa5d.md:199-211

## cf-07
Answer: `fetch` ei automaattisesti heitä virhettä, vaikka statuskoodi olisi esim. 404, joten virheenkäsittely pitää tehdä itse. Tarkista `response.ok`: se on `true` vain statuskoodeilla 200–299 ja muuten `false`. Heitä tarvittaessa virhe, esim. `if (!response.ok) { throw new Error('Failed to fetch notes') }`. Huomaa myös, että data pitää muuntaa JSONiksi itse komennolla `await response.json()`.
Sources: 6/osa6b.md:338-377

## cf-08
Answer: TanStack Queryn oletuksena kyselyt, joiden tila on *stale*, päivitetään, kun window focus vaihtuu. Siksi data haetaan uudelleen, kun palaat välilehdelle. Toiminnon saa pois antamalla kyselylle asetuksen `refetchOnWindowFocus: false`, esim. `useQuery({ queryKey: ['notes'], queryFn: getNotes, refetchOnWindowFocus: false })`.
Sources: 6/osa6c.md:417-431

## cf-09
Answer: `npm audit fix` ei oletuksena päivitä kirjastoa, jonka *major*-versionumero on kasvanut. Tällainen päivitys saattaa hajottaa sovelluksen. Kaikki ongelmat, myös rikkovat muutokset, korjaisi `npm audit fix --force`. Kurssin esimerkissä sitä ei uskallettu ajaa, koska se olisi asentanut react-scriptsin uuden version ja todennäköisesti hajottanut kehitysympäristön. Kurssin esimerkissä 120 haavoittuvuudesta jäi jäljelle 104.
Sources: 7/osa7e.md:335-395

## cf-10
Answer: Merkkijonona annetun headerin arvon pitää olla täsmälleen sama. Todellinen arvo on kuitenkin `application/json; charset=utf-8`. Käytä regexiä `.expect('Content-Type', /application\/json/)`, jolle riittää, että header *sisältää* merkkijonon.
Sources: 4/osa4b.md:122-152

## cf-11
Answer: Anna kyselylle välimuistin käyttöä ohjaavan `fetchPolicy`:n arvoksi `no-cache`. Saman voi tehdä myös koko sovellukselle. Kurssi varoittaa, että välimuistin epäajantasainen data voi aiheuttaa vaikeasti havaittavia bugeja.
Sources: 8/osa8d.md:351-353

## cf-12
Answer: Ei riitä. Oletusresolveri palauttaa olion vastaavan kentän arvon (`root`-parametrin kautta), eikä olioilla ole kenttää `address`. Lisää tyypille `Person` resolveri `address: (root) => ({ street: root.street, city: root.city })`. Muille kentille (`name`, `phone`, `id`) ei tarvitse kirjoittaa omia, vaan oletusresolveri hoitaa ne. Omia resolvereita voi määritellä vain osalle kentistä.
Sources: 8/osa8a.md:483-571

## cf-13
Answer: Suoritukseen tarvitaan vähintään 22 tehtävää. Osa on laajuudeltaan 1 op. Tehtävät palautetaan omaan kurssi-instanssiinsa palautussovelluksessa (fs-graphql), ja kurssi merkitään siellä suoritetuksi. Suoritusmerkintää ei voida kirjata, ellet ole ilmoittautunut tätä osaa vastaavaan kurssiin. Huomaa, että osan 8 materiaali on siirretty uuteen osoitteeseen.
Sources: 8/osa8e.md:988-996; 0/osa0a.md:75-77; 8/osa8.md:9-11

## cf-14
Answer: `unique: true` ei ole Mongoose-validointi, vaan kokoelmaan luotava yksikäsitteisyysindeksi. Jos tietokannassa on jo ehtoa rikkovia dokumentteja, indeksiä ei muodosteta. Poista duplikaatit, jotta indeksi muodostuu. Rikkomus tulee virheenä `MongoServerError` (E11000 duplicate key error), ei `ValidationError`, joten virheenkäsittelijää pitää laajentaa.
Sources: 4/osa4c.md:353-395

## cf-15
Answer: Skriptin shell-komennot eivät toimi natiivisti Windowsilla, koska PowerShell käyttää eri komentoja. Käytä muotoa `"build:ui": "@powershell Remove-Item -Recurse -Force dist && cd ../frontend && npm run build && @powershell Copy-Item dist -Recurse ../backend"`. Jos se ei toimi, tarkista, että terminaalisi on PowerShell eikä esim. Command Prompt. Git Bashilla tai muulla Linuxia matkivalla ympäristöllä Linux-komennot voivat toimia.
Sources: 3/osa3b.md:337-361

## cf-16
Answer: Säännössä `linebreak-style` on määritelty `unix`, ja kurssi suosittelee Unix-rivinvaihtoja (`\n`) käyttöjärjestelmästä riippumatta. Konfiguroi Visual Studio Code käyttämään Unix-tyyppisiä rivinvaihtoja (materiaalissa on linkki ohjeeseen).
Sources: 3/osa3d.md:284-300

## cf-17
Answer: Local storage voi olla pienimuotoinen riski, jos sovelluksessa on XSS-aukko. Reactilla XSS ei normaalisti onnistu, koska React sanitoi renderöimänsä sisällön. Varman päälle pelatessa tokenia ei kannata tallettaa local storageen ainakaan silloin, kun tokenin vuotamisella olisi traagisia seurauksia. httpOnly-evästeitä on tarjottu turvallisemmaksi, koska JavaScript ei pääse niihin käsiksi. Ne ovat kuitenkin hankalia SPA-sovelluksissa, koska ne vaatisivat erillisen kirjautumisnäkymän. Ne eivät myöskään ole vedenpitäviä, ja joidenkin mukaan ne ovat yhtä "turvattomia" kuin local storage. Tärkeintä on ohjelmoida tavoilla, jotka minimoivat XSS-riskit.
Sources: 5/osa5a.md:642-648

## cf-18
Answer: Lista ei päivity, koska Apollo Client ei päivitä välimuistia automaattisesti. Pollaus (esim. `pollInterval: 2000`) on yksinkertainen, ja uudet henkilöt näkyvät kaikille käyttäjille. Haittoja on kaksi: pollaus aiheuttaa turhaa verkkoliikennettä, ja sivu voi välkkyä, koska komponentti renderöidään jokaisen kyselyn yhteydessä ja `loading...` vilahtaa. Vaihtoehtoja ovat mutaation `refetchQueries` (joka suorittaa aina myös kyselyn) ja oma `update`-callback.
Sources: 8/osa8b.md:554-587; 8/osa8d.md:301-349

## cf-19
Answer: Saa. Redux Toolkit käyttää `createSlice`-reducereissa Immer-kirjastoa, joka sallii `state`-argumentin mutatoinnin. Immer muodostaa mutatoidun tilan perusteella uuden, immutablen tilan. Tilan voi myös palauttaa "mutatoimatta" uutena tilana.
Sources: 6/osa6d.md:1865-1932

## cf-20
Answer: Toisen komponentin sisällä määritelty komponentti on Reactille jokaisella renderöinnillä uusi komponentti. Tämä tekee optimoinnista mahdotonta ja johtaa usein ongelmiin, joten komponentti määritellään ulkopuolella. Taulukon indeksin (`map((note, i) => <li key={i}>…)`) käyttö avaimena poistaa varoituksen, mutta se ei ole suositeltavaa ja voi aiheuttaa ongelmia. Käytä esim. `note.id`.
Sources: 1/osa1d.md:1039-1077; 2/osa2a.md:319-341

## cf-21
Answer: NOT DOCUMENTED. Materiaali käsittelee vain omaa käyttäjätunnus/salasana- ja JWT-token-kirjautumista, ei Google- tai OAuth-kirjautumista.
Sources: 4/osa4d.md:235-312; 5/osa5a.md:636-648 (haut "Google", "OAuth")

## cf-22
Answer: NOT DOCUMENTED. Tietoturvaosio suosittelee vain Expressin tietoturvaohjetta, Helmet-kirjastoa ja ESLintin security-pluginia eikä käsittele pyyntömäärien rajoittamista.
Sources: 7/osa7e.md:397-405

## cf-23
Answer: NOT DOCUMENTED. Materiaalissa ei käsitellä tiedostojen tai kuvien lähettämistä ja tallentamista Express-backendissä.
Sources: none (haut "multer", "multipart", hybridihaku tiedoston latauksesta)

## cf-24
Answer: NOT DOCUMENTED. Materiaalissa ei käsitellä monikielisyyttä eikä kielen vaihtamista.
Sources: none (haut "i18n", "lokalisointi", hybridihaku)

## cf-25
Answer: NOT DOCUMENTED. Materiaalissa ei käsitellä MongoDB:n varmuuskopiointia eikä palautusta. Lähin aihe on erillisen testitietokannan käyttö.
Sources: 4/osa4b.md:60-94 (haut "mongodump", "varmuuskopio")