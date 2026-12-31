## cf-01
Answer: 100 tehtävää riittää arvosanaan 3 ja 5 opintopisteeseen. Raja on 94 tehtävää arvosanalle 3 ja 105 tehtävää arvosanalle 4. Laskuun otetaan mukaan kaikki osien 0–5 tehdyt tehtävät, myös tähdellä merkityt. Koetulos ei nosta arvosanaa, koska koe ei vaikuta arvosanaan. Virallinen suoritusmerkintä kuitenkin vaatii kokeen läpäisyn. Kokeeseen pääsee vasta, kun tehtäviä on tarpeeksi 5 opintopisteeseen, ja läpäisyyn riittää 75 % pisteistä.
Sources: 0/osa0a.md:48-65

## cf-02
Answer: Viten muuttuja näkyy selaimessa vain, jos sen nimi alkaa etuliitteellä `VITE_`. Ilman etuliitettä muuttuja jää vain palvelinpuolelle, eikä sitä viedä bundleen. Tämä on tarkoituksellinen turvallisuusratkaisu, joka estää salaisuuksia vuotamasta vahingossa. Nimeä muuttuja siis esimerkiksi `VITE_BACKEND_URL`. Huomaa myös tiedostot: `npm run dev` lukee tiedostot `.env` ja `.env.development`, ja `npm run build` lukee tiedostot `.env` ja `.env.production`.
Sources: 7/osa7d.md:307-342

## cf-03
Answer: Kyllä vie. Fly.io ei käytä gitiä, joten myös `.env` siirtyy palvelimelle ja sen arvot välittyvät sinne. Tietoturvallisempaa on luoda hakemiston juureen tiedosto `.dockerignore`, jonka sisältö on `.env`. Tietokannan osoite annetaan silloin komennolla `fly secrets set MONGODB_URI='mongodb+srv://...'`. Renderissä sama muuttuja asetetaan dashboardin kautta.
Sources: 3/osa3c.md:545-563

## cf-04
Answer: Lyhyt voimassaoloaika ei estä pääsyä heti. Se vain rajaa ajan, jonka väärissä käsissä oleva tai estetyn käyttäjän token toimii. Mitä lyhyempi aika, sitä turvallisempaa, mutta käyttäjän pitää kirjautua useammin. Pääsyn saa poistettua välittömästi palvelinpuolen sessiolla: jokaisesta myönnetystä tokenista tallennetaan tieto tietokantaan, ja jokaisen API-pyynnön yhteydessä tarkistetaan, onko käyttöoikeus yhä voimassa. Tämän tavan haittoja ovat backendiin tuleva lisämonimutkaisuus ja pieni vaikutus suorituskykyyn, koska tarkistus tietokannasta on hitaampaa kuin tokenista itsestään. Sessiot tallennetaan usein nopeaan avain-arvo-tietokantaan, kuten Redisiin.
Sources: 4/osa4d.md:306-312; 5/osa5a.md:636-640

## cf-05
Answer: Anna komennolle lisäoptio: `screen.getByText('...', { exact: false })`. Silloin haku löytää elementin, joka *sisältää* tekstin. Toinen vaihtoehto on komento `findByText`.
Sources: 5/osa5c.md:228-251

## cf-06
Answer: Laita tiedostoon `playwright.config.js` asetukset `fullyParallel: false` ja `workers: 1`. Oletuksena testit ajetaan rinnakkain, mikä aiheuttaa ongelmia, kun testit käyttävät yhteistä tietokantaa. Kehityksen aikana kurssi lyhentää lisäksi odotusaikaa asetuksella `timeout: 3000`.
Sources: 5/osa5d.md:199-211

## cf-07
Answer: `fetch` ei heitä virhettä automaattisesti, vaikka vastauksen statuskoodi olisi 404 tai 500. Virheenkäsittely pitää tehdä itse: tarkista `response.ok`, joka on true vain statuskoodeilla 200–299. Jos se on false, heitä virhe, esimerkiksi `if (!response.ok) { throw new Error('Failed to fetch notes') }`.
Sources: 6/osa6d.md:2230-2240; 6/osa6b.md:369

