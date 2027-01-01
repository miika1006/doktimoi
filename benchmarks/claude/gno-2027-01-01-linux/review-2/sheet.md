# Blind review

## cf-02

**Question:** Lisäsin Viten .env-tiedostoon muuttujan BACKEND_URL, mutta selaimessa se on tyhjä. Miksi?

**Reference:** Selaimelle näkyvän muuttujan nimen pitää alkaa VITE_; muut jäävät tarkoituksella pois bundlesta, etteivät salaisuudet vuoda. Nimeksi siis VITE_BACKEND_URL.

### G-31cdde (review)

> Answer: Selaimelle näkyvien muuttujien nimen täytyy alkaa etuliitteellä VITE_. Ilman etuliitettä muuttuja jää vain palvelinpuolelle eikä päädy bundleen. Tämä on tietoinen turvallisuustoimenpide, joka estää salaisuuksia vuotamasta. Nimeä muuttuja siis VITE_BACKEND_URL ja lue se koodissa muodossa import.meta.env.VITE_BACKEND_URL. Huomaa myös, että npm run dev lukee tiedostot .env ja .env.development, kun taas npm run build lukee tiedostot .env ja .env.production.
> Sources: 7/osa7d.md:307-342

### G-446b41 (review)

> Answer: Selaimelle näkyvien Vite-ympäristömuuttujien nimen täytyy alkaa etuliitteellä `VITE_`. Ilman sitä muuttuja pysyy vain palvelinpuolella eikä päädy bundleen, mikä on tietoinen turvatoimi salaisuuksien vuotamisen estämiseksi. Nimeä siis muuttuja muotoon `VITE_BACKEND_URL` ja lue se koodissa `import.meta.env.VITE_BACKEND_URL`. Kehityspalvelin pitää käynnistää uudelleen, kun ympäristömuuttujia muutetaan. `npm run dev` käyttää tiedostoja `.env` ja `.env.development`, `npm run build` tiedostoja `.env` ja `.env.production`.
> Sources: 7/osa7d.md:307-342; 2/osa2e.md:633-642

### G-e909da (review)

> Answer: Vite näyttää selaimelle vain ne ympäristömuuttujat, joiden nimi alkaa etuliitteellä `VITE_`. Ilman etuliitettä muuttuja jää palvelinpuolelle eikä päädy bundleen. Tämä on tarkoituksellinen turvallisuusratkaisu, joka estää salaisuuksia vuotamasta vahingossa. Nimeä muuttuja siis `VITE_BACKEND_URL` ja lue se koodissa `import.meta.env.VITE_BACKEND_URL`. `npm run dev` käyttää tiedostoja `.env` ja `.env.development`, ja `npm run build` käyttää tiedostoja `.env` ja `.env.production`.
> Sources: 7/osa7d.md:307-342

## cf-03

**Question:** Vie Fly.io myös .env-tiedostoni palvelimelle, vaikka se on .gitignoressa? Miten sen estää ja miten tietokannan osoite annetaan silloin?

**Reference:** Kyllä vie, koska Fly.io ei käytä gitiä. Estä se .dockerignore-tiedostolla, jossa on rivi .env, ja aseta arvo komennolla fly secrets set MONGODB_URI=...

### G-54d2a1 (review)

> Answer: Kyllä. Fly.io ei käytä gitiä, joten myös `.env` menee palvelimelle ja sen arvot välittyvät sinne. Tietoturvallisempaa on estää siirto tekemällä hakemiston juureen tiedosto `.dockerignore`, jonka sisältö on `.env`. Tietokannan osoite annetaan silloin komennolla `fly secrets set MONGODB_URI='mongodb+srv://...'`. Jos tämä unohtuu, tietokannan osoite on tuotannossa `undefined`.
> Sources: 3/osa3c.md:545-559; 3/osa3d.md:77-120 ([tool]-hakutuloksen kappale)

### G-723dcb (review)

> Answer: Kyllä. Koska Fly.io ei käytä gitiä, myös .env-tiedosto menee palvelimelle. Tietoturvallisempaa on tehdä hakemiston juureen tiedosto .dockerignore, jonka sisältö on `.env`. Tietokannan osoite annetaan silloin komennolla `fly secrets set MONGODB_URI='mongodb+srv://...'`.
> Sources: 3/osa3c.md:545-559; 3/osa3d.md:87-93

### G-77b355 (review)

> Answer: Vie. Fly.io ei käytä gitiä, joten `.env`-tiedosto siirtyy palvelimelle ja sen arvot välittyvät sinne. Turvallisempi tapa on luoda hakemiston juureen `.dockerignore`-tiedosto, jonka sisältönä on rivi `.env`. Tietokannan osoite annetaan silloin komennolla `fly secrets set MONGODB_URI='mongodb+srv://...'`. Jos komento unohtuu, tietokannan osoite on tuotannossa `undefined`. Renderissä muuttuja määritellään dashboardista.
> Sources: 3/osa3c.md:545-563; 3/osa3d.md:87-120

## cf-04

**Question:** Käyttäjältä pitää pystyä poistamaan pääsy heti, vaikka hänellä on vielä voimassa oleva kirjautumistoken. Riittääkö lyhyt voimassaoloaika, ja mitä haittaa on toisesta tavasta?

**Reference:** Ei riitä: lyhyt aika vain rajaa käyttöä. Välitön poisto vaatii palvelinpuolen session: tokenit tietokantaan ja tarkistus jokaisella pyynnöllä. Haittana backendin monimutkaisuus ja hieman heikompi suorituskyky.

### G-41c080 (review)

> Answer: Lyhyt voimassaoloaika (esim. `expiresIn: 60*60`) ei poista pääsyä heti. Se vain rajaa tokenin käytön rajalliseen aikaan: mitä lyhyempi aika, sitä turvallisempaa, mutta kirjautuminen pitää tehdä useammin. Vanhentunut token käsitellään virheenä `TokenExpiredError`, johon vastataan 401. Välittömään poistoon tarvitaan palvelinpuolen sessio: jokaisesta myönnetystä tokenista talletetaan tieto tietokantaan ja voimassaolo tarkistetaan jokaisen pyynnön yhteydessä. Tämän haittoina ovat backendiin tuleva lisämonimutkaisuus ja hienoinen suorituskykyvaikutus, koska tietokantatarkistus on hitaampaa kuin tokenista itsestään tarkistettava voimassaolo. Siksi sessiot talletetaan usein esim. Redisiin.
> Sources: 4/osa4d.md:235-312; 5/osa5a.md:636-640

### G-7df113 (review)

> Answer: Lyhyt voimassaoloaika ei poista pääsyä heti. Token toimii silti voimassaoloajan loppuun asti, joskin vain rajallisen ajan. Mitä lyhyempi aika, sitä turvallisempaa, mutta käyttäjän täytyy kirjautua useammin. Välitön poisto onnistuu palvelinpuolen sessiolla: jokaisesta myönnetystä tokenista tallennetaan tieto tietokantaan, ja jokaisessa API-pyynnössä tarkistetaan, onko käyttöoikeus yhä voimassa. Sen haittoja ovat backendin lisääntyvä monimutkaisuus ja pieni suorituskykyhaitta, koska tarkistus tietokannasta on hitaampi kuin tokenista itsestään. Siksi sessiot tallennetaan usein nopeaan avain-arvo-tietokantaan, esimerkiksi Redisiin.
> Sources: 4/osa4d.md:235-243; 4/osa4d.md:306-312; 5/osa5a.md:638-640

