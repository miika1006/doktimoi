## cf-01
Answer: 100 tehtävää riittää arvosanaan 3 ja 5 opintopisteeseen. Arvosanaan 3 tarvitaan 94 tehtävää ja arvosanaan 4 tarvitaan 105. Tehtävät lasketaan osien 0–5 kaikista tehdyistä tehtävistä, myös tähdellä merkityistä. Hyvä koetulos ei nosta arvosanaa, koska koe ei vaikuta arvosanaan. Koe kuuluu kuitenkin kurssiin, jos haluat virallisen suoritusmerkinnän, ja hyväksytty suoritus edellyttää kokeen läpäisyä. Läpäisyyn riittää 75 % kokeen pisteistä. Kokeeseen voi osallistua vasta, kun tehtäviä on tehty riittävästi 5 opintopisteen suoritukseen.
Sources: 0/osa0a.md:48-64

## cf-02
Answer: Selaimelle näkyvien muuttujien nimen täytyy alkaa etuliitteellä `VITE_`. Ilman etuliitettä muuttuja jää vain palvelinpuolelle eikä päädy bundleen. Tämä on tietoinen turvallisuustoimenpide, joka estää salaisuuksien vuotamisen. Nimeä muuttuja muotoon `VITE_BACKEND_URL` ja lue se koodissa `import.meta.env.VITE_BACKEND_URL`. Vite valitsee tiedostot moden mukaan: `npm run dev` käyttää tiedostoja `.env` ja `.env.development`, ja `npm run build` käyttää tiedostoja `.env` ja `.env.production`.
Sources: 7/osa7d.md:307-342

## cf-03
Answer: Kyllä vie. Fly.io ei hyödynnä gitiä, joten myös `.env` menee palvelimelle ja ympäristömuuttujien arvot välittyvät sinne. Tietoturvallisempi tapa on tehdä hakemiston juureen tiedosto `.dockerignore`, jonka sisältö on `.env`. Tietokannan osoite asetetaan silloin komennolla `fly secrets set MONGODB_URI='mongodb+srv://...'`. Jos komento unohtuu, tietokannan osoite on tuotannossa `undefined`. Renderissä muuttuja määritellään dashboardista.
Sources: 3/osa3c.md:545-563; 3/osa3d.md:89-113

## cf-04
Answer: Lyhyt voimassaoloaika ei poista pääsyä heti. Se vain rajaa ajan, jonka vääriin käsiin päätynyt tai estetyn käyttäjän token on käytettävissä. Mitä lyhyempi voimassaolo, sitä turvallisempaa, mutta käyttäjän pitää kirjautua useammin. Välittömään poistoon tarvitaan palvelinpuolen sessio: jokaisesta myönnetystä tokenista tallennetaan tieto tietokantaan, ja jokaisen API-pyynnön yhteydessä tarkistetaan, onko käyttöoikeus voimassa. Silloin oikeuden voi poistaa heti. Haittoja ovat backendin lisääntyvä monimutkaisuus ja pieni vaikutus suorituskykyyn, koska tarkistus tietokannasta on hitaampaa kuin tokenista itsestään. Sessiot tallennetaankin usein nopeaan avain-arvo-tietokantaan, kuten Redisiin.
Sources: 4/osa4d.md:306-312; 5/osa5a.md:638-640

## cf-05
Answer: `getByText` etsii oletuksena elementtiä, joka sisältää vain annetun tekstin. Osalla tekstistä voi hakea kahdella tavalla:
- lisäoptiolla: `screen.getByText('Does not work anymore :(', { exact: false })`
- komennolla `await screen.findByText(...)`. Toisin kuin muut ByText-komennot, se palauttaa promisen.

Lisäksi `queryByText` ei aiheuta poikkeusta, jos elementtiä ei löydy.
Sources: 5/osa5c.md:206-257

## cf-06
Answer: Laita tiedostoon `playwright.config.js` asetukset `fullyParallel: false` ja `workers: 1`. Oletuksena testit ajetaan rinnakkain, mikä aiheuttaa ongelmia yhteistä tietokantaa käytettäessä. Materiaali pienensi samalla odotusajan asetuksella `timeout: 3000`.
Sources: 5/osa5d.md:199-211

