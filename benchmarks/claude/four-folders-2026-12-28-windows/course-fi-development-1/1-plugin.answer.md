## cf-01
Answer: 100 tehtävää riittää arvosanaan 3 ja 5 opintopisteeseen. Arvosanaan 3 tarvitaan 94 tehtävää ja arvosanaan 4 tarvitaan 105. Laskuun kuuluvat kaikki osien 0–5 tehdyt tehtävät, myös tähdellä merkityt. Hyvä koetulos ei nosta arvosanaa, koska koe ei vaikuta arvosanaan. Virallinen suoritusmerkintä vaatii kuitenkin kokeen läpäisyä, ja siihen riittää 75 % kokeen pisteistä. Kokeeseen pääsee vasta, kun tehtäviä on tarpeeksi 5 opintopisteen suoritukseen.
Sources: 0/osa0a.md:48-67

## cf-02
Answer: Vite näyttää selaimelle vain ympäristömuuttujat, joiden nimi alkaa etuliitteellä `VITE_`. Muut muuttujat pysyvät palvelinpuolella eikä niitä lisätä bundleen. Tämä on tietoinen turvatoimi, joka estää salaisuuksia vuotamasta vahingossa. Nimeä muuttuja siis muotoon `VITE_BACKEND_URL`. `npm run dev` lukee tiedostot `.env` ja `.env.development`, ja `npm run build` lukee tiedostot `.env` ja `.env.production`.
Sources: 7/osa7d.md:307-342

## cf-03
Answer: Kyllä vie. Fly.io ei käytä gitiä, joten `.env`-tiedosto siirtyy palvelimelle ja sen arvot välittyvät sinne. Turvallisempi tapa on luoda hakemiston juureen tiedosto `.dockerignore`, jonka sisältö on `.env`. Tietokannan osoite annetaan silloin komennolla `fly secrets set MONGODB_URI='mongodb+srv://...'`. Jos komento unohtuu, tietokannan osoite on tuotannossa `undefined`.
Sources: 3/osa3c.md:545-559; 3/osa3d.md:89-113

## cf-04
Answer: Lyhyt voimassaoloaika ei riitä, koska token toimii silti voimassaoloajan loppuun asti. Lyhyt aika on kyllä turvallisempi, mutta se vaivaa API:n käyttäjää, koska kirjautuminen on tehtävä useammin. Pääsy saadaan poistettua heti palvelinpuolen sessiolla. Silloin jokaisesta myönnetystä tokenista tallennetaan tieto tietokantaan, ja jokaisen API-pyynnön yhteydessä tarkistetaan, onko käyttöoikeus yhä voimassa. Tämän tavan haitat ovat backendin monimutkaisuus ja pieni suorituskykyhaitta, koska tarkistus tietokannasta on hitaampaa kuin tokenista itsestään. Sessiot tallennetaankin usein nopeaan avain-arvo-tietokantaan, kuten Redisiin.
Sources: 4/osa4d.md:303-314; 5/osa5a.md:636-640

## cf-05
Answer: `getByText` etsii oletuksena elementtiä, jossa on vain annettu teksti eikä mitään muuta. Osalla tekstistä haetaan antamalla lisäoptio: `screen.getByText('teksti', { exact: false })`. Toinen tapa on `await screen.findByText('teksti')`, mutta se palauttaa promisen. Jos elementin puuttumisen ei pidä aiheuttaa poikkeusta, voi käyttää komentoa `queryByText`.
Sources: 5/osa5c.md:206-257

## cf-06
Answer: Muuta tiedostoa `playwright.config.js` näin: `fullyParallel: false` ja `workers: 1`. Silloin testit suoritetaan yksi kerrallaan. Oletuksena ne ajetaan rinnakkain, mikä aiheuttaa ongelmia, kun testit käyttävät samaa tietokantaa. Esimerkissä odotusaika lyhennetään samalla asetuksella `timeout: 3000`.
Sources: 5/osa5d.md:199-211

## cf-07
Answer: `fetch` ei heitä virhettä automaattisesti, vaikka statuskoodi olisi 404 tai 500. Virheenkäsittely on tehtävä itse: tarkista `response.ok`, joka on `true` vain statuskoodeilla 200–299. Jos se on `false`, heitä virhe: `if (!response.ok) { throw new Error('Failed to fetch notes') }`.
Sources: 6/osa6d.md:2230-2238; 6/osa6b.md:369