### G-f5982b (review)

> Answer: Lyhyt voimassaoloaika ei poista pääsyä heti. Token toimii silti voimassaoloajan loppuun asti, eli vain rajallisen ajan. Mitä lyhyempi aika, sitä turvallisempaa, mutta käyttäjän täytyy kirjautua useammin. Pääsyn saa poistettua välittömästi palvelinpuolen sessiolla: tokenien tiedot tallennetaan tietokantaan, ja käyttöoikeus tarkistetaan jokaisen API-pyynnön yhteydessä. Tämän haittoja ovat backendin monimutkaistuminen ja pieni suorituskykyhaitta, koska tarkistus tietokannasta on hitaampi kuin tokenista itsestään. Siksi sessiot tallennetaan usein esimerkiksi nopeaan Redis-avain-arvo-kantaan.
> Sources: 4/osa4d.md:237-243, 4/osa4d.md:305-311; 5/osa5a.md:638-640

## cf-05

**Question:** React-testi ei löydä getByText-komennolla tekstiä, joka on samassa elementissä muun tekstin perässä. Miten haen osalla tekstistä?

**Reference:** getByText hakee oletuksena elementtiä, jossa on vain annettu teksti. Lisää optio { exact: false }.

### G-00eece (review)

> Answer: `getByText` etsii oletuksena elementtiä, joka sisältää vain annetun tekstin eikä mitään muuta. Jos haluat etsiä elementtiä, joka *sisältää* tekstin, lisää optio `{ exact: false }`, esim. `screen.getByText('Does not work anymore :(', { exact: false })`. Toinen vaihtoehto on `await screen.findByText(...)`.
> Sources: 5/osa5c.md:206-255

### G-5ae58d (review)

> Answer: Anna getByText-komennolle lisävalinta `{ exact: false }`, esimerkiksi `screen.getByText('Does not work anymore :(', { exact: false })`. Toinen tapa on komento findByText. Se palauttaa muista ByText-komennoista poiketen promisen, joten sen kanssa tarvitaan await.
> Sources: 5/osa5c.md:243-257

### G-68bebd (review)

> Answer: Lisää komennolle optio `{ exact: false }`, esimerkiksi `screen.getByText('Does not work anymore :(', { exact: false })`. Toinen vaihtoehto on `await screen.findByText('...')`. Huomaa, että toisin kuin muut ByText-komennot, `findByText` palauttaa promisen.
> Sources: 5/osa5c.md:206; 5/osa5c.md:243-257

## cf-06

**Question:** Playwright-testimme käyttävät samaa tietokantaa ja kaatuilevat satunnaisesti. Mitkä asetukset laitan, että ne ajetaan yksi kerrallaan?

**Reference:** playwright.config.js: fullyParallel: false ja workers: 1. Oletuksena testit ajetaan rinnakkain.

### G-30afdc (review)

> Answer: Lisää tiedostoon `playwright.config.js` asetukset `fullyParallel: false` ja `workers: 1`. Oletuksena testit ajetaan rinnakkain, mikä aiheuttaa ongelmia, kun testit käyttävät yhteistä tietokantaa. Kurssin esimerkissä odotusaika lyhennetään samalla asetuksella `timeout: 3000`.
> Sources: 5/osa5d.md:199-211

### G-944512 (review)

> Answer: Laita tiedostoon `playwright.config.js` asetukset `fullyParallel: false` ja `workers: 1`. Oletuksena testit ajetaan rinnakkain, mikä aiheuttaa ongelmia, kun testit käyttävät yhteistä tietokantaa. Kurssin esimerkissä odotusaika lyhennettiin samalla muutamaan sekuntiin asetuksella `timeout: 3000`.
> Sources: 5/osa5d.md:199-211

### G-f3cfee (review)

> Answer: Lisää tiedostoon playwright.config.js asetukset `fullyParallel: false` ja `workers: 1`. Oletuksena testit ajetaan rinnakkain, ja yhteistä tietokantaa käyttävillä testeillä se aiheuttaa ongelmia. Esimerkissä samaan kohtaan asetetaan myös `timeout: 3000`, mutta se lyhentää vain odotusaikaa.
> Sources: 5/osa5d.md:199-211

## cf-07

**Question:** Haen muistiinpanot fetchillä Zustand-sovelluksessa. Palvelin vastaa 404, mutta catch-lohkoni ei laukea. Miksi?

**Reference:** fetch ei heitä virhettä virhekoodista, vaan virheenkäsittely pitää tehdä itse (tarkista response.ok ja heitä virhe).

### G-751142 (review)

> Answer: `fetch` ei automaattisesti heitä virhettä, vaikka statuskoodi olisi esim. 404, joten virheenkäsittely pitää tehdä itse. Tarkista `response.ok`: se on `true` vain statuskoodeilla 200–299 ja muuten `false`. Heitä tarvittaessa virhe, esim. `if (!response.ok) { throw new Error('Failed to fetch notes') }`. Huomaa myös, että data pitää muuntaa JSONiksi itse komennolla `await response.json()`.
> Sources: 6/osa6b.md:338-377

### G-a4e42c (review)

> Answer: `fetch` ei heitä virhettä automaattisesti, vaikka statuskoodi olisi esimerkiksi 404. Virheenkäsittely tehdään käsin. `response.ok` on `true` vain statuskoodeilla 200–299, joten tarkista se ja heitä virhe itse: `if (!response.ok) { throw new Error('Failed to fetch notes') }`.
> Sources: 6/osa6d.md:2226-2240; 6/osa6b.md:367-369

### G-c6bd06 (review)

> Answer: fetch ei heitä virhettä automaattisesti, vaikka statuskoodi olisi esimerkiksi 404. Virheenkäsittely täytyy tehdä itse. Tarkista `response.ok`, joka on true vain statuskoodeilla 200–299, ja heitä virhe: `if (!response.ok) { throw new Error('Failed to fetch notes') }`.
> Sources: 6/osa6b.md:357-375; 6/osa6d.md:2226-2244

## cf-08

**Question:** TanStack Query hakee datan uudelleen aina, kun palaan selainikkunaan. Mistä se johtuu ja miten sen saa pois?

**Reference:** Se on oletus: stale-tilassa olevat kyselyt päivitetään ikkunan fokuksen vaihtuessa. Pois asetuksella refetchOnWindowFocus: false.

### G-09bbb9 (review)

> Answer: TanStack Queryn oletuksena kyselyt, joiden tila on *stale*, päivitetään, kun window focus vaihtuu. Siksi data haetaan uudelleen, kun palaat välilehdelle. Toiminnon saa pois antamalla kyselylle asetuksen `refetchOnWindowFocus: false`, esim. `useQuery({ queryKey: ['notes'], queryFn: getNotes, refetchOnWindowFocus: false })`.
> Sources: 6/osa6c.md:417-431

### G-6c600d (review)