## cf-07
Answer: `fetch` ei heitä virhettä automaattisesti, vaikka statuskoodi olisi esimerkiksi 404. `response.ok` on `true` vain statuskoodeilla 200–299, ja muilla koodeilla, kuten 404 tai 500, se on `false`. Virheenkäsittely pitää tehdä itse: `if (!response.ok) { throw new Error('Failed to fetch notes') }`.
Sources: 6/osa6b.md:369; 6/osa6d.md:2205-2240

## cf-08
Answer: TanStack Query hakee datan oletuksena uudelleen, kun ikkuna saa fokuksen. Toiminnon saa pois antamalla `useQuery`-kutsulle option `refetchOnWindowFocus: false`. Pienillä datamäärillä ylimääräisellä GET-pyynnöllä ei juuri ole merkitystä, mutta joskus se voi rasittaa palvelinta.
Sources: 6/osa6c.md:371, 6/osa6c.md:424-435

## cf-09
Answer: `npm audit fix` ei oletuksena päivitä kirjastoa, jonka major-versionumero on kasvanut. Tällainen päivitys voi hajottaa sovelluksen. `npm audit fix --force` tekisi päivityksen. Materiaalin esimerkissä sitä ei uskallettu ajaa, koska se olisi asentanut uuden `react-scripts`-version, mikä todennäköisesti olisi hajottanut kehitysympäristön.
Sources: 7/osa7e.md:383-395

## cf-10
Answer: Merkkijonona annetun headerin arvon pitää olla täsmälleen sama. Todellinen arvo on `application/json; charset=utf-8`, joten vertailu epäonnistuu. Käytä regexiä `.expect('Content-Type', /application\/json/)`, jolle riittää, että header sisältää merkkijonon.
Sources: 4/osa4b.md:136-150

## cf-11
Answer: Anna kyselyn välimuistia ohjaavalle `fetchPolicy`-asetukselle arvo `no-cache`. Saman voi tehdä myös koko sovellukselle.
Sources: 8/osa8d.md:351

## cf-12
Answer: Oletusresolveri ei riitä, koska tallennetuilla olioilla ei ole kenttää `address`. Lisää tyypin `Person` kentälle `address` oma resolveri, joka palauttaa `{ street: root.street, city: root.city }`. Muille kentille ei tarvitse kirjoittaa omia resolvereita: `name`, `phone` ja `id` palautetaan oletusresolverilla. Omia resolvereita voi määritellä vain yksittäisille kentille ja antaa oletusresolverin hoitaa loput.
Sources: 8/osa8a.md:507-571; 8/osa8c.md:102-108

## cf-13
Answer: Suoritukseen tarvitaan vähintään 22 tehtävää. Tämän osan tehtävät palautetaan palautussovelluksessa omaan kurssi-instanssiinsa. Merkintää varten kurssi merkitään siellä suoritetuksi. Merkintää ei voida kirjata, ellet ole ilmoittautunut osaa vastaavaan kurssiin (osa 8: 1 op, CSM14113).
Sources: 8/osa8e.md:988-996; 0/osa0a.md:74

## cf-14
Answer: Jos kannassa on jo dokumentteja, jotka rikkovat yksikäsitteisyysehtoa, indeksiä ei muodosteta. Poista duplikaatit, jotta kanta on eheä ja indeksi syntyy. Materiaalin esimerkissä testi oli lisännyt käyttäjän `root` kahdesti. Mongoosen validaatiot eivät myöskään huomaa indeksin rikkoutumista. Rikkomuksesta tulee `ValidationError`in sijaan `MongoServerError` (E11000 duplicate key error), joka pitää käsitellä virheenkäsittelijässä erikseen.
Sources: 4/osa4c.md:356-397

## cf-15
Answer: Skriptin shell-komennot eivät toimi natiivisti Windowsissa. Käytä PowerShell-versiota:
`"build:ui": "@powershell Remove-Item -Recurse -Force dist && cd ../frontend && npm run build && @powershell Copy-Item dist -Recurse ../backend"`.
Varmista, että terminaalisi on PowerShell eikä esimerkiksi Command Prompt. Git Bashilla tai muulla Linuxia matkivalla ympäristöllä voit ehkä ajaa myös Linux-komennot.
Sources: 3/osa3b.md:349-361

## cf-16
Answer: Tyylisäännössä rivinvaihtojen tyypiksi on määritelty `unix`. Unix-tyyppisiä rivinvaihtoja (`\n`) suositellaan käyttöjärjestelmästä riippumatta. Konfiguroi Visual Studio Code käyttämään Unix-tyyppisiä rivinvaihtoja, esimerkiksi linkitetyn ohjeen mukaan.
Sources: 3/osa3d.md:300

