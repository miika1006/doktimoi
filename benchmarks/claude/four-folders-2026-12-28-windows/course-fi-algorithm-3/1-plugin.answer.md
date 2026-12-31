## cf-01
Answer: 100 tehtävää riittää arvosanaan 3 ja 5 opintopisteeseen. Arvosanaan 3 tarvitaan vähintään 94 tehtävää ja arvosanaan 4 vähintään 105. Arvosana ja opintopisteet lasketaan kaikista osien 0–5 tehdyistä tehtävistä, myös tähdellä merkityistä. Hyvä koetulos ei nosta arvosanaa, koska koe ei vaikuta arvosanaan. Virallinen suoritusmerkintä kuitenkin vaatii kokeen läpäisemisen. Läpipääsyyn riittää 75 % kokeen pisteistä. Kokeeseen voi osallistua vasta, kun on tehnyt tarpeeksi tehtäviä 5 opintopisteen suoritukseen.
Sources: 0/osa0a.md:48-65

## cf-02
Answer: Vite näyttää selaimelle vain ne muuttujat, joiden nimi alkaa etuliitteellä `VITE_`. Muut muuttujat jäävät palvelinpuolelle eivätkä päädy bundleen. Tämä on tarkoituksellinen turvallisuusratkaisu, joka estää salaisuuksia vuotamasta. Nimeä muuttuja muotoon `VITE_BACKEND_URL` ja lue se koodissa `import.meta.env.VITE_BACKEND_URL`. Lisäksi Vite valitsee tiedoston ajotavan mukaan: `npm run dev` lukee tiedostot `.env` ja `.env.development`, `npm run build` tiedostot `.env` ja `.env.production`.
Sources: 7/osa7d.md:307-342

## cf-03
Answer: Kyllä vie. Fly.io ei käytä gitiä, joten `.env` siirtyy palvelimelle ja muuttujien arvot sen mukana. Tietoturvallisempaa on estää siirto: tee projektin juureen tiedosto `.dockerignore`, jonka sisältö on `.env`. Anna silloin tietokannan osoite komennolla `fly secrets set MONGODB_URI='mongodb+srv://...'`. Jos komento unohtuu, tietokannan osoite on tuotannossa `undefined`. Renderissä sama muuttuja asetetaan dashboardista.
Sources: 3/osa3c.md:545-563; 3/osa3d.md:87-113

## cf-04
Answer: Lyhyt voimassaoloaika ei poista pääsyä heti. Se vain rajaa ajan, jonka vääriin käsiin joutunut tai estettävän käyttäjän token toimii. Mitä lyhyempi aika, sitä turvallisempaa, mutta käyttäjän pitää silloin kirjautua useammin. Pääsyn saa poistettua välittömästi palvelinpuolen sessiolla: jokaisesta myönnetystä tokenista talletetaan tieto tietokantaan, ja jokaisen API-pyynnön yhteydessä tarkistetaan, onko oikeus yhä voimassa. Tämän tavan haitat ovat backendin monimutkaistuminen ja pieni suorituskykyhaitta, koska tietokannasta tarkistaminen on hitaampaa kuin tokenista itsestään. Sessiot talletetaankin usein nopeaan avain-arvo-kantaan, esimerkiksi Redisiin.
Sources: 4/osa4d.md:306-312; 5/osa5a.md:636-640

## cf-05
Answer: `getByText` etsii oletuksena elementtiä, jossa on pelkästään annettu teksti eikä mitään muuta. Hae osalla tekstistä lisäoptiolla: `screen.getByText('...', { exact: false })`. Vaihtoehto on `await screen.findByText('...')`. Huomaa, että toisin kuin muut ByText-komennot, `findByText` palauttaa promisen.
Sources: 5/osa5c.md:204-255

## cf-06
Answer: Lisää tiedostoon `playwright.config.js` asetukset `fullyParallel: false` ja `workers: 1`. Oletuksena testit ajetaan rinnakkain, ja yhteinen tietokanta aiheuttaa silloin ongelmia. Kurssin esimerkissä samaan kohtaan on lisätty myös `timeout: 3000`, joka lyhentää odotusaikaa.
Sources: 5/osa5d.md:199-211

## cf-07
Answer: `fetch` ei heitä virhettä automaattisesti, vaikka statuskoodi olisi esimerkiksi 404 tai 500. Virheenkäsittely tehdään itse: tarkista `response.ok`, joka on `true` vain statuskoodeilla 200–299. Jos se on `false`, heitä virhe esimerkiksi näin: `if (!response.ok) { throw new Error('Failed to fetch notes') }`.
Sources: 6/osa6b.md:357-369; 6/osa6d.md:2230-2240