> Answer: Se on TanStack Queryn oletustoiminta: kyselyt, joiden tila on stale, päivitetään, kun window focus vaihtuu. Toiminnon saa pois antamalla useQuery-kutsulle asetuksen `refetchOnWindowFocus: false`.
> Sources: 6/osa6c.md:417-437

### G-f104e8 (review)

> Answer: TanStack Query päivittää oletuksena vanhentuneet (stale) kyselyt, kun window focus vaihtuu. Ominaisuuden saa pois asettamalla kyselylle `refetchOnWindowFocus: false`, esimerkiksi `useQuery({ queryKey: ['notes'], queryFn: getNotes, refetchOnWindowFocus: false })`.
> Sources: 6/osa6c.md:421-435

## cf-09

**Question:** Ajoin npm audit fix, mutta yli sata haavoittuvuutta jäi. Miksi se ei korjannut niitä, ja mitä riskiä niiden päivittämisessä on?

**Reference:** Se ei oletuksena päivitä kirjastoa, jonka major-versio muuttuisi. Tällainen päivitys (npm audit fix --force) voi rikkoa sovelluksen.

### G-39c574 (review)

> Answer: `npm audit fix` ei oletuksena päivitä kirjastoa, jonka *major*-versionumero on kasvanut. Tällainen päivitys saattaa hajottaa sovelluksen. Kaikki ongelmat, myös rikkovat muutokset, korjaisi `npm audit fix --force`. Kurssin esimerkissä sitä ei uskallettu ajaa, koska se olisi asentanut react-scriptsin uuden version ja todennäköisesti hajottanut kehitysympäristön. Kurssin esimerkissä 120 haavoittuvuudesta jäi jäljelle 104.
> Sources: 7/osa7e.md:335-395

### G-907c59 (review)

> Answer: audit fix ei oletuksena päivitä kirjastoa, jonka major-versionumero on kasvanut, koska sellainen päivitys voi hajottaa sovelluksen. Kaikki ongelmat, myös rikkovat muutokset, korjaa `npm audit fix --force`. Kurssin esimerkissä se olisi asentanut react-scriptsin uuden version, mikä todennäköisesti olisi hajottanut kehitysympäristön. Siksi korjaukset jätettiin myöhemmäksi.
> Sources: 7/osa7e.md:333-395

### G-9bc4db (review)

> Answer: `npm audit fix` ei oletuksena päivitä kirjastoa, jonka major-versionumero on kasvanut. Tällaisen riippuvuuden päivitys voi hajottaa sovelluksen. Päivitykset saa tehtyä komennolla `npm audit fix --force`, mutta sekin voi tuoda rikkovia muutoksia. Kurssin esimerkissä se olisi asentanut react-scriptsin uuden version, mikä todennäköisesti olisi hajottanut kehitysympäristön, joten korjaus jätettiin myöhemmäksi.
> Sources: 7/osa7e.md:369-395

## cf-11

**Question:** Miten kytken Apollo Clientin välimuistin pois vain yhdeltä kyselyltä?

**Reference:** Anna kyselylle fetchPolicy: 'no-cache'. Saman voi tehdä koko sovellukselle.

### G-01d049 (review)

> Answer: Aseta kyselylle `fetchPolicy`-arvoksi `no-cache`. Saman voi tehdä myös koko sovellukselle.
> Sources: 8/osa8d.md:351

### G-2e4324 (review)

> Answer: Anna kyselylle välimuistin käyttöä ohjaavan `fetchPolicy`:n arvoksi `no-cache`. Saman voi tehdä myös koko sovellukselle. Kurssi varoittaa, että välimuistin epäajantasainen data voi aiheuttaa vaikeasti havaittavia bugeja.
> Sources: 8/osa8d.md:351-353

### G-731ab6 (review)

> Answer: Anna kyselyn fetchPolicy-asetukselle arvo `no-cache`. Samalla asetuksella välimuistin voi kytkeä pois myös koko sovelluksesta.
> Sources: 8/osa8d.md:351

## cf-12

**Question:** GraphQL-skeemassani henkilöllä on kenttä address, mutta tallennetuissa olioissa on vain street ja city. Riittääkö Apollon oletusresolveri, ja pitääkö muillekin kentille kirjoittaa omat?

**Reference:** Ei riitä addressille: sille tarvitaan oma resolveri, joka kokoaa kadun ja kaupungin. Muut kentät (name, phone, id) hoitaa yhä oletusresolveri.

### G-c5b3c9 (review)

> Answer: Ei riitä. Oletusresolveri palauttaa olion vastaavan kentän arvon (`root`-parametrin kautta), eikä olioilla ole kenttää `address`. Lisää tyypille `Person` resolveri `address: (root) => ({ street: root.street, city: root.city })`. Muille kentille (`name`, `phone`, `id`) ei tarvitse kirjoittaa omia, vaan oletusresolveri hoitaa ne. Omia resolvereita voi määritellä vain osalle kentistä.
> Sources: 8/osa8a.md:483-571

### G-d0354b (review)

> Answer: Oletusresolveri ei riitä, koska tallennetuilla olioilla ei ole kenttää `address`. Tyypin `Person` kentälle `address` tehdään oma resolveri, joka palauttaa `{ street: root.street, city: root.city }` tai destrukturoi ne: `address: ({ street, city }) => ({ street, city })`. Muille kentille (`name`, `phone`, `id`) omia resolvereita ei tarvita, koska niihin käytetään oletusresolveria.
> Sources: 8/osa8a.md:520-587; 8/osa8a.md:622-640

### G-fdd641 (review)

> Answer: Oletusresolveri ei riitä, koska tallennetuilla olioilla ei ole kenttää address. Tyypin Person kentälle address täytyy lisätä oma resolveri, joka palauttaa `{ street: root.street, city: root.city }` tai destrukturoituna `({ street, city }) => ({ street, city })`. Muille kentille (name, phone, id) ei tarvitse kirjoittaa omia resolvereita, koska niihin käytetään oletusresolveria.
> Sources: 8/osa8a.md:520-569, 8/osa8a.md:569-573, 8/osa8a.md:622-640

## cf-14

**Question:** Lisäsin Mongoose-skeeman username-kenttään unique: true, mutta kantaan menee silti samoja nimiä. Mistä se voi johtua?

**Reference:** Kannassa on todennäköisesti jo kaksoiskappaleita, jolloin indeksiä ei muodosteta. Poista ne, niin indeksi syntyy.

### G-10ea5f (review)

> Answer: `unique: true` ei ole Mongoose-validointi, vaan kokoelmaan luotava yksikäsitteisyysindeksi. Jos tietokannassa on jo ehtoa rikkovia dokumentteja, indeksiä ei muodosteta. Poista duplikaatit, jotta indeksi muodostuu. Rikkomus tulee virheenä `MongoServerError` (E11000 duplicate key error), ei `ValidationError`, joten virheenkäsittelijää pitää laajentaa.
> Sources: 4/osa4c.md:353-395

### G-78c748 (review)

> Answer: `unique: true` luo yksikäsitteisyysindeksin, mutta indeksiä ei muodosteta, jos tietokannassa on jo dokumentteja, jotka rikkovat yksikäsitteisyysehtoa. Poista ensin kaksoiskappaleet (esimerkiksi testin kahteen kertaan lisäämä `root`), niin indeksi muodostuu. Mongoosen validaatiot eivät myöskään huomaa indeksin rikkoutumista. Silloin syntyy `ValidationError`in sijaan `MongoServerError` ('E11000 duplicate key error'), joka on käsiteltävä virheenkäsittelijässä erikseen.
> Sources: 4/osa4c.md:356-398

