I found answers for 20 of the 25 questions. Questions cf-21 to cf-25 are not covered in the documents.

## cf-01
Answer: Osien 0–5 tehdyillä tehtävillä (myös tähdellä merkityillä) 100 tehtävää riittää 94 tehtävän rajaan, joten saat 5 op ja arvosanan 3. Arvosanaan 4 tarvitaan 105 tehtävää. Hyvä koetulos ei nosta arvosanaa, koska koe ei vaikuta arvosanaan. Virallinen suoritus vaatii kuitenkin kokeen läpäisemisen, ja siihen riittää 75 % pisteistä. Kokeeseen voi osallistua vasta, kun tehtäviä on tarpeeksi 5 op:n suoritukseen.
Sources: 0/osa0a.md:46-65

## cf-02
Answer: Selaimelle näkyvän muuttujan nimen pitää alkaa etuliitteellä `VITE_`, esim. `VITE_BACKEND_URL`. Muuttujat ilman etuliitettä jäävät vain palvelinpuolelle eikä niitä sisällytetä bundleen. Tämä on tietoinen turvallisuustoimenpide, joka estää salaisuuksien vuotamisen. Koodissa muuttujaan pääsee käsiksi näin: `import.meta.env.VITE_BACKEND_URL`.
Sources: 7/osa7d.md:314-333; 2/osa2e.md:628-640

## cf-03
Answer: Kyllä vie. Fly.io ei käytä gitiä, joten .env-tiedosto menee palvelimelle .gitignoresta huolimatta. Tietoturvallisempi tapa on estää sen siirtyminen: tee hakemiston juureen `.dockerignore`-tiedosto, jonka sisältö on `.env`. Anna sen jälkeen tietokannan osoite komennolla `fly secrets set MONGODB_URI='mongodb+srv://...'`. Jos komento unohtuu, tietokannan osoite on tuotannossa `undefined`.
Sources: 3/osa3c.md:545-559; 3/osa3d.md:91-113

## cf-04
Answer: Lyhyt voimassaoloaika (esim. `expiresIn: 60*60`) ei poista pääsyä heti, vaan rajaa tokenin käytön rajalliseen aikaan. Mitä lyhyempi aika, sitä turvallisempi ratkaisu, mutta käyttäjän pitää kirjautua useammin. Pääsyn saa poistettua välittömästi palvelinpuolen sessiolla (server side session): tieto jokaisesta myönnetystä tokenista talletetaan tietokantaan, ja voimassaolo tarkastetaan jokaisen API-pyynnön yhteydessä. Haittoja ovat backendin monimutkaistuminen ja hienoinen vaikutus suorituskykyyn, koska tietokannasta tarkastaminen on hitaampaa kuin tokenista itsestään. Usein sessiot talletetaankin nopeaan avain-arvo-kantaan, kuten Redisiin.
Sources: 4/osa4d.md:266, 306-312; 5/osa5a.md:640

## cf-05
Answer: Anna komennolle lisäoptio: `screen.getByText('Does not work anymore :(', { exact: false })`. Toinen tapa on `await screen.findByText('...')`, mutta toisin kuin muut ByText-komennot, se palauttaa promisen. `queryByText` ei aiheuta poikkeusta, jos elementtiä ei löydy, joten sillä voi varmistaa, ettei jokin renderöidy.
Sources: 5/osa5c.md:226-261

## cf-06
Answer: Laita tiedostoon `playwright.config.js` asetukset `fullyParallel: false` ja `workers: 1`. Esimerkissä lisättiin myös `timeout: 3000`. Oletuksena testit ajetaan rinnakkain, ja yhteinen tietokanta aiheuttaa silloin ongelmia.
Sources: 5/osa5d.md:199-211

## cf-07
Answer: `fetch` ei heitä virhettä automaattisesti, vaikka statuskoodi olisi 404 tai 500. Tarkista `response.ok` itse, ja heitä tarvittaessa virhe: `if (!response.ok) { throw new Error('Failed to fetch notes') }`. `response.ok` on `true` vain statuskoodeilla 200–299.
Sources: 6/osa6b.md:344-369