## cf-08
Answer: TanStack Query hakee datan oletuksena uudelleen, kun ikkuna saa fokuksen. Toiminnon saa pois antamalla `useQuery`-kutsulle option `refetchOnWindowFocus: false`.
Sources: 6/osa6c.md:424-435

## cf-09
Answer: `npm audit fix` ei oletuksena päivitä kirjastoa, jonka major-versionumero on kasvanut. Tällaisen riippuvuuden päivitys voi hajottaa sovelluksen. Kaikki ongelmat korjaa komento `npm audit fix --force`, mutta se tekee myös rikkovia muutoksia. Esimerkissä se asentaisi version `react-scripts@5.0.0`, joka on "breaking change".
Sources: 7/osa7e.md:371-393

## cf-10
Answer: Merkkijono `'application/json'` vaatii, että otsakkeen arvo on täsmälleen tämä. Otsake sisältää kuitenkin muutakin, joten käytä säännöllistä lauseketta: `.expect('Content-Type', /application\/json/)`. Säännöllinen lauseke tarkistaa vain, että arvo sisältää tekstin.
Sources: 4/osa4b.md:122-150

## cf-11
Answer: Anna kyselyn `fetchPolicy`-asetukselle arvo `no-cache`. Saman asetuksen voi antaa myös koko sovellukselle.
Sources: 8/osa8d.md:351

## cf-12
Answer: Oletusresolveri ei riitä, koska tallennetuissa olioissa ei ole kenttää `address`. Tyypin `Person` kentälle `address` tarvitaan oma resolveri, joka palauttaa `{ street: root.street, city: root.city }`. Parametri `root` on käsiteltävä henkilöolio. Muille kentille ei tarvitse kirjoittaa omia resolvereita: `name`, `phone` ja `id` palautetaan oletusresolverilla.
Sources: 8/osa8a.md:546-571

## cf-13
Answer: Suoritukseen tarvitaan vähintään 22 tehtävää. Ne palautetaan osan omaan kurssi-instanssiin palautussovelluksessa, ja kurssi merkitään siellä suoritetuksi. Merkintää ei voida kirjata, ellei ole ilmoittautunut tätä osaa vastaavaan kurssiin. Osan laajuus on 1 op.
Sources: 8/osa8e.md:988-998; 0/osa0a.md:73-75

## cf-14
Answer: Yksikäsitteisyysindeksiä ei muodosteta, jos tietokannassa on jo dokumentteja, jotka rikkovat ehtoa. Poista ensin duplikaatit, esimerkiksi testien kahdesti lisäämät käyttäjät, jotta indeksi muodostuu. Lisäksi Mongoosen validaatiot eivät huomaa indeksin rikkoutumista. Rikkominen tuottaa virheen `MongoServerError` (E11000 duplicate key error) eikä virhettä `ValidationError`, joten virheenkäsittelijää pitää laajentaa.
Sources: 4/osa4c.md:379-381; 4/osa4d.md:287-290

## cf-15
Answer: Skriptin shell-komennot eivät toimi natiivisti Windowsissa. Käytä PowerShell-versiota: `"build:ui": "@powershell Remove-Item -Recurse -Force dist && cd ../frontend && npm run build && @powershell Copy-Item dist -Recurse ../backend"`. Tarkista myös, että terminaalisi on PowerShell eikä esimerkiksi Command Prompt. Git Bashilla tai muulla Linuxia matkivalla ympäristöllä Linux-komennot voivat toimia sellaisenaan. Polut riippuvat frontend- ja backend-hakemistojen sijainnista.
Sources: 3/osa3b.md:353-361

## cf-16
Answer: Tyylisäännössä rivinvaihtojen tyypiksi on määritelty `unix`. Kurssi suosittelee Unix-rivinvaihtoja (`\n`) käyttöjärjestelmästä riippumatta, koska ne toimivat useimmissa käyttöjärjestelmissä ja helpottavat yhteistyötä. Määritä Visual Studio Code käyttämään Unix-tyyppisiä rivinvaihtoja.
Sources: 3/osa3d.md:300

