## cf-01
Answer: Osien 0–5 arvosana ja opintopisteet määräytyvät kaikkien tehtyjen tehtävien perusteella, myös tähdellä merkittyjen. 100 tehtävää ylittää 94 tehtävän rajan mutta ei 105 tehtävän rajaa, joten siitä saa **arvosanan 3 ja 5 op**. Rajat ovat 72 → 1, 83 → 2, 94 → 3, 105 → 4 ja 116 → 5, ja kaikki ovat 5 op. Hyvä koetulos ei nosta arvosanaa, koska koe ei vaikuta arvosanaan. Virallinen suoritusmerkintä kuitenkin edellyttää kokeen läpäisemistä, ja siihen riittää 75 % kokeen pisteistä. Kokeeseen voi osallistua vasta, kun tehtäviä on tehty riittävästi 5 op:n suoritukseen.
Sources: 0/osa0a.md:44-65

## cf-02
Answer: Selaimelle näkyvien ympäristömuuttujien nimen täytyy alkaa etuliitteellä `VITE_`. Ilman etuliitettä muuttuja pysyy vain palvelinpuolella, eikä sitä sisällytetä bundleen. Tämä on tietoinen turvallisuustoimenpide, joka estää salaisuuksien vuotamisen. Nimeä muuttuja muotoon `VITE_BACKEND_URL` ja lue se koodissa `import.meta.env.VITE_BACKEND_URL`.
Sources: 7/osa7d.md:307-337

## cf-03
Answer: Kyllä. Fly.io ei käytä gitiä, joten myös .env-tiedosto menee palvelimelle ja ympäristömuuttujien arvot välittyvät sinne. Tietoturvallisempaa on estää tiedoston siirtyminen tekemällä hakemiston juureen tiedosto `.dockerignore`, jonka sisältö on `.env`. Tietokannan osoite asetetaan silloin komennolla `fly secrets set MONGODB_URI='mongodb+srv://...'`. Jos komento unohtuu, tietokannan osoite on tuotannossa `undefined`.
Sources: 3/osa3c.md:545-561; 3/osa3d.md:87-113

## cf-04
Answer: Lyhyt voimassaoloaika auttaa mutta ei poista pääsyä heti. Mitä lyhyempi voimassaolo, sitä turvallisempaa, mutta token on silti käytettävissä rajallisen ajan. Lyhyt voimassaolo myös vaivaa API:n käyttäjää, koska kirjautuminen pitää tehdä useammin.

Välitön poisto onnistuu palvelinpuolen sessiolla. Silloin jokaisesta myönnetystä tokenista talletetaan tieto tietokantaan, ja jokaisen API-pyynnön yhteydessä tarkastetaan, onko käyttöoikeus yhä voimassa. Ratkaisun haitat:
- se lisää backendin monimutkaisuutta
- sillä on hienoinen vaikutus suorituskykyyn, koska tarkastus tietokannasta on hitaampaa kuin tokenista itsestään

Sessiot talletetaankin usein esimerkiksi nopeaan Redis-tietokantaan.
Sources: 4/osa4d.md:304-314; 5/osa5a.md:636-640

## cf-05
Answer: Lisää komennolle ekstraoptio: `screen.getByText('teksti', { exact: false })`. Toinen tapa on `await screen.findByText('teksti')`. Huomaa, että toisin kuin muut ByText-komennot, `findByText` palauttaa promisen.
Sources: 5/osa5c.md:243-257

## cf-06
Answer: Laita `playwright.config.js`-tiedostoon `fullyParallel: false` ja `workers: 1`. Oletuskonfiguraatiolla testit suoritetaan rinnakkain, mikä aiheuttaa ongelmia, kun testit käyttävät yhteistä tietokantaa. Kurssin esimerkissä on samalla myös `timeout: 3000`.
Sources: 5/osa5d.md:199-211

## cf-07
Answer: `fetch` ei automaattisesti heitä virhettä, vaikka statuskoodi olisi esimerkiksi 404. `response.ok` on true vain statuskoodeilla 200–299. Virheenkäsittely pitää tehdä itse, esimerkiksi `if (!response.ok) { throw new Error('Failed to fetch notes') }`.
Sources: 6/osa6d.md:2226-2244; 6/osa6b.md:357-375