## cf-08
Answer: TanStack Query hakee datan oletuksena uudelleen, kun palaat toiselta välilehdeltä sovelluksen välilehdelle. Sen saa pois antamalla `useQuery`-kutsuun option `refetchOnWindowFocus: false`.
Sources: 6/osa6c.md:417-437

## cf-09
Answer: `npm audit fix` ei oletuksena päivitä kirjastoa versioon, jonka major-versionumero on kasvanut. Siksi osa haavoittuvuuksista jää. Kaikki korjaukset, myös rikkovat muutokset, saa komennolla `npm audit fix --force`. Riski on, että major-version päivitys voi hajottaa sovelluksen. Esimerkissä korjaus olisi asentanut react-scripts@5.0.0:n, joka on breaking change.
Sources: 7/osa7e.md:369-393

## cf-10
Answer: Kun arvo annetaan merkkijonona, headerin pitää olla täsmälleen sama. Todellinen arvo on kuitenkin `application/json; charset=utf-8`. Käytä siksi regexiä: `.expect('Content-Type', /application\/json/)`. Regexille riittää, että header sisältää merkkijonon.
Sources: 4/osa4b.md:136-152

## cf-11
Answer: Anna kyselylle välimuistia ohjaavan `fetchPolicy`-asetuksen arvoksi `no-cache`. Saman voi tehdä myös koko sovellukselle.
Sources: 8/osa8d.md:351

## cf-12
Answer: Oletusresolveri ei riitä kentälle `address`. Se palauttaa olion samannimisen kentän arvon `root`-parametrin kautta, eikä tallennetuissa olioissa ole kenttää `address`. Kirjoita tyypin `Person` kentälle `address` oma resolveri, esimerkiksi `address: ({ street, city }) => ({ street, city })`. Muille kentille (name, phone, id) ei tarvitse kirjoittaa omia resolvereita. Omia resolvereita voi määritellä vain osalle kentistä, ja oletusresolveri hoitaa loput.
Sources: 8/osa8a.md:478-571; 8/osa8a.md:620-642

## cf-13
Answer: Suoritukseen tarvitaan vähintään 22 tehtävää. Ne palautetaan palautussovelluksessa osan omaan kurssi-instanssiin (fs-graphql). Lisäksi kurssi pitää merkitä palautussovelluksessa suoritetuksi. Suoritusmerkintää ei voida kirjata, ellet ole ilmoittautunut osaa vastaavaan kurssiin. Osa 8 on 1 opintopisteen laajuinen.
Sources: 8/osa8e.md:988-998; 0/osa0a.md:73

## cf-14
Answer: Yksikäsitteisyysindeksiä ei muodosteta, jos tietokannassa on jo dokumentteja, jotka rikkovat ehdon. Varmista siis, että kanta on eheä, ja poista ensin päällekkäiset dokumentit. Kurssin esimerkissä testi oli lisännyt käyttäjän root kahdesti, ja ne piti poistaa, jotta indeksi muodostui.
Sources: 4/osa4c.md:379

## cf-15
Answer: Skriptin shell-komennot eivät toimi natiivisti Windowsissa, koska PowerShell käyttää eri komentoja. Käytä Windowsissa tätä muotoa:
`"build:ui": "@powershell Remove-Item -Recurse -Force dist && cd ../frontend && npm run build && @powershell Copy-Item dist -Recurse ../backend"`
Jos tämäkään ei toimi, tarkista, että kehitysympäristösi terminaali on PowerShell eikä esimerkiksi Command Prompt. Git Bashissa tai muussa Linuxia matkivassa terminaalissa Linux-tyyppiset komennot saattavat toimia.
Sources: 3/osa3b.md:355-361

## cf-16
Answer: Tyylisäännössä rivinvaihtojen tyypiksi on määritelty unix. Kurssi suosittelee Unix-tyyppisiä rivinvaihtoja (\n) käyttöjärjestelmästä riippumatta, ja neuvoo konfiguroimaan Visual Studio Coden käyttämään niitä esimerkiksi linkitetyn ohjeen mukaan.
Sources: 3/osa3d.md:300

