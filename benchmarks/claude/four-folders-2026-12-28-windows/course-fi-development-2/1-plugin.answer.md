## cf-01
Answer: 100 tehtävää riittää arvosanaan 3 ja 5 opintopisteeseen (raja on 94 tehtävää; arvosanaan 4 tarvitaan 105). Laskuun otetaan mukaan kaikki osien 0–5 tehdyt tehtävät, myös tähdellä merkityt. Koe ei nosta arvosanaa, koska se ei vaikuta arvosanaan lainkaan. Virallinen suoritusmerkintä kuitenkin vaatii kokeen läpäisemistä, ja läpipääsyyn riittää 75 % kokeen pisteistä.
Sources: 0/osa0a.md:44-65

## cf-02
Answer: Vite vie selaimeen vain ne muuttujat, jotka alkavat etuliitteellä `VITE_`. Ilman etuliitettä muuttuja jää palvelinpuolelle eikä päädy bundleen. Tämä on tarkoituksellinen turvallisuusratkaisu, joka estää salaisuuksia vuotamasta vahingossa. Nimeä muuttuja siis uudelleen, esim. `VITE_BACKEND_URL`. Lisäksi `npm run dev` lukee tiedostot `.env` ja `.env.development`, ja `npm run build` lukee tiedostot `.env` ja `.env.production`.
Sources: 7/osa7d.md:307-342

## cf-03
Answer: Kyllä vie. Fly.io ei käytä gitiä, joten myös .env-tiedosto menee palvelimelle. Tietoturvallisempaa on luoda hakemiston juureen tiedosto `.dockerignore`, jossa on rivi `.env`. Tietokannan osoite annetaan silloin komennolla `fly secrets set MONGODB_URI='mongodb+srv://...'`. Renderissä sama muuttuja asetetaan dashboardista.
Sources: 3/osa3c.md:545-563; 3/osa3d.md:89-113

## cf-04
Answer: Lyhyt voimassaoloaika ei poista pääsyä heti. Se vain rajaa ajan, jonka token on käytettävissä: mitä lyhyempi aika, sitä turvallisempaa, mutta käyttäjän on kirjauduttava useammin. Välitön poisto onnistuu palvelinpuolen sessiolla: jokaisesta tokenista tallennetaan tieto tietokantaan, ja jokaisen API-pyynnön yhteydessä tarkistetaan, onko käyttöoikeus yhä voimassa. Tämän tavan haittoja ovat backendin monimutkaistuminen ja pieni suorituskykyhaitta, koska tarkistus tietokannasta on hitaampaa kuin tokenista itsestään. Siksi sessiot talletetaan usein nopeaan avain–arvo-tietokantaan, kuten Redisiin.
Sources: 4/osa4d.md:306-314; 5/osa5a.md:636-640

## cf-05
Answer: `getByText` etsii oletuksena elementtiä, joka sisältää vain annetun tekstin. Osalla tekstistä voi hakea lisäoptiolla, esim. `screen.getByText('Does not work anymore :(', { exact: false })`. Toinen tapa on `await screen.findByText(...)`, mutta huomaa, että `findByText` palauttaa promisen. Jos elementin puuttuminen ei saa aiheuttaa poikkeusta, käytä `queryByText`-komentoa.
Sources: 5/osa5c.md:206-258

## cf-06
Answer: Muuta tiedostoa `playwright.config.js` näin: `fullyParallel: false` ja `workers: 1`. Esimerkissä on lisäksi `timeout: 3000`. Oletuskonfiguraatiolla testit ajetaan rinnakkain, mikä aiheuttaa ongelmia, kun testit käyttävät yhteistä tietokantaa.
Sources: 5/osa5d.md:199-211

## cf-07
Answer: `fetch` ei heitä virhettä automaattisesti, vaikka statuskoodi olisi esim. 404 tai 500. Virheenkäsittely on tehtävä itse: tarkista `response.ok`, joka on true vain statuskoodeilla 200–299, ja heitä virhe, jos se on false (`if (!response.ok) throw new Error(...)`).
Sources: 6/osa6d.md:2230-2240; 6/osa6b.md:369

