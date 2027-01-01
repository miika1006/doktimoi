## cf-01
Answer: 100 tehtävää riittää arvosanaan 3 ja 5 opintopisteeseen. Rajat ovat 94 tehtävää = 3 ja 105 tehtävää = 4. Arvosana ja opintopisteet määräytyvät kaikista osien 0–5 tehdyistä tehtävistä, myös tähdellä merkityistä. Koetulos ei nosta arvosanaa, koska koe ei vaikuta arvosanaan. Virallinen suoritusmerkintä vaatii kuitenkin kokeen läpäisemisen, ja läpipääsyyn riittää 75 % kokeen pisteistä. Kokeeseen voi osallistua vasta, kun tehtäviä on tehty 5 opintopisteen suoritukseen riittävästi.
Sources: 0/osa0a.md:48-63

## cf-02
Answer: Selaimelle näkyvien muuttujien nimen täytyy alkaa etuliitteellä VITE_. Ilman etuliitettä muuttuja jää vain palvelinpuolelle eikä päädy bundleen. Tämä on tietoinen turvallisuustoimenpide, joka estää salaisuuksia vuotamasta. Nimeä muuttuja siis VITE_BACKEND_URL ja lue se koodissa muodossa import.meta.env.VITE_BACKEND_URL. Huomaa myös, että npm run dev lukee tiedostot .env ja .env.development, kun taas npm run build lukee tiedostot .env ja .env.production.
Sources: 7/osa7d.md:307-342

## cf-03
Answer: Kyllä. Koska Fly.io ei käytä gitiä, myös .env-tiedosto menee palvelimelle. Tietoturvallisempaa on tehdä hakemiston juureen tiedosto .dockerignore, jonka sisältö on `.env`. Tietokannan osoite annetaan silloin komennolla `fly secrets set MONGODB_URI='mongodb+srv://...'`.
Sources: 3/osa3c.md:545-559; 3/osa3d.md:87-93

## cf-04
Answer: Lyhyt voimassaoloaika ei poista pääsyä heti. Token toimii silti voimassaoloajan loppuun asti, eli vain rajallisen ajan. Mitä lyhyempi aika, sitä turvallisempaa, mutta käyttäjän täytyy kirjautua useammin. Pääsyn saa poistettua välittömästi palvelinpuolen sessiolla: tokenien tiedot tallennetaan tietokantaan, ja käyttöoikeus tarkistetaan jokaisen API-pyynnön yhteydessä. Tämän haittoja ovat backendin monimutkaistuminen ja pieni suorituskykyhaitta, koska tarkistus tietokannasta on hitaampi kuin tokenista itsestään. Siksi sessiot tallennetaan usein esimerkiksi nopeaan Redis-avain-arvo-kantaan.
Sources: 4/osa4d.md:237-243, 4/osa4d.md:305-311; 5/osa5a.md:638-640

## cf-05
Answer: Anna getByText-komennolle lisävalinta `{ exact: false }`, esimerkiksi `screen.getByText('Does not work anymore :(', { exact: false })`. Toinen tapa on komento findByText. Se palauttaa muista ByText-komennoista poiketen promisen, joten sen kanssa tarvitaan await.
Sources: 5/osa5c.md:243-257

## cf-06
Answer: Lisää tiedostoon playwright.config.js asetukset `fullyParallel: false` ja `workers: 1`. Oletuksena testit ajetaan rinnakkain, ja yhteistä tietokantaa käyttävillä testeillä se aiheuttaa ongelmia. Esimerkissä samaan kohtaan asetetaan myös `timeout: 3000`, mutta se lyhentää vain odotusaikaa.
Sources: 5/osa5d.md:199-211

## cf-07
Answer: fetch ei heitä virhettä automaattisesti, vaikka statuskoodi olisi esimerkiksi 404. Virheenkäsittely täytyy tehdä itse. Tarkista `response.ok`, joka on true vain statuskoodeilla 200–299, ja heitä virhe: `if (!response.ok) { throw new Error('Failed to fetch notes') }`.
Sources: 6/osa6b.md:357-375; 6/osa6d.md:2226-2244

