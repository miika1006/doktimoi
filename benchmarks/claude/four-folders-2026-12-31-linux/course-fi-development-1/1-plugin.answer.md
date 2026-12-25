## cf-01
Answer: 100 tehtävällä saa 5 opintopistettä ja arvosanan 3. Arvosanan 3 raja on 94 tehtävää ja arvosanan 4 raja 105. Kaikki osien 0–5 tehdyt tehtävät lasketaan mukaan, myös tähdellä merkityt. Koetulos ei nosta arvosanaa, koska koe ei vaikuta arvosanaan. Koe kuuluu kuitenkin viralliseen suoritusmerkintään: hyväksytty suoritus vaatii kokeen läpäisyn, ja siihen riittää 75 % kokeen pisteistä. Kokeeseen voi osallistua vasta, kun tehtäviä on tarpeeksi 5 opintopisteen suoritukseen.
Sources: 0/osa0a.md:50-65

## cf-02
Answer: Selaimelle näkyvien ympäristömuuttujien nimen täytyy alkaa etuliitteellä `VITE_`. Ilman etuliitettä muuttuja jää vain palvelinpuolelle eikä päädy bundleen. Tämä on tarkoituksellinen turvallisuustoimenpide, joka estää salaisuuksia vuotamasta vahingossa. Nimeä muuttuja siis esimerkiksi `VITE_BACKEND_URL`. Vite valitsee tiedoston moden mukaan: `npm run dev` käyttää tiedostoja `.env` ja `.env.development`, ja `npm run build` käyttää tiedostoja `.env` ja `.env.production`.
Sources: 7/osa7d.md:307-342

## cf-03
Answer: Kyllä. Fly.io ei käytä gitiä, joten `.env`-tiedosto siirtyy palvelimelle ja muuttujien arvot välittyvät sinne. Tietoturvallisempaa on tehdä hakemiston juureen tiedosto `.dockerignore`, jonka sisältö on `.env`. Tietokannan osoite annetaan silloin komennolla `fly secrets set MONGODB_URI='mongodb+srv://...'`. Renderissä sama muuttuja määritellään dashboardista käsin.
Sources: 3/osa3c.md:545-563

## cf-04
Answer: Lyhyt voimassaoloaika ei poista pääsyä heti. Se vain rajaa ajan, jonka väärinkäytetty tai estettävä token toimii. Mitä lyhyempi aika, sitä turvallisempi ratkaisu, mutta käyttäjän täytyy kirjautua useammin. Välitön poisto onnistuu toisella tavalla, palvelinpuolen sessiolla: jokainen myönnetty token tallennetaan tietokantaan, ja oikeus tarkistetaan jokaisen API-pyynnön yhteydessä. Sen haittoja ovat backendiin tuleva lisämonimutkaisuus ja pieni vaikutus suorituskykyyn, koska tarkistus tietokannasta on hitaampaa kuin tokenista itsestään. Usein sessiot tallennetaankin nopeaan avain-arvo-tietokantaan, kuten Redisiin.
Sources: 4/osa4d.md:306-312; 5/osa5a.md:638-640

## cf-05
Answer: Anna `getByText`-komennolle optio `{ exact: false }`, esimerkiksi `screen.getByText('Does not work anymore :(', { exact: false })`. Toinen vaihtoehto on komento `findByText`. Ilman näitä testi ei mene läpi, jos `getByText` ei löydä elementtiä, jossa haettu teksti on.
Sources: 5/osa5c.md:206-251

## cf-06
Answer: Lisää tiedostoon `playwright.config.js` asetukset `fullyParallel: false` ja `workers: 1`. Oletusasetuksilla testit ajetaan rinnakkain, ja yhteinen tietokanta aiheuttaa silloin ongelmia. Kurssin esimerkissä odotusaika lyhennetään samalla asetuksella `timeout: 3000`.
Sources: 5/osa5d.md:199-211