## cf-17
Answer: Tokenin tallentaminen local storageen voi olla pienimuotoinen turvallisuusriski, jos sovelluksessa on XSS-aukko. React kuitenkin sanitoi renderöimänsä sisällön. Jos haluaa pelata varman päälle, tokenia ei kannata tallettaa local storageen ainakaan silloin, kun sen joutumisella vääriin käsiin olisi traagisia seurauksia. httpOnly-evästeitä on tarjottu turvallisemmaksi, koska JavaScript ei pääse tunnisteeseen käsiksi. SPA-sovelluksessa niiden käyttö ei ole helppoa, vaan vaatisi erillisen kirjautumisnäkymän. Ne eivät myöskään ole vedenpitäviä: joidenkin mukaan ne ovat yhtä turvattomia kuin local storage. Tärkeintä on ohjelmoida tavoilla, jotka minimoivat XSS-riskit.
Sources: 5/osa5a.md:642-648

## cf-18
Answer: Pollaus aiheuttaa turhaa verkkoliikennettä. Lisäksi sivu voi välkkyä, koska komponentti renderöidään jokaisen kyselyn jälkeen ja `result.loading` on hetken tosi, jolloin "loading..." vilahtaa. Pollauksen etuja ovat yksinkertaisuus ja se, että muiden lisäämät henkilöt näkyvät heti kaikille. Vaihtoehto on `useMutation`-hookin `refetchQueries: [{ query: ALL_PERSONS }]`. Silloin liikennettä syntyy vain tarvittaessa, mutta muiden käyttäjien muutokset eivät siirry kaikille.
Sources: 8/osa8b.md:558-619

## cf-19
Answer: Saat. `createSlice`-funktiolla määritellyt reducerit käyttävät Immer-kirjastoa, joka sallii `state`-argumentin mutatoinnin. Immer muodostaa mutatoidusta tilasta uuden, immutablen tilan, joten tilamuutosten immutabiliteetti säilyy. Vaihtoehtoisesti reducer voi palauttaa uuden tilan mutatoimatta.
Sources: 6/osa6d.md:1916-1932

## cf-20
Answer: Toisen komponentin sisällä määritelty komponentti on Reactin näkökulmasta jokaisella renderöinnillä uusi komponentti. Siksi Reactin on mahdoton optimoida sitä, ja tapa johtaa usein ongelmiin. Taulukon indeksin käyttäminen key-attribuuttina (`notes.map((note, i) => <li key={i}>…)`) poistaa varoituksen, mutta sitä ei suositella, koska se voi aiheuttaa ongelmia. Käytä yksilöivää avainta, kuten `note.id`.
Sources: 1/osa1d.md:1039-1075; 2/osa2a.md:205-234, 319-341

## cf-21
Answer: NOT DOCUMENTED. Dokumenteissa käsitellään vain käyttäjätunnus- ja tokenpohjaista kirjautumista. Google mainitaan vain PWA-termin yhteydessä.
Sources: 8/osa8d.md:364-388; 7/osa7e.md:431-433; 4/osa4d.md:303-314

## cf-22
Answer: NOT DOCUMENTED. Haku ei löytänyt mitään pyyntömäärien rajoittamisesta. Express-materiaalissa käsitellään vain middlewarejen yleistä käyttöä.
Sources: 3/osa3a.md:802-836; 3/osa3b.md:221-243

## cf-23
Answer: NOT DOCUMENTED. Haku ei löytänyt ohjeita tiedostojen lataukseen tai tallentamiseen backendissä. Dokumenteissa näytetään vain staattisten tiedostojen tarjoaminen `express.static`-middlewarella.
Sources: 3/osa3b.md:235-243; 3/osa3a.md:346-348

## cf-24
Answer: NOT DOCUMENTED. Haku ei löytänyt mitään monikielisyydestä tai kielen vaihtamisesta.
Sources: 1/osa1d.md:1129-1163; 0/osa0a.md:107-125

## cf-25
Answer: NOT DOCUMENTED. Haku ei löytänyt ohjeita varmuuskopiointiin tai palautukseen. MongoDB-materiaalissa käsitellään Atlas-kannan luomista, yhteysosoitetta ja erillistä testikantaa.
Sources: 3/osa3c.md:66-191; 4/osa4b.md:68-83