## cf-08
Answer: TanStack Queryn oletustoiminto on päivittää kyselyt, joiden tila on stale, kun window focus vaihtuu. Toiminnon saa pois antamalla `useQuery`-kutsulle asetuksen `refetchOnWindowFocus: false`.
Sources: 6/osa6c.md:417-434

## cf-09
Answer: `npm audit fix` ei oletuksena päivitä kirjastoa, jonka major-versionumero on kasvanut, koska päivitys saattaa hajottaa sovelluksen. `npm audit fix --force` tekisi päivitykset, mutta esimerkissä se olisi asentanut uuden `react-scripts`-version (breaking change). Se olisi todennäköisesti hajottanut sovelluskehitysympäristön, joten korjaus jätettiin myöhemmäksi.
Sources: 7/osa7e.md:359-395

## cf-10
Answer: Merkkijonoa käytettäessä headerin arvon pitää olla täsmälleen sama. Todellinen arvo on `application/json; charset=utf-8`. Käytä siksi regexiä: `.expect('Content-Type', /application\/json/)`. Regexille riittää, että header sisältää merkkijonon.
Sources: 4/osa4b.md:122-152

## cf-11
Answer: Anna kyselylle `fetchPolicy`-asetuksen arvoksi `no-cache`. Samalla asetuksella välimuistin voi kytkeä pois myös koko sovellukselta. Välimuistin epäajantasainen data voi aiheuttaa vaikeasti havaittavia bugeja.
Sources: 8/osa8d.md:349-353

## cf-12
Answer: Oletusresolveri ei riitä kentälle `address`, koska olioilla ei ole sellaista kenttää. Määrittele resolveri `Person: { address: (root) => ({ street: root.street, city: root.city }) }`. Muille kentille (`name`, `phone`, `id`) ei tarvitse kirjoittaa omia resolvereita. Oletusresolveri palauttaa olion vastaavan kentän, ja omat resolverit voi määritellä vain osalle kentistä.
Sources: 8/osa8a.md:485-509, 546-571

## cf-13
Answer: Suoritukseen tarvitaan vähintään 22 tehtävää. Tehtävät palautetaan palautussovelluksessa omaan kurssi-instanssiinsa (fs-graphql), ja kurssi merkitään siellä suoritetuksi. Suoritusmerkintää ei voida kirjata, ellet ole ilmoittautunut osaa vastaavaan kurssiin.
Sources: 8/osa8e.md:988-996; 0/osa0a.md:75-77

## cf-14
Answer: Jos tietokannassa on jo yksikäsitteisyysehtoa rikkovia dokumentteja, indeksiä ei muodosteta. Poista duplikaatit, jotta indeksi muodostuu ja kanta on eheässä tilassa. Huomaa myös, että rikkomus ei tule `ValidationError`ina vaan `MongoServerError`ina (`E11000 duplicate key error`), joten virheenkäsittelijää pitää laajentaa käsittelemään se.
Sources: 4/osa4c.md:356-392

## cf-15
Answer: `rm` ja `cp` eivät toimi natiivisti Windowsissa. Käytä muotoa `"build:ui": "@powershell Remove-Item -Recurse -Force dist && cd ../frontend && npm run build && @powershell Copy-Item dist -Recurse ../backend"`. Tarkista, että terminaalisi on PowerShell eikä Command Prompt. Git Bashilla tai muulla Linuxia matkivalla ympäristöllä Linux-komennot saattavat toimia. Polut riippuvat frontendin ja backendin hakemistojen sijainnista.
Sources: 3/osa3b.md:339-361

## cf-16
Answer: Tyylisäännössä on `linebreak-style: unix`, ja Unix-rivinvaihtoja (`\n`) suositellaan käyttöjärjestelmästä riippumatta. Konfiguroi Visual Studio Code käyttämään Unix-tyyppisiä rivinvaihtoja.
Sources: 3/osa3d.md:289, 300