### G-c172cc (review)

> Answer: `unique: true` ei ole Mongoosen validointi. Se luo tietokantaan yksikäsitteisyyden takaavan indeksin. Jos kannassa on jo dokumentteja, jotka rikkovat ehdon, indeksiä ei muodosteta. Poista ensin olemassa olevat duplikaatit, esimerkiksi testin kahdesti lisäämät root-käyttäjät, jotta indeksi muodostuu.
> Sources: 4/osa4c.md:353-379

## cf-15

**Question:** Projektin build:ui-skripti kopioi frontendin backendiin, mutta Windows-koneellani se ei toimi. Mitä teen?

**Reference:** Käytä PowerShell-versiota skriptistä (Remove-Item, Copy-Item). Tarkista, että terminaali on PowerShell eikä Command Prompt; Git Bashissa Linux-komennot voivat toimia.

### G-c89bcb (review)

> Answer: Komennot `rm` ja `cp` eivät toimi Windowsissa natiivisti, koska PowerShell käyttää eri komentoja. Käytä skriptiä `"build:ui": "@powershell Remove-Item -Recurse -Force dist && cd ../frontend && npm run build && @powershell Copy-Item dist -Recurse ../backend"`. Tarkista myös, että terminaalisi on PowerShell eikä esimerkiksi Command Prompt. Git Bashissa tai muussa Linuxia matkivassa ympäristössä Linux-komennot voivat toimia sellaisenaan. Polut riippuvat frontendin ja backendin hakemistojen sijainnista.
> Sources: 3/osa3b.md:353-362

### G-e1cfd6 (review)

> Answer: build:ui käyttää shell-komentoja, jotka eivät toimi natiivisti Windowsin PowerShellissä. Käytä skriptiä `"build:ui": "@powershell Remove-Item -Recurse -Force dist && cd ../frontend && npm run build && @powershell Copy-Item dist -Recurse ../backend"`. Jos se ei toimi, tarkista, että kehitysympäristön terminaali on PowerShell eikä esimerkiksi Command Prompt. Git Bashilla tai muulla Linuxia matkivalla terminaalilla Linuxin kaltaiset komennot saattavat toimia sellaisenaan.
> Sources: 3/osa3b.md:353-362

### G-f3d7df (review)

> Answer: Skriptin shell-komennot eivät toimi natiivisti Windowsilla, koska PowerShell käyttää eri komentoja. Käytä muotoa `"build:ui": "@powershell Remove-Item -Recurse -Force dist && cd ../frontend && npm run build && @powershell Copy-Item dist -Recurse ../backend"`. Jos se ei toimi, tarkista, että terminaalisi on PowerShell eikä esim. Command Prompt. Git Bashilla tai muulla Linuxia matkivalla ympäristöllä Linux-komennot voivat toimia.
> Sources: 3/osa3b.md:337-361

## cf-16

**Question:** ESLint valittaa Windowsissa rivinvaihdoista: Expected linebreaks to be LF but found CRLF. Mitä kurssi neuvoo?

**Reference:** Tyylisääntö vaatii Unix-rivinvaihdot. Aseta VS Code käyttämään niitä (LF) käyttöjärjestelmästä riippumatta.

### G-14f3ad (review)

> Answer: Kurssi suosittelee Unix-tyyppisiä rivinvaihtoja (`\n`) käyttöjärjestelmästä riippumatta, koska tyylisäännössä rivinvaihtojen tyypiksi on määritelty `unix`. Konfiguroi Visual Studio Code käyttämään Unix-tyyppisiä rivinvaihtoja. Materiaali linkittää tähän ohjeen.
> Sources: 3/osa3d.md:280-300

### G-2549d3 (review)

> Answer: Tyylisäännössä rivinvaihtojen tyypiksi on määritelty unix (`linebreak-style: ['error', 'unix']`). Unix-tyyppisiä rivinvaihtoja (\n) suositellaan käyttöjärjestelmästä riippumatta, joten Visual Studio Code kannattaa konfiguroida käyttämään niitä.
> Sources: 3/osa3d.md:280-300

### G-6b5d7d (review)

> Answer: Säännössä `linebreak-style` on määritelty `unix`, ja kurssi suosittelee Unix-rivinvaihtoja (`\n`) käyttöjärjestelmästä riippumatta. Konfiguroi Visual Studio Code käyttämään Unix-tyyppisiä rivinvaihtoja (materiaalissa on linkki ohjeeseen).
> Sources: 3/osa3d.md:284-300

## cf-17

**Question:** Kannattaako kirjautumistoken tallettaa local storageen, ja ovatko httpOnly-evästeet varmasti turvallisempi vaihtoehto?

**Reference:** Pieni riski, jos sovelluksessa on XSS-aukko; älä käytä, jos tokenin vuotaminen olisi vakavaa. httpOnly-evästekään ei ole vedenpitävä, ja se on SPA:ssa hankalampi. Tärkeintä on estää XSS.

### G-268267 (review)

> Answer: Local storageen tallentaminen voi olla pienimuotoinen riski, jos sovelluksessa on XSS-aukko. Tavallisessa React-koodissa XSS:n ei pitäisi olla mahdollinen, koska React sanitoi renderöimänsä sisällön. Jos haluaa pelata varman päälle, tokenia ei kannata tallettaa local storageen, ainakaan jos sen joutuminen vääriin käsiin olisi vakavaa. httpOnly-evästeitä on tarjottu turvallisemmaksi, koska JavaScript ei pääse niihin käsiksi. Niitä on kuitenkin vaikea käyttää SPA-sovelluksissa, koska ne vaatisivat erillisen kirjautumisnäkymän. Ne eivät myöskään ole vedenpitäviä, ja joidenkin mukaan ne ovat yhtä "turvattomia" kuin local storage. Tärkeintä on ohjelmoida tavoilla, jotka minimoivat XSS-riskit.
> Sources: 5/osa5a.md:636-648

### G-28303f (review)

> Answer: Local storage voi olla pienimuotoinen riski, jos sovelluksessa on XSS-aukko. Reactilla XSS ei normaalisti onnistu, koska React sanitoi renderöimänsä sisällön. Varman päälle pelatessa tokenia ei kannata tallettaa local storageen ainakaan silloin, kun tokenin vuotamisella olisi traagisia seurauksia. httpOnly-evästeitä on tarjottu turvallisemmaksi, koska JavaScript ei pääse niihin käsiksi. Ne ovat kuitenkin hankalia SPA-sovelluksissa, koska ne vaatisivat erillisen kirjautumisnäkymän. Ne eivät myöskään ole vedenpitäviä, ja joidenkin mukaan ne ovat yhtä "turvattomia" kuin local storage. Tärkeintä on ohjelmoida tavoilla, jotka minimoivat XSS-riskit.
> Sources: 5/osa5a.md:642-648

### G-4323e6 (review)