## cf-08
Answer: TanStack Queryn oletustoiminta on, että kyselyt, joiden tila on stale, päivitetään, kun window focus vaihtuu. Toiminnon saa pois antamalla kyselylle `useQuery({ queryKey: ['notes'], queryFn: getNotes, refetchOnWindowFocus: false })`.
Sources: 6/osa6c.md:417-437

## cf-09
Answer: `npm audit fix` ei oletuksena päivitä kirjastoa, jonka major-versionumero on kasvanut. Tällaisen riippuvuuden päivitys voi hajottaa sovelluksen. `npm audit fix --force` päivittäisi kirjastot, mutta kurssin esimerkissä se olisi asentanut react-scriptsin uuden version, joka todennäköisesti hajottaisi sovelluskehitysympäristön. Siksi korjaukset jätettiin myöhemmäksi.
Sources: 7/osa7e.md:369-395

## cf-10
Answer: Merkkijonoa käytettäessä headerin arvon täytyy olla täsmälleen sama. Todellinen arvo on `application/json; charset=utf-8`, joten vertailu epäonnistuu. Käytä regexiä `.expect('Content-Type', /application\/json/)`, jolle riittää, että header sisältää merkkijonon.
Sources: 4/osa4b.md:136-152

## cf-11
Answer: Määrittele kyselylle välimuistin käyttöä ohjaavan `fetchPolicy`:n arvoksi `no-cache`. Välimuistin voi kytkeä pois samalla tavalla myös koko sovelluksesta.
Sources: 8/osa8d.md:351

## cf-12
Answer: Oletusresolveri ei riitä. Se palauttaa olion vastaavan kentän arvon, eikä talletetuilla olioilla ole kenttää `address`. Tyypin `Person` kentälle `address` tarvitaan oma resolveri, esimerkiksi `address: (root) => ({ street: root.street, city: root.city })`. Muille kentille (`name`, `phone`, `id`) ei tarvitse kirjoittaa omia resolvereita. Omat resolverit voi määritellä vain osalle tyypin kentistä, ja oletusresolveri hoitaa loput.
Sources: 8/osa8a.md:485-571

## cf-13
Answer: GraphQL-osasta pitää tehdä vähintään 22 tehtävää. Tehtävät palautetaan palautussovelluksessa omaan kurssi-instanssiinsa, ja kurssi merkitään siellä suoritetuksi. Suoritusmerkintää ei voida kirjata, ellet ole ilmoittautunut tätä osaa vastaavaan kurssiin.
Sources: 8/osa8e.md:988-998

## cf-14
Answer: Todennäköisesti tietokannassa on jo dokumentteja, jotka rikkovat yksikäsitteisyysehdon. Silloin yksikäsitteisyyden takaavaa indeksiä ei muodosteta. Poista päällekkäiset käyttäjänimet, jotta tietokanta on eheässä tilassa, niin indeksi muodostuu ja ehto alkaa toimia.
Sources: 4/osa4c.md:379

## cf-15
Answer: `build:ui`:n shell-komennot (`rm -rf`, `cp -r`) eivät toimi natiivisti Windowsilla. Käytä PowerShell-versiota:

`"build:ui": "@powershell Remove-Item -Recurse -Force dist && cd ../frontend && npm run build && @powershell Copy-Item dist -Recurse ../backend"`

Jos skripti ei vieläkään toimi, tarkista, että terminaali on PowerShell eikä esimerkiksi Command Prompt. Git Bashissa tai muussa Linuxia matkivassa ympäristössä Linuxin kaltaiset komennot voivat toimia sellaisenaan.
Sources: 3/osa3b.md:353-361

## cf-16
Answer: Tyylisäännössä rivinvaihtojen tyypiksi on määritelty `unix`. Kurssi suosittelee Unix-tyyppisiä rivinvaihtoja (`\n`) käyttöjärjestelmästä riippumatta, koska ne ovat yhteensopivia useimpien käyttöjärjestelmien kanssa ja helpottavat yhteistyötä. Konfiguroi Visual Studio Code käyttämään Unix-tyyppisiä rivinvaihtoja.
Sources: 3/osa3d.md:300