## cf-08
Answer: Se on TanStack Queryn oletustoiminta: kyselyt, joiden tila on stale, päivitetään, kun window focus vaihtuu. Toiminnon saa pois antamalla useQuery-kutsulle asetuksen `refetchOnWindowFocus: false`.
Sources: 6/osa6c.md:417-437

## cf-09
Answer: audit fix ei oletuksena päivitä kirjastoa, jonka major-versionumero on kasvanut, koska sellainen päivitys voi hajottaa sovelluksen. Kaikki ongelmat, myös rikkovat muutokset, korjaa `npm audit fix --force`. Kurssin esimerkissä se olisi asentanut react-scriptsin uuden version, mikä todennäköisesti olisi hajottanut kehitysympäristön. Siksi korjaukset jätettiin myöhemmäksi.
Sources: 7/osa7e.md:333-395

## cf-10
Answer: Merkkijonoa käytettäessä headerin arvon täytyy olla täsmälleen sama. Todellinen arvo on kuitenkin `application/json; charset=utf-8`. Käytä siksi säännöllistä lauseketta `.expect('Content-Type', /application\/json/)`, jolle riittää, että header sisältää merkkijonon.
Sources: 4/osa4b.md:136-152

## cf-11
Answer: Anna kyselyn fetchPolicy-asetukselle arvo `no-cache`. Samalla asetuksella välimuistin voi kytkeä pois myös koko sovelluksesta.
Sources: 8/osa8d.md:351

## cf-12
Answer: Oletusresolveri ei riitä, koska tallennetuilla olioilla ei ole kenttää address. Tyypin Person kentälle address täytyy lisätä oma resolveri, joka palauttaa `{ street: root.street, city: root.city }` tai destrukturoituna `({ street, city }) => ({ street, city })`. Muille kentille (name, phone, id) ei tarvitse kirjoittaa omia resolvereita, koska niihin käytetään oletusresolveria.
Sources: 8/osa8a.md:520-569, 8/osa8a.md:569-573, 8/osa8a.md:622-640

## cf-13
Answer: Suoritukseen tarvitaan vähintään 22 tehtävää. Tehtävät palautetaan palautussovelluksessa osan omaan kurssi-instanssiin, ja kurssi merkitään siellä suoritetuksi. Suoritusmerkintää ei voida kirjata, ellet ole ilmoittautunut tätä osaa vastaavaan kurssiin. Osa 8 on 1 op (CSM14113).
Sources: 8/osa8e.md:988-998; 0/osa0a.md:75-77

## cf-14
Answer: `unique: true` ei ole Mongoosen validointi. Se luo tietokantaan yksikäsitteisyyden takaavan indeksin. Jos kannassa on jo dokumentteja, jotka rikkovat ehdon, indeksiä ei muodosteta. Poista ensin olemassa olevat duplikaatit, esimerkiksi testin kahdesti lisäämät root-käyttäjät, jotta indeksi muodostuu.
Sources: 4/osa4c.md:353-379

## cf-15
Answer: build:ui käyttää shell-komentoja, jotka eivät toimi natiivisti Windowsin PowerShellissä. Käytä skriptiä `"build:ui": "@powershell Remove-Item -Recurse -Force dist && cd ../frontend && npm run build && @powershell Copy-Item dist -Recurse ../backend"`. Jos se ei toimi, tarkista, että kehitysympäristön terminaali on PowerShell eikä esimerkiksi Command Prompt. Git Bashilla tai muulla Linuxia matkivalla terminaalilla Linuxin kaltaiset komennot saattavat toimia sellaisenaan.
Sources: 3/osa3b.md:353-362

## cf-16
Answer: Tyylisäännössä rivinvaihtojen tyypiksi on määritelty unix (`linebreak-style: ['error', 'unix']`). Unix-tyyppisiä rivinvaihtoja (\n) suositellaan käyttöjärjestelmästä riippumatta, joten Visual Studio Code kannattaa konfiguroida käyttämään niitä.
Sources: 3/osa3d.md:280-300