## cf-07
Answer: `fetch` ei heitä virhettä automaattisesti, vaikka statuskoodi olisi esimerkiksi 404. Virheenkäsittely täytyy tehdä itse, esimerkiksi `if (!response.ok) { throw new Error('Failed to fetch notes') }`.
Sources: 6/osa6b.md:369; 6/osa6d.md:2230-2234

## cf-08
Answer: TanStack Query hakee datan oletuksena uudelleen, kun palaat toiselta välilehdeltä sovelluksen välilehdelle. Toiminnon saa pois antamalla `useQuery`-kutsulle option `refetchOnWindowFocus: false`.
Sources: 6/osa6c.md:417-437

## cf-09
Answer: `npm audit fix` ei oletuksena päivitä kirjastoa, jonka major-versionumero on kasvanut. Riski on se, että tällainen päivitys voi hajottaa sovelluksen. Kaikki korjaukset, myös rikkovat muutokset, saa tehtyä komennolla `npm audit fix --force`.
Sources: 7/osa7e.md:369-385

## cf-10
Answer: Kun arvo annetaan merkkijonona, headerin pitää olla täsmälleen sama. Todellinen arvo on kuitenkin `application/json; charset=utf-8`. Käytä siksi regexiä `.expect('Content-Type', /application\/json/)`, joka hyväksyy headerin, kun se sisältää merkkijonon.
Sources: 4/osa4b.md:138-152

## cf-11
Answer: Anna kyselylle `fetchPolicy`-arvoksi `no-cache`. Samalla tavalla välimuistin voi kytkeä pois myös koko sovelluksesta.
Sources: 8/osa8d.md:351

## cf-12
Answer: Oletusresolveri ei riitä, koska tallennetuilla olioilla ei ole kenttää `address`. Lisää tyypin `Person` kentälle `address` oma resolveri, joka palauttaa `{ street: root.street, city: root.city }`. Parametri `root` on käsiteltävä henkilöolio. Muille kentille ei tarvitse kirjoittaa omia resolvereita: `name`, `phone` ja `id` palautetaan oletusresolverilla.
Sources: 8/osa8a.md:520-569

## cf-13
Answer: GraphQL-osasta tarvitaan suoritukseen vähintään 22 tehtävää. Ne palautetaan palautussovelluksessa osan omaan kurssi-instanssiin. Lisäksi kurssi pitää merkitä suoritetuksi. Merkintää ei voi kirjata, ellei ole ilmoittautunut tätä osaa vastaavaan kurssiin.
Sources: 8/osa8e.md:988-998

## cf-14
Answer: Jos kannassa on jo dokumentteja, jotka rikkovat yksikäsitteisyysehtoa, indeksiä ei muodosteta. Poista päällekkäiset dokumentit, esimerkiksi testin kahdesti lisäämä käyttäjä `root`, jotta tietokanta on eheä. Sen jälkeen indeksi muodostuu.
Sources: 4/osa4c.md:379

## cf-15
Answer: Skriptin shell-komennot eivät toimi natiivisti Windowsilla. Käytä PowerShell-versiota: `"build:ui": "@powershell Remove-Item -Recurse -Force dist && cd ../frontend && npm run build && @powershell Copy-Item dist -Recurse ../backend"`. Jos se ei toimi, tarkista, että terminaali on PowerShell eikä esimerkiksi Command Prompt. Git Bashissa tai muussa Linuxia matkivassa ympäristössä Linuxin kaltaiset komennot voivat myös toimia.
Sources: 3/osa3b.md:337-361

## cf-16
Answer: Tyylisäännössä rivinvaihtojen tyypiksi on määritelty `unix`. Unix-tyyppisiä rivinvaihtoja (`\n`) suositellaan käyttöjärjestelmästä riippumatta, koska ne ovat yhteensopivia useimpien järjestelmien kanssa ja helpottavat yhteistyötä. Konfiguroi Visual Studio Code käyttämään Unix-tyyppisiä rivinvaihtoja, esimerkiksi linkitetyn ohjeen mukaan.
Sources: 3/osa3d.md:300