## cf-17
Answer: Tokenin tallentaminen local storageen voi olla pienimuotoinen turvallisuusriski, jos sovelluksessa on XSS-aukko. React kuitenkin sanitoi renderöimänsä sisällön. Jos haluaa pelata varman päälle, tokenia ei kannata tallettaa local storageen ainakaan silloin, kun tokenin joutumisella vääriin käsiin olisi traagisia seurauksia.

httpOnly-evästeitä on tarjottu turvallisemmaksi vaihtoehdoksi, koska JavaScript ei pääse niihin käsiksi. SPA-sovelluksessa niiden käyttö ei ole helppoa, vaan se vaatisi erillisen kirjautumisnäkymän. Ne eivät myöskään ole vedenpitäviä, ja joidenkin mukaan ne ovat yhtä "turvattomia" kuin local storage. Tärkeintä on joka tapauksessa ohjelmoida sovellus tavoilla, jotka minimoivat XSS-riskit.
Sources: 5/osa5a.md:636-650

## cf-18
Answer: Pollauksen haitat:
- se aiheuttaa turhaa verkkoliikennettä
- sivu voi alkaa välkkyä, koska komponentti renderöidään uudelleen jokaisen kyselyn yhteydessä ja `result.loading` on hetken tosi, jolloin "loading..." vilahtaa ruudulla

Etuina ovat yksinkertaisuus ja se, että muiden käyttäjien lisäykset näkyvät heti kaikille. Vaihtoehto on `useMutation`-hookin `refetchQueries: [{ query: ALL_PERSONS }]`. Silloin liikennettä syntyy vain tarvittaessa, mutta muiden käyttäjien muutokset eivät siirry kaikille.
Sources: 8/osa8b.md:556-619

## cf-19
Answer: Saat. `createSlice`-funktiolla määritellyissä reducereissa Redux Toolkit käyttää Immer-kirjastoa, joka sallii `state`-argumentin mutatoinnin. Immer muodostaa mutatoidusta tilasta uuden, immutablen tilan, joten immutabiliteetti säilyy. Tilan voi myös palauttaa uutena ilman mutatointia.
Sources: 6/osa6d.md:1916-1932

## cf-20
Answer: Toisen komponentin sisällä määritelty komponentti on Reactin näkökulmasta jokaisessa renderöinnissä aina uusi komponentti. Tämä tekee optimoinnista mahdotonta ja johtaa usein ongelmiin, joten tapa on hyödytön. Indeksin käyttö key-attribuuttina (`notes.map((note, i) => <li key={i}>`) poistaa varoituksen, mutta se ei ole suositeltavaa ja voi aiheuttaa ongelmia. Käytä uniikkia avainta, esimerkiksi `key={note.id}`.
Sources: 1/osa1d.md:1039-1080; 2/osa2a.md:205-234; 2/osa2a.md:319-341

## cf-21
Answer: NOT DOCUMENTED. Dokumentit käsittelevät vain käyttäjätunnus/salasana- ja token-kirjautumista sekä GraphQL-sovelluksen kirjautumistehtävää, eivät Google-kirjautumista.
Sources: 8/osa8d.md:364-388; 7/osa7e.md:431-433

## cf-22
Answer: NOT DOCUMENTED. Express-osuudet käsittelevät middlewareja (esim. requestLogger, unknownEndpoint, errorHandler), mutta eivät pyyntömäärien rajoittamista.
Sources: 3/osa3c.md:794-823; 3/osa3a.md:303-318

## cf-23
Answer: NOT DOCUMENTED. Dokumenteissa Express tarjoaa staattisia tiedostoja `express.static('dist')`-komennolla, mutta käyttäjän lähettämien tiedostojen vastaanottoa tai tallennusta ei kuvata.
Sources: 3/osa3b.md:239-245

## cf-24
Answer: NOT DOCUMENTED. Dokumenteista ei löytynyt ohjeita monikielisyyteen tai kielen vaihtoon.
Sources: none

## cf-25
Answer: NOT DOCUMENTED. MongoDB-osuus käsittelee Atlas-kannan luontia, yhteysosoitetta ja hallintanäkymää, mutta ei varmuuskopiointia tai palautusta.
Sources: 3/osa3c.md:66-191