> Answer: Local storage voi olla pienimuotoinen turvallisuusriski, jos sovelluksessa on XSS-aukko. Reactissa tämä ei "normaalisti" ole mahdollista, koska React sanitoi renderöimänsä sisällön. Jos tokenin joutuminen vääriin käsiin olisi vakavaa, sitä ei kannata tallettaa local storageen. HttpOnly-evästeitä on tarjottu turvallisemmaksi, koska JavaScript ei pääse niihin käsiksi. Niiden toteuttaminen SPA-sovelluksessa ei kuitenkaan ole helppoa, koska se vaatisi erillisen kirjautumisnäkymän. Ne eivät myöskään ole vedenpitäviä, ja joidenkin mukaan ne ovat yhtä "turvattomia" kuin local storage. Tärkeintä on ohjelmoida tavoilla, jotka minimoivat XSS-riskit.
> Sources: 5/osa5a.md:636-648

## cf-18

**Question:** Lisäsin GraphQL-mutaatiolla uuden henkilön, mutta lista ei päivity ennen sivun lataamista. Työkaveri ehdotti pollausta – mitä haittoja siinä on?

**Reference:** Apollo ei päivitä välimuistia itse. Pollaus (pollInterval) tuo kaikkien lisäykset näkyviin, mutta aiheuttaa turhaa verkkoliikennettä ja sivu voi välkkyä. Vaihtoehto on refetchQueries.

### G-04b0d2 (review)

> Answer: Lista ei päivity, koska Apollo Client ei päivitä välimuistia automaattisesti. Pollaus (esim. `pollInterval: 2000`) on yksinkertainen, ja uudet henkilöt näkyvät kaikille käyttäjille. Haittoja on kaksi: pollaus aiheuttaa turhaa verkkoliikennettä, ja sivu voi välkkyä, koska komponentti renderöidään jokaisen kyselyn yhteydessä ja `loading...` vilahtaa. Vaihtoehtoja ovat mutaation `refetchQueries` (joka suorittaa aina myös kyselyn) ja oma `update`-callback.
> Sources: 8/osa8b.md:554-587; 8/osa8d.md:301-349

### G-656fd5 (review)

> Answer: Pollaus (esim. `pollInterval: 2000`) on yksinkertainen, ja uudet henkilöt näkyvät heti kaikille käyttäjille. Haittoja on kaksi. Se aiheuttaa turhaa verkkoliikennettä. Lisäksi sivu voi välkkyä, koska komponentti renderöidään jokaisella kyselyllä uudelleen ja result.loading on hetken tosi, jolloin loading...-teksti vilahtaa. Vaihtoehto on useMutationin `refetchQueries`. Se tekee kyselyjä vain tarvittaessa, mutta muiden käyttäjien muutokset eivät silloin siirry kaikille.
> Sources: 8/osa8b.md:558-590, 8/osa8b.md:619

### G-6c68bb (review)

> Answer: Pollauksen haittoja ovat turha verkkoliikenne ja sivun mahdollinen välkkyminen. Komponentti renderöidään jokaisen kyselyn päivityksen yhteydessä uudelleen, ja `result.loading` on hetken tosi, jolloin ruudulla vilahtaa "loading...". Hyvänä puolena se on yksinkertainen, ja muiden käyttäjien lisäykset näkyvät kaikille heti. Vaihtoehto on mutaation `refetchQueries: [{ query: ALL_PERSONS }]`. Silloin liikennettä syntyy vain tarpeeseen, mutta muiden käyttäjien muutokset eivät siirry kaikille.
> Sources: 8/osa8b.md:556-619

## cf-19

**Question:** Saanko createSlice-reducerissa kutsua state.push(...), vaikka Reduxin tilaa ei saa muuttaa?

**Reference:** Saat, createSlicella määritellyssä reducerissa: Immer tekee muutoksesta uuden muuttumattoman tilan. Vaihtoehtoisesti voi palauttaa uuden tilan.

### G-33be87 (review)

> Answer: Saat. Redux Toolkit käyttää `createSlice`lla määritellyissä reducereissa Immer-kirjastoa, joka sallii `state`-argumentin mutatoinnin reducerin sisällä. Immer muodostaa mutatoidusta tilasta uuden, immutablen tilan, joten tilamuutosten immutabiliteetti säilyy. Tilaa voi myös päivittää mutatoimatta palauttamalla uuden tilan. Mutatointi on usein hyödyllistä etenkin monimutkaisen tilan päivittämisessä.
> Sources: 6/osa6d.md:1916-1932

### G-5315e0 (review)

> Answer: Saa. Redux Toolkit käyttää `createSlice`-reducereissa Immer-kirjastoa, joka sallii `state`-argumentin mutatoinnin. Immer muodostaa mutatoidun tilan perusteella uuden, immutablen tilan. Tilan voi myös palauttaa "mutatoimatta" uutena tilana.
> Sources: 6/osa6d.md:1865-1932

### G-6ee5a5 (review)

> Answer: Saat. createSlicellä määritellyissä reducereissa Redux Toolkit käyttää Immer-kirjastoa. Immer sallii state-argumentin mutatoinnin ja muodostaa siitä uuden immutablen tilan, joten tilamuutosten immutabiliteetti säilyy.
> Sources: 6/osa6d.md:1916-1930

## cf-20

**Question:** Miksi komponentin määrittely toisen komponentin sisällä on huono idea, ja voinko käyttää taulukon indeksiä key-attribuuttina?

**Reference:** Sisällä määritelty komponentti on Reactille joka renderöinnissä uusi, joten optimointi ei onnistu ja syntyy ongelmia. Indeksi avaimena poistaa varoituksen, mutta sitä ei suositella, koska se voi aiheuttaa ongelmia.

### G-4d19e2 (review)

> Answer: Toisen komponentin sisällä määritelty komponentti on Reactin näkökulmasta jokaisella renderöinnillä uusi komponentti. Tämä tekee optimoinnin mahdottomaksi ja johtaa usein ongelmiin, joten komponentti määritellään toisen komponentin ulkopuolella. Taulukon indeksi (`notes.map((note, i) => <li key={i}>…`) poistaa kyllä konsolin varoituksen, mutta sitä ei suositella, koska se voi aiheuttaa ongelmia. Avaimena käytetään esimerkiksi id:tä.
> Sources: 1/osa1d.md:1039-1080; 2/osa2a.md:319-341

### G-5c04f7 (review)

> Answer: Toisen komponentin sisällä määritelty komponentti on Reactin näkökulmasta jokaisella renderöinnillä uusi komponentti. Tämä tekee optimoinnin Reactille mahdottomaksi, ja tapa on hyödytön ja johtaa usein ongelmiin. Määrittele komponentti siksi aina toisen komponentin ulkopuolella. Taulukon indeksi (`key={i}`) saa konsolin varoituksen katoamaan, mutta se ei ole suositeltavaa ja voi aiheuttaa ongelmia, koska se on antipattern. Käytä avaimena esimerkiksi `note.id`:tä.
> Sources: 1/osa1d.md:1039-1078; 2/osa2a.md:320-341

### G-8201d6 (review)