## cf-08
Answer: TanStack Query päivittää oletuksena vanhentuneet (stale) kyselyt aina, kun ikkunan fokus vaihtuu. Toiminnon saa pois antamalla kyselylle option `useQuery({ queryKey: ['notes'], queryFn: getNotes, refetchOnWindowFocus: false })`.
Sources: 6/osa6c.md:419-435

## cf-09
Answer: `npm audit fix` ei oletuksena päivitä kirjastoa, jonka major-versionumero on kasvanut. Tällainen päivitys voi rikkoa sovelluksen. Kaikki korjaukset breaking changes mukaan lukien tekee `npm audit fix --force`, joka voi esim. asentaa react-scripts@5.0.0:n, mikä on breaking change.
Sources: 7/osa7e.md:369-393

## cf-10
Answer: Kun arvo annetaan merkkijonona, headerin on oltava täsmälleen sama. Todellinen arvo on kuitenkin `application/json; charset=utf-8`. Käytä regexiä `.expect('Content-Type', /application\/json/)`, jolle riittää, että header sisältää merkkijonon.
Sources: 4/osa4b.md:136-152

## cf-11
Answer: Anna kyselyn `fetchPolicy`-asetukselle arvo `no-cache`. Samalla tavalla välimuistin voi kytkeä pois myös koko sovelluksesta.
Sources: 8/osa8d.md:351

## cf-12
Answer: Oletusresolveri ei riitä, koska tallennetuilla olioilla ei ole kenttää `address`. Tyypin `Person` kentälle `address` tarvitaan oma resolveri, joka palauttaa `{ street: root.street, city: root.city }` (tai destrukturoi parametrin muotoon `({ street, city }) => ({ street, city })`). Muita kenttiä (name, phone, id) ei tarvitse kirjoittaa itse, koska ne palautetaan oletusresolverilla.
Sources: 8/osa8a.md:520-642

## cf-13
Answer: Suoritukseen tarvitaan vähintään 22 tehtävää. Tehtävät palautetaan palautussovelluksessa osan omaan kurssi-instanssiin, ja kurssi merkitään siellä suoritetuksi. Suoritusmerkintää ei voida kirjata, ellet ole ilmoittautunut tätä osaa vastaavaan kurssiin. Osa on 1 op (CSM14113).
Sources: 8/osa8e.md:988-998; 0/osa0a.md:73-75

## cf-14
Answer: Yksikäsitteisyysindeksiä ei muodosteta, jos tietokannassa on jo dokumentteja, jotka rikkovat ehdon. Poista duplikaatit, esim. testin kahteen kertaan lisäämät `root`-käyttäjät, ja varmista, että kanta on eheässä tilassa, niin indeksi muodostuu. Duplikaatin lisääminen tuottaa sen jälkeen virheen `MongoServerError` (`E11000 duplicate key error`), jonka voi käsitellä errorHandlerissa statuskoodilla 400.
Sources: 4/osa4c.md:356-397

## cf-15
Answer: Skriptin shell-komennot eivät toimi natiivisti Windowsissa. Käytä PowerShell-versiota: `"build:ui": "@powershell Remove-Item -Recurse -Force dist && cd ../frontend && npm run build && @powershell Copy-Item dist -Recurse ../backend"`. Tarkista, että terminaalisi on PowerShell eikä esim. Command Prompt. Git Bashilla tai muulla Linuxia matkivalla ympäristöllä Linux-komennot saattavat toimia myös Windowsissa. Huomaa lisäksi, että skriptin polut riippuvat frontendin ja backendin hakemistojen sijainnista.
Sources: 3/osa3b.md:350-361

## cf-16
Answer: Tyylisäännössä rivinvaihtojen tyypiksi on määritelty `unix`, ja Unix-rivinvaihtoja (`\n`) suositellaan käyttöjärjestelmästä riippumatta. Konfiguroi Visual Studio Code käyttämään Unix-tyyppisiä rivinvaihtoja.
Sources: 3/osa3d.md:300