## cf-08
Answer: TanStack Query päivittää oletuksena kyselyt, joiden tila on stale, kun ikkunan fokus vaihtuu. Toiminnon saa pois kyselykohtaisesti asetuksella `refetchOnWindowFocus: false`, esimerkiksi `useQuery({ queryKey: ['notes'], queryFn: getNotes, refetchOnWindowFocus: false })`.
Sources: 6/osa6c.md:417-437

## cf-09
Answer: `npm audit fix` ei oletuksena päivitä kirjastoa, jonka major-versionumero on kasvanut. Siksi kurssin esimerkissä haavoittuvuuksia jäi 104. Major-päivitys voi hajottaa sovelluksen. Kaikki korjaukset tekisi `npm audit fix --force`, mutta kurssin esimerkissä sitä ei uskallettu ajaa: se olisi asentanut uuden `react-scripts`-version, mikä on breaking change ja todennäköisesti hajottaisi kehitysympäristön.
Sources: 7/osa7e.md:361-395

## cf-10
Answer: Merkkijonoa käytettäessä headerin arvon täytyy olla täsmälleen sama. Todellinen arvo on `application/json; charset=utf-8`, joten vertailu epäonnistuu. Käytä regexiä: `.expect('Content-Type', /application\/json/)`. Regexille riittää, että header sisältää merkkijonon.
Sources: 4/osa4b.md:134-152

## cf-11
Answer: Anna kyselylle `fetchPolicy`-arvoksi `no-cache`. Samalla asetuksella välimuistin voi kytkeä pois myös koko sovelluksesta.
Sources: 8/osa8d.md:351

## cf-12
Answer: Ei riitä. Tallennetuilla olioilla ei ole kenttää `address`, joten tyypin `Person` kentälle `address` tarvitaan oma resolveri, joka muodostaa olion: `Person: { address: ({ street, city }) => ({ street, city }) }`. Muille kentille ei tarvitse kirjoittaa omia resolvereita. Kentät `name`, `phone` ja `id` hoituvat oletusresolverilla. Omia resolvereita voi määritellä vain osalle tyypin kentistä ja jättää loput oletusresolverille.
Sources: 8/osa8a.md:509-518; 8/osa8a.md:546-642

## cf-13
Answer: Suoritukseen tarvitaan vähintään 22 tehtävää. Tehtävät palautetaan osan omaan kurssi-instanssiin palautussovelluksessa, ja suoritusmerkintää varten kurssi pitää merkitä siellä suoritetuksi. Merkintää ei voida kirjata, ellet ole ilmoittautunut osaa vastaavaan kurssiin.
Sources: 8/osa8e.md:988-998

## cf-14
Answer: Todennäköinen syy on, että kannassa oli jo dokumentteja, jotka rikkovat yksikäsitteisyysehtoa. Silloin yksikäsitteisyysindeksiä ei muodosteta. Poista päällekkäiset käyttäjät, jotta indeksi muodostuu. Kurssin esimerkissä testi oli lisännyt käyttäjän `root` kahdesti. Duplikaattiavaimen virhe (`E11000 duplicate key error`) kannattaa käsitellä errorHandlerissa ja palauttaa siitä 400.
Sources: 4/osa4c.md:356-399

## cf-15
Answer: Skriptin shell-komennot eivät toimi natiivisti Windowsissa. Käytä PowerShell-muotoa: `"build:ui": "@powershell Remove-Item -Recurse -Force dist && cd ../frontend && npm run build && @powershell Copy-Item dist -Recurse ../backend"`. Jos skripti ei vieläkään toimi, varmista, että terminaalisi on PowerShell eikä esimerkiksi Command Prompt. Git Bashissa tai muussa Linuxia matkivassa terminaalissa Linux-komennot voivat toimia sellaisenaan. Polut riippuvat frontend- ja backend-hakemistojen sijainnista.
Sources: 3/osa3b.md:351-364

## cf-16
Answer: Tyylisäännössä rivinvaihtojen tyypiksi on määritelty `unix`. Kurssi suosittelee Unix-rivinvaihtoja (`\n`) käyttöjärjestelmästä riippumatta, koska ne toimivat useimmissa moderneissa käyttöjärjestelmissä ja helpottavat yhteistyötä. Konfiguroi Visual Studio Code käyttämään Unix-tyyppisiä rivinvaihtoja.
Sources: 3/osa3d.md:280-300