## cf-17
Answer: Local storage voi olla pienimuotoinen riski, jos sovelluksessa on XSS-aukko. Reactin sanitointi tekee XSS:n normaalisti vaikeaksi. Varman päälle pelatessa tokenia ei kannata tallettaa local storageen, jos sen joutuminen vääriin käsiin olisi vakavaa. httpOnly-evästeitä on tarjottu turvallisemmaksi ratkaisuksi, koska JavaScript ei pääse niihin käsiksi. SPA-sovelluksessa ne eivät kuitenkaan ole helppoja, koska vaativat erillisen kirjautumisnäkymän. Ne eivät myöskään ole vedenpitäviä: joidenkin mukaan ne ovat yhtä turvattomia. Tärkeintä on minimoida XSS-riskit.
Sources: 5/osa5a.md:640-648

## cf-18
Answer: Pollauksen haittoja ovat turha verkkoliikenne ja sivun välkkyminen. Komponentti renderöidään jokaisella kyselyllä, ja `result.loading` on hetken tosi, jolloin "loading..." vilahtaa (esim. `pollInterval: 2000`). Etuna on, että muiden lisäämät henkilöt näkyvät kaikille heti. Vaihtoehto on `useMutation`-hookin `refetchQueries`, joka tekee kyselyn vain tarpeen vaatiessa. Silloin muiden käyttäjien muutokset eivät kuitenkaan siirry.
Sources: 8/osa8b.md:556-619

## cf-19
Answer: Saat. Redux Toolkit käyttää `createSlice`-reducereissa Immer-kirjastoa, joka sallii `state`-argumentin mutatoinnin. Immer muodostaa mutatoidusta tilasta uuden, immutablen tilan. Tilan voi myös palauttaa uutena mutatoimatta. Tavallisessa Redux-reducerissa `push` ei ole sallittu, vaan käytetään esim. `concat`ia.
Sources: 6/osa6d.md:380, 1920-1932

## cf-20
Answer: Toisen komponentin sisällä määritelty komponentti on Reactille jokaisella renderöinnillä uusi komponentti, mikä tekee optimoinnin mahdottomaksi ja johtaa usein ongelmiin. Määrittele se ulomman komponentin ulkopuolella. Taulukon indeksin käyttö key-attribuuttina (`notes.map((note, i) => <li key={i}>…`) poistaa varoituksen, mutta se on antipattern: sitä ei suositella ja se voi aiheuttaa ongelmia.
Sources: 1/osa1d.md:1039-1080; 2/osa2a.md:319-341

## cf-21
Answer: NOT DOCUMENTED. Dokumentit käsittelevät vain käyttäjätunnus/salasana-kirjautumista JWT-tokeneilla eivätkä mainitse Google- tai OAuth-kirjautumista.
Sources: none (koko korpus haettu hakusanoilla Google, OAuth, passport, OpenID)

## cf-22
Answer: NOT DOCUMENTED. Pyyntörajoituksesta ei kerrota. Tietoturvasta materiaali suosittelee vain Expressin "Production Best Practices: Security" -osan lukemista ja Helmet-kirjaston käyttöönottoa.
Sources: 7/osa7e.md:403

## cf-23
Answer: NOT DOCUMENTED. Tiedostojen tai kuvien vastaanottamista Expressissä ei käsitellä.
Sources: none (koko korpus haettu hakusanoilla multer, upload, kuvatiedosto)

## cf-24
Answer: NOT DOCUMENTED. Monikielisyyttä tai kielen vaihtoa ei käsitellä.
Sources: none (koko korpus haettu hakusanoilla i18n, monikiel, react-intl, i18next, translation)

## cf-25
Answer: NOT DOCUMENTED. MongoDB:n varmuuskopiointia tai palautusta ei käsitellä.
Sources: none (koko korpus haettu hakusanoilla mongodump, mongorestore, backup, varmuuskop)