## cf-17
Answer: Local storage voi olla pienimuotoinen turvallisuusriski, jos sovelluksessa on XSS-aukko. React kuitenkin sanitoi renderöimänsä sisällön. Jos haluaa pelata varman päälle, tokenia ei kannata tallentaa local storageen, ainakaan kun tokenin joutuminen vääriin käsiin olisi traagista. HttpOnly-evästeitä on tarjottu turvallisemmaksi vaihtoehdoksi, koska JavaScript ei pääse niihin käsiksi. SPA-sovelluksessa niiden käyttö ei kuitenkaan ole helppoa, vaan vaatisi erillisen kirjautumisnäkymän. Ne eivät myöskään ole vedenpitäviä, ja joidenkin mukaan ne ovat yhtä "turvattomia" kuin local storage. Tärkeintä on ohjelmoida tavoilla, jotka minimoivat XSS-riskit.
Sources: 5/osa5a.md:636-650

## cf-18
Answer: Pollaus tehdään esimerkiksi asetuksella `pollInterval: 2000`. Sen haittoja ovat turha verkkoliikenne ja sivun mahdollinen välkkyminen: komponentti renderöidään jokaisella kyselyllä uudelleen, ja `result.loading` on hetken tosi, jolloin näytöllä vilahtaa "loading...". Hyvä puoli on, että muiden käyttäjien lisäykset näkyvät heti kaikille. Vaihtoehto on `useMutation`-hookin `refetchQueries: [{ query: ALL_PERSONS }]`. Silloin liikennettä syntyy vain tarvittaessa, mutta muiden käyttäjien muutokset eivät välity kaikille.
Sources: 8/osa8b.md:556-619

## cf-19
Answer: Saa. `createSlice`-funktiolla määritellyt reducerit käyttävät Immer-kirjastoa, joka sallii `state`-argumentin mutatoinnin reducerin sisällä. Immer muodostaa mutatoidusta tilasta uuden, immutablen tilan, joten immutabiliteetti säilyy. Tilan voi myös palauttaa uutena ilman mutatointia.
Sources: 6/osa6d.md:1916-1932

## cf-20
Answer: Toisen komponentin sisällä määritelty komponentti on Reactin näkökulmasta jokaisella renderöinnillä uusi komponentti. Tämä tekee optimoinnista mahdotonta ja johtaa usein ongelmiin, joten komponentteja ei pidä koskaan määritellä toisen komponentin sisällä. Taulukon indeksin käyttö `key`-attribuuttina poistaa konsolin varoituksen, mutta se ei ole suositeltavaa ja voi aiheuttaa ongelmia. Map-metodilla muodostetuilla elementeillä pitää olla uniikki avain.
Sources: 1/osa1d.md:1039-1075; 2/osa2a.md:209-211, 2/osa2a.md:319-341

## cf-21
Answer: NOT DOCUMENTED. Materiaali käsittelee vain omaa käyttäjätunnus- ja token-kirjautumista, eikä kirjautumista Google-tunnuksella mainita.
Sources: 8/osa8d.md:372-388; 7/osa7e.md:433; 4/osa4d.md:306-312

## cf-22
Answer: NOT DOCUMENTED. Pyyntöjen rajoittamista ei käsitellä; tietoturvaosio suosittelee vain Expressin tietoturvaohjeiden lukemista ja Helmet-kirjaston käyttöönottoa.
Sources: 7/osa7e.md:403; 3/osa3a.md:802-836

## cf-23
Answer: NOT DOCUMENTED. Materiaali käsittelee vain staattisten tiedostojen tarjoamista (`express.static('dist')`) ja olioiden tallentamista MongoDB:hen, ei tiedostojen lataamista palvelimelle.
Sources: 3/osa3b.md:237-243; 3/osa3c.md:236; 3/osa3d.md:48

## cf-24
Answer: NOT DOCUMENTED. Monikielisyyttä tai kielen vaihtamista ei käsitellä löytämissäni kohdissa.
Sources: 1/osa1d.md:1159-1173; 1/osa1b.md:46

## cf-25
Answer: NOT DOCUMENTED. MongoDB-osio käsittelee Atlas-kannan luomista, yhteysosoitetta ja Mongoosen käyttöä, mutta ei varmuuskopiointia eikä palautusta.
Sources: 3/osa3c.md:106-120, 3/osa3c.md:191; 4/osa4b.md:68-83