## cf-17
Answer: Local storage voi olla pienimuotoinen turvallisuusriski, jos sovelluksessa on XSS-aukko. Reactilla XSS ei normaalisti ole mahdollinen, koska React sanitoi renderöimänsä sisällön. Varman päälle pelaavan ei kannata tallettaa tokenia local storageen ainakaan silloin, kun tokenin joutuminen vääriin käsiin olisi vakavaa. httpOnly-evästeitä on tarjottu turvallisemmaksi, koska JavaScript ei pääse niihin käsiksi. Niiden toteuttaminen SPA-sovelluksessa ei ole helppoa, koska se vaatisi erillisen kirjautumisnäkymän. Eikä httpOnly-ratkaisu ole vedenpitävä: joidenkin mukaan se on yhtä turvaton kuin local storage. Tärkeintä on ohjelmoida tavoilla, jotka minimoivat XSS-riskin.
Sources: 5/osa5a.md:636-650

## cf-18
Answer: Pollaus (esimerkiksi `pollInterval: 2000`) on yksinkertainen ja tuo muiden käyttäjien lisäykset heti kaikkien selaimiin. Haittoja on kaksi. Se aiheuttaa turhaa verkkoliikennettä. Lisäksi sivu voi välkkyä, koska komponentti renderöidään uudelleen jokaisella kyselyllä ja `result.loading` on hetken tosi, jolloin "loading..." vilahtaa näytöllä. Vaihtoehto on `useMutation`-hookin `refetchQueries: [{ query: ALL_PERSONS }]`. Se tekee kyselyjä vain tarpeen mukaan, mutta muiden käyttäjien tekemät muutokset eivät silloin päivity kaikille.
Sources: 8/osa8b.md:556-619

## cf-19
Answer: Saat. Redux Toolkit käyttää `createSlice`-funktiolla määritellyissä reducereissa Immer-kirjastoa, joka sallii `state`-argumentin mutatoinnin. Immer muodostaa mutatoidusta tilasta uuden, immutablen tilan, joten tilan immutabiliteetti säilyy. Reducer voi myös palauttaa uuden tilan mutatoimatta, mutta mutatointi on usein kätevää monimutkaisen tilan päivittämisessä.
Sources: 6/osa6d.md:1916-1932

## cf-20
Answer: Komponenttia ei pidä koskaan määritellä toisen komponentin sisällä. Tapa on hyödytön ja johtaa usein ongelmiin. Reactin näkökulmasta sisällä määritelty komponentti on jokaisella renderöinnillä uusi komponentti, mikä tekee optimoinnin mahdottomaksi. Määrittele komponentti ulomman komponentin ulkopuolella. Taulukon indeksin käyttö key-attribuuttina poistaa konsolin varoituksen, mutta se on antipattern, ei suositeltavaa ja voi aiheuttaa ongelmia. Käytä yksilöllistä avainta, esimerkiksi `key={note.id}`.
Sources: 1/osa1d.md:1039-1080; 2/osa2a.md:205-234; 2/osa2a.md:319-341

## cf-21
Answer: NOT DOCUMENTED. Materiaali käsittelee vain käyttäjätunnukseen ja salasanaan perustuvaa token-kirjautumista. Googlen tunnuksilla kirjautumista ei mainita.
Sources: 4/osa4d.md:18-22; 8/osa8c.md:486-596; 8/osa8d.md:372-388

## cf-22
Answer: NOT DOCUMENTED. Expressin middlewaret käsitellään, mutta pyyntömäärän rajoittamista ei mainita.
Sources: 3/osa3a.md:802-836; 7/osa7d.md:286-303

## cf-23
Answer: NOT DOCUMENTED. Materiaali käsittelee vain JSON-datan vastaanottoa `express.json()`-parserilla ja staattisten tiedostojen tarjoamista `express.static`-middlewarella, ei tiedostojen lähettämistä palvelimelle.
Sources: 3/osa3a.md:535-539; 3/osa3b.md:237-245

## cf-24
Answer: NOT DOCUMENTED. Sovelluksen kielen vaihtamista tai monikielisyyttä ei käsitellä. Materiaalissa "käännös" tarkoittaa JSX:n kääntämistä JavaScriptiksi.
Sources: 1/osa1a.md:210-232; 5/osa5e.md:658-666

## cf-25
Answer: NOT DOCUMENTED. MongoDB-osuudet käsittelevät Atlasin käyttöä, tietokannan tarkastelua Browse collections -näkymässä ja erillistä testikantaa, mutta eivät varmuuskopiointia tai palautusta.
Sources: 3/osa3c.md:114-175; 3/osa3c.md:618-620; 4/osa4b.md:66-94