## cf-17
Answer: Local storageen tallentaminen voi olla pienimuotoinen riski, jos sovelluksessa on XSS-aukko. Tavallisessa React-koodissa XSS:n ei pitäisi olla mahdollinen, koska React sanitoi renderöimänsä sisällön. Jos haluaa pelata varman päälle, tokenia ei kannata tallettaa local storageen, ainakaan jos sen joutuminen vääriin käsiin olisi vakavaa. httpOnly-evästeitä on tarjottu turvallisemmaksi, koska JavaScript ei pääse niihin käsiksi. Niitä on kuitenkin vaikea käyttää SPA-sovelluksissa, koska ne vaatisivat erillisen kirjautumisnäkymän. Ne eivät myöskään ole vedenpitäviä, ja joidenkin mukaan ne ovat yhtä "turvattomia" kuin local storage. Tärkeintä on ohjelmoida tavoilla, jotka minimoivat XSS-riskit.
Sources: 5/osa5a.md:636-648

## cf-18
Answer: Pollaus (esim. `pollInterval: 2000`) on yksinkertainen, ja uudet henkilöt näkyvät heti kaikille käyttäjille. Haittoja on kaksi. Se aiheuttaa turhaa verkkoliikennettä. Lisäksi sivu voi välkkyä, koska komponentti renderöidään jokaisella kyselyllä uudelleen ja result.loading on hetken tosi, jolloin loading...-teksti vilahtaa. Vaihtoehto on useMutationin `refetchQueries`. Se tekee kyselyjä vain tarvittaessa, mutta muiden käyttäjien muutokset eivät silloin siirry kaikille.
Sources: 8/osa8b.md:558-590, 8/osa8b.md:619

## cf-19
Answer: Saat. createSlicellä määritellyissä reducereissa Redux Toolkit käyttää Immer-kirjastoa. Immer sallii state-argumentin mutatoinnin ja muodostaa siitä uuden immutablen tilan, joten tilamuutosten immutabiliteetti säilyy.
Sources: 6/osa6d.md:1916-1930

## cf-20
Answer: Toisen komponentin sisällä määritelty komponentti on Reactin näkökulmasta jokaisella renderöinnillä uusi komponentti. Tämä tekee optimoinnin mahdottomaksi ja johtaa usein ongelmiin, joten komponentti määritellään toisen komponentin ulkopuolella. Taulukon indeksi (`notes.map((note, i) => <li key={i}>…`) poistaa kyllä konsolin varoituksen, mutta sitä ei suositella, koska se voi aiheuttaa ongelmia. Avaimena käytetään esimerkiksi id:tä.
Sources: 1/osa1d.md:1039-1080; 2/osa2a.md:319-341

## cf-21
Answer: NOT DOCUMENTED. Materiaali käsittelee vain omaa käyttäjätunnus/salasana-kirjautumista jwt-tokeneilla (REST osassa 4, GraphQL osassa 8), ei Google-tunnuksilla kirjautumista.
Sources: 8/osa8c.md:486-596; 8/osa8d.md:12-26; 4/osa4d.md:237-243

## cf-22
Answer: NOT DOCUMENTED. Expressistä materiaali käsittelee vain routeja, middlewareja ja staattisia tiedostoja, ei pyyntömäärien rajoittamista.
Sources: 3/osa3a.md:303-322; 3/osa3c.md:800-839

## cf-23
Answer: NOT DOCUMENTED. Materiaali käsittelee vain JSON-datan vastaanottamista (express.json) ja tallentamista MongoDB:hen, ei tiedostojen lataamista tai tallentamista.
Sources: 3/osa3a.md:535-539; 3/osa3c.md:216-223

## cf-24
Answer: NOT DOCUMENTED. Kieliä mainitaan vain maatehtävässä, jossa näytetään maassa puhutut kielet, ja kielimallien yhteydessä. Sovelluksen monikielisyyttä ei käsitellä.
Sources: 2/osa2e.md:595-625; 1/osa1d.md:1129-1169

## cf-25
Answer: NOT DOCUMENTED. MongoDB:stä materiaali käsittelee vain Atlas-kannan luomista, käyttäjätunnusta, yhteysosoitetta ja Mongoosen käyttöä, ei varmuuskopiointia tai palautusta.
Sources: 3/osa3c.md:88-191