> Answer: Toisen komponentin sisällä määritelty komponentti on Reactille jokaisella renderöinnillä uusi komponentti. Tämä tekee optimoinnista mahdotonta ja johtaa usein ongelmiin, joten komponentti määritellään ulkopuolella. Taulukon indeksin (`map((note, i) => <li key={i}>…)`) käyttö avaimena poistaa varoituksen, mutta se ei ole suositeltavaa ja voi aiheuttaa ongelmia. Käytä esim. `note.id`.
> Sources: 1/osa1d.md:1039-1077; 2/osa2a.md:319-341

## ep-01

**Question:** Milloin maaseudun yritystuen loppumaksuhakemus on viimeistään jätettävä, ja mitä samalla on tallennettava Hyrrään?

**Reference:** Neljän kuukauden kuluessa tukipäätöksessä hankkeelle määritetystä loppupäivästä; samalla tallennetaan seurantatiedot.

### G-8c417f (review)

> Answer: Loppumaksuhakemus on jätettävä neljän kuukauden kuluessa hankkeen toteuttamisen loppupäivästä, joka näkyy tukipäätöksestä. Samalla on tallennettava Hyrrään seurantatiedot.
> Sources: Maaseudun yritystuen maksatuksen hakeminen - ohje tuensaajille.pdf:page:4:1-5

### G-f38735 (review)

> Answer: Loppumaksuhakemus on toimitettava neljän kuukauden kuluessa siitä päivästä, joka tukipäätöksessä on määritetty hankkeen toteuttamisen loppupäiväksi. Loppumaksuhakemuksen yhteydessä Hyrrään on tallennettava seurantatiedot.
> Sources: Maaseudun yritystuen maksatuksen hakeminen - ohje tuensaajille.pdf:page:4:1-5

## ep-02

**Question:** Paljonko perustamistuesta voi saada ensimmäisessä maksuerässä, ja mitä uudelta yritykseltä vaaditaan ennen sitä?

**Reference:** Enintään kolmasosa. Yrityksen on oltava perustettu ja merkitty kaupparekisteriin, arvonlisäverovelvollisten rekisteriin ja ennakkoperintärekisteriin.

### G-61b6ec (review)

> Answer: Ensimmäinen erä voi olla enintään kolmasosa myönnetystä tuesta. Uudelle yritykselle ensimmäinen erä voidaan maksaa, kun yritys on perustettu ja merkitty säännösten mukaisesti kaupparekisteriin, arvonlisäverovelvollisten rekisteriin ja ennakkoperintärekisteriin. Toinen erä voidaan maksaa, kun vähintään puolet toimenpiteistä on toteutettu, ja viimeinen erä, kun kaikki toimenpiteet on toteutettu. Maksueriä on kaksi tai kolme.
> Sources: Maaseudun yritystuen maksatuksen hakeminen - ohje tuensaajille.pdf:page:3:33-54

### G-9f074e (review)

> Answer: Ensimmäinen erä voi olla enintään kolmasosa myönnetystä tuesta. Uudelle yritykselle ensimmäinen erä maksetaan vasta, kun yritys on perustettu ja merkitty säännösten mukaisesti kaupparekisteriin, arvonlisäverovelvollisten rekisteriin ja ennakkoperintärekisteriin. Toinen erä maksetaan, kun vähintään puolet toimenpiteistä on tehty. Kolmas erä (tai toinen, jos se on viimeinen) maksetaan, kun kaikki toimenpiteet on tehty. Maksueriä on kaksi tai kolme.
> Sources: Maaseudun yritystuen maksatuksen hakeminen - ohje tuensaajille.pdf:page:3:33-54

## ep-05

**Question:** Voiko Jyväskylän rajatulla kaupunkialueella toimiva yritys saada maaseutuohjelman yritystukea?

**Reference:** Ei yleensä. Poikkeuksena maatilat ja maataloustuotteiden jalostusta ja kaupanpitämistä harjoittavat yritykset; lisäksi Killerin raviradan alue on kokonaan tukikelpoinen.

### G-3d783c (review)

> Answer: Pääsääntöisesti ei. Maaseutuohjelman yritystukea ei myönnetä yrityksille, jotka sijaitsevat Jyväskylän rajatun alueen sisällä (raja kulkee ulomman kaupunkialueen ulkoreunalla). Poikkeuksia on kaksi: maatilat sekä maataloustuotteiden jalostusta ja kaupanpitämistä harjoittavat yritykset ovat tukikelpoisia tälläkin alueella. Lisäksi Killerin raviradan alue on kokonaan tukikelpoinen. Rajaus on sama kuin JyväsRiihi ry:llä.
> Sources: KS YRITYSRAHOITUKSEN SUUNTAAMINEN 2021 ja 2022_ (1).pdf:page:3:37-49

### G-8c4da8 (review)

> Answer: Pääsääntöisesti ei. Maaseutuohjelman yritystukea ei myönnetä yrityksille, jotka sijaitsevat Jyväskylän rajatulla alueella (raja kulkee ulomman kaupunkialueen ulkoreunalla). Poikkeuksia on kaksi: maatilat sekä maataloustuotteiden jalostusta ja kaupanpitämistä harjoittavat yritykset ovat tukikelpoisia myös tällä alueella, ja Killerin raviradan alue on otettu kokonaan tukikelpoiseksi. Rajaus on sama kuin Leader-ryhmä JyväsRiihi ry:llä.
> Sources: KS YRITYSRAHOITUKSEN SUUNTAAMINEN 2021 ja 2022_ (1).pdf:page:3:37-49

## ep-11

**Question:** Milloin Tavastilantien puhdistuksen loppuraportti on toimitettava ja kenelle?

**Reference:** Kolmen kuukauden kuluessa töiden päättymisestä Kaakkois-Suomen ELY-keskukselle ja Kotkan kaupungille.

### G-d5731a (review)

> Answer: Loppuraportti on toimitettava kolmen kuukauden kuluessa puhdistustoimien päättymisestä Kaakkois-Suomen ELY-keskukselle ja Kotkan kaupungille. Raporttiin kuuluu selvitys jäännöspitoisuuksista ja arvio niiden riskeistä sekä tarvittaessa ehdotus jälkitarkkailusta.
> Sources: PIMA-Päätös_Tavastilantie 385.pdf:page:6:39-42, 51-54

### G-f4a013 (review)

> Answer: Loppuraportti on tehtävä työn päätyttyä ja toimitettava Kaakkois-Suomen ELY-keskukselle ja Kotkan kaupungille kolmen kuukauden kuluessa puhdistustoimenpiteiden päättymisestä. Raporttiin on sisällytettävä selvitys jäännöspitoisuuksista, arvio maaperään jääneiden aineiden ympäristö- ja terveysriskeistä ja puhdistustarpeesta sekä tarvittaessa ehdotus jälkitarkkailusta.
> Sources: PIMA-Päätös_Tavastilantie 385.pdf:page:6:39-54

## ep-12

**Question:** Saako fysioterapeutin työluvan Pohjois-Karjalassa puoltaa ilman työvoiman saatavuusselvitystä?

**Reference:** Ei: sosiaali- ja terveysalan nimikkeet on hyväksytty fysioterapeuttia lukuun ottamatta, joten paikka on ilmoitettava TE-palvelujen sivuilla vähintään kahdeksi viikoksi.

### G-9a0c7c (review)