## cf-17
Answer: Local storage voi olla pienimuotoinen riski, jos sovelluksessa on XSS-aukko. React kuitenkin sanitoi renderöimänsä sisällön. Jos haluaa pelata varman päälle, tokenia ei kannata tallettaa local storageen ainakaan silloin, kun tokenin joutumisella vääriin käsiin olisi traagisia seurauksia. HttpOnly-evästeitä on tarjottu turvallisemmaksi vaihtoehdoksi, koska JavaScript ei pääse niihin käsiksi. SPA-sovelluksessa niiden käyttö ei ole helppoa, koska se vaatisi erillisen kirjautumisnäkymän. Ne eivät myöskään ole vedenpitäviä, ja joidenkin mukaan ne ovat yhtä turvattomia kuin local storage. Tärkeintä on ohjelmoida tavoilla, jotka minimoivat XSS-riskin.
Sources: 5/osa5a.md:636-650

## cf-18
Answer: Pollaus (`pollInterval`, esim. 2000 ms) on yksinkertainen, ja muiden käyttäjien lisäykset näkyvät heti kaikille. Haittoja ovat turha verkkoliikenne ja sivun välkkyminen: komponentti renderöidään jokaisen kyselyn yhteydessä, ja "loading..."-teksti vilahtaa ruudulla. Vaihtoehto on mutaation `refetchQueries: [{ query: ALL_PERSONS }]`, joka hakee datan vain tarvittaessa. Silloin muiden käyttäjien muutokset eivät kuitenkaan välity.
Sources: 8/osa8b.md:556-619

## cf-19
Answer: Saat. `createSlice`-funktiolla määritellyissä reducereissa Redux Toolkit käyttää Immer-kirjastoa, joka sallii `state`-argumentin mutatoinnin. Immer muodostaa mutatoidusta tilasta uuden, immutablen tilan, joten immutabiliteetti säilyy. Vaihtoehtoisesti reducer voi palauttaa uuden tilan mutatoimatta.
Sources: 6/osa6d.md:1916-1932

## cf-20
Answer: Komponenttia ei pidä koskaan määritellä toisen komponentin sisällä. Tapa on hyödytön ja johtaa usein ongelmiin: React pitää sisäkomponenttia jokaisella renderöinnillä uutena komponenttina, mikä tekee sen optimoinnista mahdotonta. Taulukon indeksi `key`-attribuuttina saa varoituksen katoamaan, mutta sitä ei suositella, koska se voi aiheuttaa ongelmia (antipattern). Käytä uniikkia tunnistetta, esim. `note.id`.
Sources: 1/osa1d.md:1039-1075; 2/osa2a.md:205-234; 2/osa2a.md:319-341

## cf-21
Answer: NOT DOCUMENTED. Materiaali käsittelee vain omaa käyttäjätunnus-, salasana- ja token-kirjautumista; Google-tunnuksella kirjautumista ei mainita.
Sources: 4/osa4d.md:296-316; 8/osa8d.md:364-388; 7/osa7e.md:431-433

## cf-22
Answer: NOT DOCUMENTED. Expressin pyyntömäärien rajoittamisesta (rate limiting) ei löytynyt ohjeita.
Sources: 3/osa3a.md:305-318; 8/osa8e.md:238

## cf-23
Answer: NOT DOCUMENTED. Tiedostojen tai kuvien lataamista Express-backendiin ei käsitellä; materiaalissa tallennetaan vain JSON-dataa MongoDB:hen.
Sources: 3/osa3c.md:214-236; 3/osa3d.md:48

## cf-24
Answer: NOT DOCUMENTED. Monikielisyydestä tai kielen vaihtamisesta ei löytynyt ohjeita.
Sources: none

## cf-25
Answer: NOT DOCUMENTED. Materiaali käsittelee MongoDB Atlasin yhteysosoitetta ja erillistä testikantaa, mutta ei varmuuskopiointia eikä palautusta.
Sources: 3/osa3c.md:66-108; 4/osa4b.md:68-83