## cf-17
Answer: Tokenin tallentaminen local storageen voi olla pienimuotoinen turvallisuusriski, jos sovelluksessa on XSS-aukko. Normaalisti Reactilla XSS ei ole mahdollinen, koska React sanitoi renderöimänsä sisällön. Varman päälle pelaavan ei kannata tallentaa tokenia local storageen ainakaan silloin, kun tokenin joutumisella vääriin käsiin olisi traagisia seurauksia. httpOnly-evästeitä on tarjottu turvallisemmaksi ratkaisuksi, koska JavaScript ei pääse tunnisteeseen käsiksi. Niiden toteuttaminen SPA-sovelluksessa ei kuitenkaan ole helppoa, vaan vaatisi erillisen kirjautumisnäkymän. Ne eivät myöskään ole vedenpitäviä: joidenkin mukaan ne ovat yhtä turvattomia kuin local storage. Tärkeintä on ohjelmoida tavalla, joka minimoi XSS-riskit.
Sources: 5/osa5a.md:636-650

## cf-18
Answer: Pollauksen haittoja ovat turha verkkoliikenne ja sivun välkkyminen. Komponentti renderöidään uudelleen jokaisen kyselyn yhteydessä, ja `result.loading` on hetken tosi, joten "loading..."-teksti vilahtaa näytöllä. Pollauksen etu on, että muiden käyttäjien lisäykset näkyvät heti kaikille. Vaihtoehto on `useMutation`-hookin optio `refetchQueries: [{ query: ALL_PERSONS }]`. Silloin kyselyitä tehdään vain tarpeen vaatiessa, mutta muiden käyttäjien muutokset eivät välity.
Sources: 8/osa8b.md:556-619

## cf-19
Answer: Saat. `createSlice`-reducerit käyttävät Immer-kirjastoa, joka sallii `state`-argumentin mutatoinnin reducerin sisällä. Immer muodostaa mutatoidusta tilasta uuden, immutablen tilan, joten tilamuutokset pysyvät immutableina.
Sources: 6/osa6d.md:1916-1930

## cf-20
Answer: Komponenttia ei pidä koskaan määritellä toisen komponentin sisällä. Tapa on hyödytön ja johtaa usein ongelmiin, koska sisällä määritelty komponentti on Reactin näkökulmasta jokaisella renderöinnillä uusi komponentti. Siksi React ei voi optimoida sitä. Taulukon indeksin käyttö key-attribuuttina (`notes.map((note, i) => <li key={i}>…)`) poistaa konsolin varoituksen, mutta sitä ei suositella, koska se voi aiheuttaa ongelmia. Käytä uniikkia avainta, esimerkiksi `key={note.id}`.
Sources: 1/osa1d.md:1039-1075; 2/osa2a.md:205-234; 2/osa2a.md:319-341

## cf-21
Answer: NOT DOCUMENTED. Materiaali käsittelee vain kirjautumista omilla tokeneilla (osat 4 ja 8), ei Google-tunnuksella tai OAuthilla kirjautumista.
Sources: 8/osa8c.md:488; 8/osa8d.md:372-388; 4/osa4d.md

## cf-22
Answer: NOT DOCUMENTED. Hakutuloksissa ei ollut mitään Express-pyyntöjen rajoittamisesta (rate limiting).
Sources: none

## cf-23
Answer: NOT DOCUMENTED. Hakutuloksissa ei ollut mitään tiedostojen lähettämisestä tai tallentamisesta Express-backendissä; osa 0 puhuu kuvista vain HTTP GET -pyyntöjen yhteydessä.
Sources: 0/osa0b.md:63-65

## cf-24
Answer: NOT DOCUMENTED. Hakutuloksissa ei ollut mitään monikielisyydestä eikä kielen vaihtamisesta.
Sources: none

## cf-25
Answer: NOT DOCUMENTED. MongoDB:tä käsitellään Atlasin, yhteysosoitteen ja Browse collections -näkymän osalta, mutta varmuuskopioinnista tai palautuksesta ei ole ohjetta.
Sources: 3/osa3c.md:66-191