> Answer: Ei saa. Pohjois-Karjalan linjaus kattaa sosiaali- ja terveysalan kaikki ammattinimikkeet, mutta fysioterapeutti (3255) on nimenomaan rajattu pois. Fysioterapeutin tehtävää varten työnantajan on siis julkaistava avoin työpaikka TE-toimiston sivuilla vähintään kahdeksi viikoksi työvoiman saatavuuden selvittämiseksi.
> Sources: Pohjois-Karjala_alueellinen_tyolupalinjaus_kesakuu_2021.pdf:page:1:37-43; page:2:1-47

### G-d35404 (review)

> Answer: Ei saa. Pohjois-Karjalan linjauksessa sosiaali- ja terveysalan kaikkia ammattinimikkeitä voi puoltaa ilman saatavuusselvitystä, mutta 3255 fysioterapeutti on rajattu tästä nimenomaisesti pois.
> Sources: Pohjois-Karjala_alueellinen_tyolupalinjaus_kesakuu_2021.pdf:page:1:20-43; page:2:1-36

## ep-14

**Question:** Pitääkö palveluntuottajan kertoa Etelä-Savon ELY-keskukselle, jos valmennukseen osallistuvalla on koronatartunta?

**Reference:** Ei, tartuntaa ei saa ilmoittaa. Karanteenissa olevien määrä ilmoitetaan ilman nimiä.

### G-6a2210 (review)

> Answer: Ei saa kertoa. Henkilön koronavirustartunta on terveystieto, jota ei saa ilmoittaa missään tilanteessa. ELY-keskukselle ja TE-toimistolle ilmoitetaan sen sijaan, jos palveluun osallistuvia on karanteenissa: ilmoitetaan henkilökohtaistamisten määrä ilman nimitietoja. Tieto karanteenista ilman lisätietoja ei ole terveystieto, mutta se on tietosuojalainsäädännön alainen henkilötieto.
> Sources: Ohje koulutuksenjärjestäjille ja palveluntuottajille 6.11.2020 Etelä-Savo.pdf:page:1:22-37

### G-e805a9 (review)

> Answer: Ei saa kertoa. Henkilön koronavirustartunta on terveystieto, jota ei saa ilmoittaa missään tilanteessa. ELY-keskukselle ja TE-toimistolle ilmoitetaan vain tietyt asiat:
> - karanteenissa olevien osallistujien henkilökohtaistamisten määrä ilman nimitietoja
> - palvelua tuottavien henkilöiden karanteeni, jos se vaikuttaa palvelun toteuttamiseen
> - tilojen käyttökielto
> 
> Pelkkä tieto karanteenista ilman syytä ei ole terveystieto.
> Sources: Ohje koulutuksenjärjestäjille ja palveluntuottajille 6.11.2020 Etelä-Savo.pdf:page:1:8-46

## ep-15

**Question:** Tarvitseeko Jarmo Toikka Ky:n käsittelykeskuksen muutos YVA-menettelyn?

**Reference:** Ei hankeluettelon eikä yksittäistapauksen harkinnan (YVA-laki 3 § 2 mom.) perusteella.

### G-49135d (value_missing)

> Answer: Ei tarvitse. Kaakkois-Suomen ELY-keskus päätti YVA-lain 13 §:n perusteella, että käsittelykeskuksen laajennus ei edellytä YVA-menettelyä. Laajennus ei myöskään edellytä menettelyä hankeluettelon perusteella. Hankkeesta vastaavan on silti YVA-lain 31 §:n mukaan oltava riittävästi selvillä hankkeen ympäristövaikutuksista.
> Sources: PÄÄTÖS YVA_MENETTELYN SOVELTAMISESTA_JToikka Ky02062021.pdf:page:12:44-49; page:13:42-49

### G-62ad1e (value_missing)

> Answer: Ei tarvitse. Kaakkois-Suomen ELY-keskus päätti YVA-lain 13 §:n perusteella, ettei käsittelykeskuksen laajennus edellytä YVA-menettelyä, eikä muutos edellytä sitä myöskään YVA-lain hankeluettelon perusteella. Hankkeesta vastaavan on kuitenkin YVA-lain 31 §:n mukaan oltava riittävästi selvillä hankkeen ympäristövaikutuksista.
> Sources: PÄÄTÖS YVA_MENETTELYN SOVELTAMISESTA_JToikka Ky02062021.pdf:page:12:44-49; page:13:42-49

## wf-02

**Question:** Miten kokemusosaajan sopimus irtisanotaan, ja milloin sen voi purkaa heti?

**Reference:** Kumpikin voi irtisanoa kirjallisesti päättymään kuukauden kuluessa. Tilaaja voi purkaa heti, jos osaaja on toiminut vastoin toimintaperiaatteita eikä rikkomus ole vähäinen. Kertaluonteinen päättyy itsestään.

### G-6a36b7 (review)

> Answer: Kertaluonteisen tehtävän sopimus päättyy ilman erillisiä toimia sovitun tapahtuman jälkeen. Muuten kumpikin osapuoli voi vapaasti irtisanoa sopimuksen ilmoittamalla siitä toiselle kirjallisesti, ja sopimus päättyy yhden kuukauden kuluessa. Tilaaja voi purkaa sopimuksen päättymään heti, jos kokemusosaaja on toiminut tilaajan toimintaperiaatteiden vastaisesti eikä rikkomusta voida pitää vähäisenä. Lisäksi asiakas tai potilas voi milloin tahansa perua kokemusosaajan osallistumisen omaan palveluunsa, jolloin osallistuminen ja palkkion maksu päättyvät.
> Sources: Kokemusosaajan toimeksiantosopimus.docx:38-53

### G-84a335 (review)

> Answer: Kertaluonteisen tehtävän sopimus päättyy ilman erillisiä toimia sovitun tapahtuman jälkeen. Muuten kumpikin osapuoli voi vapaasti irtisanoa sopimuksen päättymään yhden kuukauden kuluessa ilmoittamalla siitä toiselle kirjallisesti. Tilaaja voi purkaa sopimuksen päättymään heti, jos kokemusosaaja on toiminut vastoin tilaajan toimintaperiaatteita eikä rikkomusta voi pitää vähäisenä. Lisäksi asiakas tai potilas voi milloin tahansa perua kokemusosaajan osallistumisen omaan palveluunsa. Silloin osallistuminen ja palkkion maksu päättyvät.
> Sources: Kokemusosaajan toimeksiantosopimus.docx:38-53

## wf-11

**Question:** Saako palveluntoimittaja periä laskutuslisää JYSE 2025 -ehdoilla, ja missä ajassa virheestä on reklamoitava?

**Reference:** Ei saa. Virheestä on ilmoitettava kohtuullisessa ajassa sen havaitsemisesta; tarkempi aika vain erikseen sovittuna.

### G-511349 (review)

> Answer: Ei saa. JYSE 2025 PALVELUT -ehtojen mukaan toimittaja ei saa periä pientoimitus- tai laskutuslisiä, vaan kulut on sisällytettävä palvelun hintaan. Virheestä on ilmoitettava toimittajalle kohtuullisessa ajassa siitä, kun virhe havaitaan. Tarkempaa aikaa ehdoissa ei ole, mutta osapuolet voivat sopia tarkemmista reklamaatioajoista erikseen.
> Sources: JYSE 2025 palvelut.docx:200-202, 214-216

### G-ddd32c (review)