## cf-17
Answer: Local storage voi olla pienimuotoinen turvallisuusriski, jos sovelluksessa on XSS-aukko. Normaalisti Reactissa tämä ei pitäisi olla mahdollista, koska React sanitoi renderöimänsä sisällön. Jos haluaa pelata varman päälle, tokenia ei kannata tallentaa local storageen ainakaan silloin, kun tokenin joutuminen vääriin käsiin olisi vakava asia. HttpOnly-evästeitä on tarjottu turvallisemmaksi vaihtoehdoksi, koska JavaScript ei pääse niihin käsiksi. Ne eivät kuitenkaan ole vedenpitäviä, ja joidenkin mukaan ne ovat yhtä "turvattomia" kuin local storage. Lisäksi niitä on vaikea käyttää SPA-sovelluksissa, koska ne vaatisivat erillisen kirjautumisnäkymän. Tärkeintä on ohjelmoida tavoilla, jotka minimoivat XSS-riskin.
Sources: 5/osa5a.md:636-650

## cf-18
Answer: Pollaus on yksinkertaista, ja muiden käyttäjien lisäykset näkyvät kaikille. Haittoina ovat turha verkkoliikenne ja sivun mahdollinen välkkyminen. Komponentti renderöidään uudelleen jokaisella kyselyllä, ja `result.loading` on hetken tosi, jolloin ruudulla vilahtaa "loading...". Vaihtoehto on `useMutation`-hookin `refetchQueries: [{ query: ALL_PERSONS }]`. Se tekee kyselyjä vain tarpeen mukaan, mutta muiden käyttäjien muutokset eivät silloin välity.
Sources: 8/osa8b.md:556-619

## cf-19
Answer: Saat. `createSlice`-reducerit käyttävät Immer-kirjastoa, joka sallii `state`-argumentin mutatoinnin reducerin sisällä. Immer muodostaa mutatoidusta tilasta uuden, immutablen tilan, joten tilamuutokset pysyvät immutableina.
Sources: 6/osa6d.md:1916-1930

## cf-20
Answer: Komponenttia ei pidä koskaan määritellä toisen komponentin sisällä, koska se on hyödytöntä ja johtaa usein ongelmiin. React pitää sisällä määriteltyä komponenttia joka renderöinnillä uutena komponenttina, mikä tekee optimoinnin mahdottomaksi. Taulukon indeksin käyttö key-attribuuttina poistaa kyllä varoituksen, mutta se ei ole suositeltavaa ja voi aiheuttaa ongelmia. Käytä uniikkia avainta, kuten `note.id`.
Sources: 1/osa1d.md:1039-1075; 2/osa2a.md:203-234; 2/osa2a.md:319-341

## cf-21
Answer: NOT DOCUMENTED. Materiaali käsittelee vain käyttäjätunnus- ja token-pohjaista kirjautumista; Google mainitaan vain PWA-termin yhteydessä.
Sources: 8/osa8d.md:370-388; 7/osa7e.md:431-433; 4/osa4d.md:296-316

## cf-22
Answer: NOT DOCUMENTED. Pyyntömäärien rajoittamista Express-palvelimella ei käsitellä; haku löysi vain Viten proxy-asetuksen ja Fetch APIn.
Sources: 7/osa7d.md:286-305; 6/osa6d.md:2181-2184

## cf-23
Answer: NOT DOCUMENTED. Materiaali käsittelee kuvia vain siinä, miten selain hakee kuvan palvelimelta HTTP GET -pyynnöllä; tiedostojen lataamista Express-backendiin ei käsitellä.
Sources: 0/osa0b.md:38-75

## cf-24
Answer: NOT DOCUMENTED. Monikielisyyttä tai kielen vaihtoa ei käsitellä; haku löysi vain kielimallien käyttöä koskevan osion.
Sources: 1/osa1d.md:1127-1169

## cf-25
Answer: NOT DOCUMENTED. MongoDB-osiot käsittelevät Atlas-kannan luomista, yhteysosoitetta ja kokoelmien selaamista hallintanäkymässä, mutta eivät varmuuskopiointia tai palautusta.
Sources: 3/osa3c.md:106-191; 4/osa4b.md:68-83