> Answer: Ei saa, JYSE 2025 -ehdoilla toimittaja ei saa periä pientoimitus- tai laskutuslisiä. Pientoimitusten kulut pitää sisällyttää palvelun hintaan. Virheestä on ilmoitettava kohtuullisessa ajassa sen havaitsemisesta, eikä ehdoissa ole tarkempaa aikamäärettä. Jos osapuolet haluavat tarkemmat reklamaatioajat, niistä on sovittava erikseen.
> Sources: JYSE 2025 palvelut.docx:200-202; JYSE 2025 palvelut.docx:214-216

## wf-12

**Question:** Mitä tilaaja voi tehdä, jos alihankkija joutuu pakotelistalle kesken sopimuksen eikä sitä voi vaihtaa?

**Reference:** Irtisanoa hankintasopimuksen päättymään välittömästi. (Kuuden kuukauden irtisanomisaika koskee toista tilannetta: korvaavaa hyväksyttävää alihankkijaa ei esitetä kohtuullisessa ajassa.)

### G-1f016a (review)

> Answer: Tilaaja voi vaatia toimittajaa vaihtamaan alihankkijan, jos alihankkijaan kohdistuu pakote, poissulkemisperuste tai Suomen viranomaisen varojen jäädyttämispäätös. Tämä pätee, vaikka peruste olisi syntynyt vasta sopimussuhteen alkamisen jälkeen. Jos alihankkijaa ei voi vaihtaa, tilaaja saa irtisanoa hankintasopimuksen päättymään välittömästi.
> Sources: JYSE 2025 palvelut.docx:288-296 (kohta 3.7)

### G-2eb98e (review)

> Answer: Tilaajan vaatimuksesta toimittajan on vaihdettava alihankkija, jos siihen kohdistuu pakote. Sama koskee pakollista tai harkinnanvaraista poissulkemisperustetta tai varojen jäädyttämispäätöstä. Velvollisuus on voimassa, vaikka peruste olisi syntynyt vasta sopimussuhteen alettua. Jos vaihtaminen ei ole mahdollista, tilaaja voi irtisanoa hankintasopimuksen päättymään välittömästi.
> Sources: JYSE 2025 palvelut.docx:292

## wf-14

**Question:** Mitkä kalat vapaa-ajankalastajan pitäisi ilmoittaa asetusmuistion mukaan, ja koskeeko se harjusta sisävesissä?

**Reference:** Lohi, järvilohi, taimen, ankerias, nieriä Vuoksen vesistössä ja harjus meressä sekä kyttyrälohi. Harjus vain merestä.

### G-7ed40a (review)

> Answer: Ilmoitettavat lajit koko Suomessa ovat lohi, järvilohi, taimen, ankerias ja kyttyrälohi, lukuun ottamatta asetuksen 4 §:n aluerajausta. Nieriä ilmoitetaan Kuolimossa, Saimaalla ja muualla Vuoksen vesistössä. Harjus on ilmoitettava laji vain meressä, joten sisävesien harjusta ei tarvitse ilmoittaa. Ilmoitusvelvollisuus koskee myös vapautettuja kaloja. Ilmoitus on tehtävä 14 vuorokauden kuluessa, ja velvollisuus koskee 16 vuotta täyttäneitä.
> Sources: Asetusmuistio vapaa-ajankalastuksen saalisilmoitus.docx:34, 38-46, 48-58

### G-ffee90 (review)

> Answer: Koko Suomessa ilmoitettaisiin lohi, järvilohi, taimen, ankerias ja kyttyrälohi, lukuun ottamatta asetuksen 4 §:n aluerajausta. Nieriä ilmoitettaisiin Kuolimossa, Saimaalla ja muualla Vuoksen vesistössä. Harjus olisi ilmoitettava laji vain meressä, joten sisävesien harjusta se ei koske. Velvollisuus koskee 16 vuotta täyttäneitä ja myös vapautettuja kaloja. Ilmoitus tehtäisiin 14 vuorokauden kuluessa.
> Sources: Asetusmuistio vapaa-ajankalastuksen saalisilmoitus.docx:34; Asetusmuistio vapaa-ajankalastuksen saalisilmoitus.docx:38-58

## wf-18

**Question:** Kuinka pitkäksi aikaa sivutoimilupa myönnetään Pirkanmaan sairaanhoitopiirissä, vaikka tehtävä olisi jatkuva?

**Reference:** Aina määräaikaisena, enintään viideksi vuodeksi kerrallaan.

### G-049e48 (review)

> Answer: Sivutoimi-ilmoitus tai -lupa on aina määräaikainen, myös jatkuvassa tehtävässä. Se myönnetään enintään viideksi vuodeksi kerrallaan.
> Sources: Sivutoimi-ilmoitus.docx:14-20

### G-466429 (review)

> Answer: Sivutoimi-ilmoitus tai -lupa on aina määräaikainen ja myönnetään enintään viideksi vuodeksi kerrallaan, myös silloin kun tehtävä on jatkuva.
> Sources: Sivutoimi-ilmoitus.docx:8-48

## wf-20

**Question:** Paljonko aikaa toimeentulotuen hakijalle annetaan halvemman asunnon hankkimiseen, ja mitä sen jälkeen tapahtuu, jos hän ei ota tarjottua asuntoa?

**Reference:** Kolme kuukautta; sen jälkeen tarjotusta halvemmasta asunnosta kieltäytyminen johtaa tuen kohtuullistamiseen, eli asumismenot hyväksytään normin mukaisina. Poikkeuksena laissa määritellyt erityiset perusteet.

### G-410506 (value_missing)

> Answer: Esityksen mukaan hakijalle annetaan kolmen kuukauden ehdoton määräaika edullisemman asunnon hankkimiseen. Sen ajan Kela ottaa asumismenot huomioon täysimääräisinä. Määräajan jälkeen hyväksytään vain asuinkunnassa tarpeellisen suuruisiksi määritellyt asumismenot. Hallitusohjelman mukaan tarjotusta edullisemmasta asunnosta kieltäytyminen johtaa tuen kohtuullistamiseen. Poikkeuksia on kaksi:
> - Jos asuinpaikkakunnalta ei tosiasiassa voi saada sopivaa asuntoa, menot voidaan ottaa täysimääräisinä huomioon myös määräajan jälkeen.
> - Uutta määräaikaa ei anneta, jos hakijalle on jo aiemmin annettu ohjaus ja määräaika saman asumistarpeen vuoksi.
> Sources: HE toimeentulotukilain 7 a §.docx:95; HE toimeentulotukilain 7 a §.docx:130-134; HE toimeentulotukilain 7 a §.docx:421; HE toimeentulotukilain 7 a §.docx:548

### G-8e3b18 (value_missing)

> Answer: Esityksen mukaan hakijalle annetaan kolmen kuukauden määräaika edullisemman asunnon hankkimiseen työssäkäyntialueelta. Määräaika olisi ehdoton, ja sen aikana asumismenot otetaan huomioon täysimääräisinä. Määräajan jälkeen tarjotusta edullisemmasta asunnosta kieltäytyminen johtaa tuen kohtuullistamiseen (hallitusohjelman kirjaus).
> Sources: HE toimeentulotukilain 7 a §.docx:95, 421

