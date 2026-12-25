## cf-01
Answer: 100 tehtävää riittää arvosanaan 3 ja 5 opintopisteeseen. Arvosanaan 3 tarvitaan vähintään 94 tehtävää ja arvosanaan 4 vähintään 105. Kaikki osien 0–5 tehdyt tehtävät lasketaan, myös tähdellä merkityt. Hyvä koetulos ei nosta arvosanaa, koska koe ei vaikuta arvosanaan. Virallinen suoritusmerkintä kuitenkin vaatii kokeen läpäisyä, ja läpäisyyn riittää 75 % kokeen pisteistä. Kokeeseen voi osallistua vasta, kun tehtäviä on tehty riittävästi 5 opintopisteen suoritukseen.
Sources: 0/osa0a.md:48-65

## cf-02
Answer: Selaimessa näkyvien ympäristömuuttujien nimen pitää alkaa etuliitteellä `VITE_`. Ilman etuliitettä muuttuja jää vain palvelinpuolelle eikä päädy bundleen. Tämä on tarkoituksellinen turvallisuusratkaisu, jolla estetään salaisuuksien vuotaminen. Nimeä muuttuja esimerkiksi `VITE_BACKEND_URL` ja lue se koodissa muodossa `import.meta.env.VITE_BACKEND_URL`. `npm run dev` käyttää tiedostoja `.env` ja `.env.development`, ja `npm run build` tiedostoja `.env` ja `.env.production`.
Sources: 7/osa7d.md:307-342

## cf-03
Answer: Kyllä vie. Fly.io ei käytä gitiä, joten myös `.env` siirtyy palvelimelle ja sen arvot välittyvät sinne. Turvallisempi tapa on luoda hakemiston juureen tiedosto `.dockerignore`, jonka sisältö on `.env`. Tietokannan osoite annetaan silloin komennolla `fly secrets set MONGODB_URI='mongodb+srv://...'`.
Sources: 3/osa3c.md:545-561; 3/osa3d.md:87-93

## cf-04
Answer: Lyhyt voimassaoloaika ei poista pääsyä heti. Se vain rajaa ajan, jonka token on käytettävissä. Mitä lyhyempi voimassaolo, sitä turvallisempaa, mutta käyttäjän pitää kirjautua useammin. Välittömästi pääsyn saa poistettua palvelinpuolen sessiolla: jokaisesta myönnetystä tokenista tallennetaan tieto tietokantaan, ja jokaisen API-pyynnön yhteydessä tarkistetaan, onko käyttöoikeus yhä voimassa. Tämän haittoja ovat backendin monimutkaisuus ja pieni vaikutus suorituskykyyn, koska tarkistus tietokannasta on hitaampaa kuin tokenista itsestään. Sessiot tallennetaankin usein esimerkiksi nopeaan Redis-tietokantaan.
Sources: 4/osa4d.md:235-243; 4/osa4d.md:304-312; 5/osa5a.md:636-640

## cf-05
Answer: Anna getByText-komennolle lisäoptio, esimerkiksi `screen.getByText('Does not work anymore :(', { exact: false })`. Toinen tapa on `await screen.findByText(...)`. Huomaa, että findByText palauttaa promisen, toisin kuin muut ByText-komennot.
Sources: 5/osa5c.md:243-257

## cf-06
Answer: Laita tiedostoon `playwright.config.js` asetukset `fullyParallel: false` ja `workers: 1`. Oletuksena testit ajetaan rinnakkain, mikä aiheuttaa ongelmia, kun testit käyttävät yhteistä tietokantaa. Materiaalin esimerkissä odotusaika lyhennetään samalla muutamaan sekuntiin asetuksella `timeout: 3000`.
Sources: 5/osa5d.md:199-211

## cf-07
Answer: fetch ei heitä virhettä automaattisesti, vaikka statuskoodi olisi esimerkiksi 404 tai 500. Silloin `response.ok` on vain `false`, ja se on `true` ainoastaan statuskoodeilla 200–299. Virheenkäsittely pitää tehdä itse, esimerkiksi `if (!response.ok) { throw new Error('Failed to fetch notes') }`.
Sources: 6/osa6b.md:336-375; 6/osa6d.md:2226-2244

## cf-08
Answer: TanStack Query päivittää oletuksena kyselyt, joiden tila on stale, kun ikkunan fokus vaihtuu. Toiminnon saa pois antamalla `useQuery`-kutsulle asetuksen `refetchOnWindowFocus: false`.
Sources: 6/osa6c.md:417-437

## cf-09
Answer: `npm audit fix` ei oletuksena päivitä kirjastoa, jonka major-versionumero on kasvanut, koska sellainen päivitys voi rikkoa sovelluksen. Komento `npm audit fix --force` tekisi päivitykset breaking changeineen. Materiaalin esimerkissä se olisi asentanut react-scriptsin uuden version, mikä todennäköisesti olisi hajottanut kehitysympäristön, joten korjaukset jätettiin myöhemmäksi.
Sources: 7/osa7e.md:369-395

## cf-10
Answer: Kun arvo annetaan merkkijonona, headerin pitää olla täsmälleen sama. Todellinen arvo on kuitenkin `application/json; charset=utf-8`. Käytä regexiä `.expect('Content-Type', /application\/json/)`, jolle riittää, että header sisältää kyseisen merkkijonon.
Sources: 4/osa4b.md:136-150

## cf-11
Answer: Anna kyselyn `fetchPolicy`-asetukselle arvo `no-cache`. Samalla tavalla välimuistin voi kytkeä pois myös koko sovellukselta.
Sources: 8/osa8d.md:351

## cf-12
Answer: Oletusresolveri ei riitä, koska tallennetuilla olioilla ei ole kenttää `address`. Tyypin Person kentälle `address` tarvitaan oma resolveri, esimerkiksi `address: ({ street, city }) => ({ street, city })`. Muille kentille ei tarvitse kirjoittaa omia. Kentät name, phone ja id palautetaan oletusresolverilla, sillä omia resolvereita voi määritellä vain osalle kentistä.
Sources: 8/osa8a.md:509-518; 8/osa8a.md:546-572

## cf-13
Answer: Suoritukseen tarvitaan vähintään 22 tehtävää. Ne palautetaan palautussovelluksessa osan omaan kurssi-instanssiin (fs-graphql). Merkintää varten kurssi pitää merkitä suoritetuksi. Lisäksi pitää olla ilmoittautunut tätä osaa vastaavaan kurssiin, muuten merkintää ei voida kirjata. Osan laajuus on 1 op.
Sources: 8/osa8e.md:988-998; 0/osa0a.md:72-74

## cf-14
Answer: Todennäköisesti uniikki-indeksiä ei ole muodostettu. Jos kannassa on jo dokumentteja, jotka rikkovat yksikäsitteisyysehdon, indeksiä ei luoda. Poista päällekkäiset dokumentit ja varmista, että kanta on eheässä tilassa. Materiaalin esimerkissä testi oli lisännyt käyttäjän root kahdesti. Huomaa myös, että indeksin rikkoutumisesta tulee MongoServerError eikä ValidationError, joten virheenkäsittelijää pitää laajentaa.
Sources: 4/osa4c.md:356-381

## cf-15
Answer: Skriptin shell-komennot eivät toimi Windowsissa natiivisti. Käytä PowerShell-versiota: `"build:ui": "@powershell Remove-Item -Recurse -Force dist && cd ../frontend && npm run build && @powershell Copy-Item dist -Recurse ../backend"`. Tarkista, että kehitysympäristön terminaali on PowerShell eikä esimerkiksi Command Prompt. Git Bashissa tai muussa Linuxia matkivassa terminaalissa Linuxin kaltaiset komennot voivat toimia.
Sources: 3/osa3b.md:355-361

## cf-16
Answer: Kurssi suosittelee Unix-tyyppisiä rivinvaihtoja (\n) käyttöjärjestelmästä riippumatta, koska tyylisäännössä on `linebreak-style: unix`. Konfiguroi Visual Studio Code käyttämään Unix-tyyppisiä rivinvaihtoja materiaalissa linkitetyn ohjeen mukaan.
Sources: 3/osa3d.md:280-300

## cf-17
Answer: Tokenin tallentaminen local storageen voi olla pienimuotoinen turvallisuusriski, jos sovelluksessa on XSS-aukko. React sanitoi renderöimänsä sisällön, joten tämä ei normaalisti ole mahdollista. Jos tokenin joutuminen vääriin käsiin olisi vakavaa, sitä ei kannata tallettaa local storageen. httpOnly-evästeitä on tarjottu turvallisemmaksi ratkaisuksi, koska JavaScript ei pääse niihin käsiksi. Niillä on kuitenkin vaikea toteuttaa SPA-sovellusta, koska kirjautumiseen tarvittaisiin erillinen näkymä. Ne eivät myöskään ole vedenpitäviä: joidenkin mukaan ne ovat yhtä "turvattomia" kuin local storage. Tärkeintä on ohjelmoida tavalla, joka minimoi XSS-riskit.
Sources: 5/osa5a.md:642-648

## cf-18
Answer: Pollauksen haittoja ovat turha verkkoliikenne ja sivun välkkyminen. Komponentti renderöidään uudelleen jokaisen kyselyn yhteydessä, ja koska `result.loading` on hetken tosi, ruudulla vilahtaa teksti loading.... Etuna on, että muiden käyttäjien lisäykset näkyvät kaikille heti. Vaihtoehto on mutaation `refetchQueries: [{ query: ALL_PERSONS }]`, joka tekee kyselyn vain tarvittaessa. Silloin muiden käyttäjien muutokset eivät kuitenkaan siirry kaikille.
Sources: 8/osa8b.md:558-619

## cf-19
Answer: Saat. createSlice-funktiolla määritellyt reducerit käyttävät Immer-kirjastoa, joka sallii state-argumentin mutatoinnin. Immer muodostaa mutatoidusta tilasta uuden, immutablen tilan, joten tilamuutosten immutabiliteetti säilyy. Tilaa voi muuttaa myös palauttamalla uuden tilan.
Sources: 6/osa6d.md:1916-1932

## cf-20
Answer: Toisen komponentin sisällä määritelty komponentti on Reactille jokaisella renderöinnillä uusi komponentti. Se tekee optimoinnin mahdottomaksi ja johtaa usein ongelmiin, joten komponentti määritellään aina ulkopuolella. Taulukon indeksiä (`key={i}`) ei suositella avaimeksi. Se poistaa varoituksen, mutta materiaali kutsuu sitä antipatterniksi, joka voi aiheuttaa ongelmia. Käytä uniikkia avainta, kuten `note.id`.
Sources: 1/osa1d.md:1074-1076; 2/osa2a.md:205-234; 2/osa2a.md:319-341

## cf-21
Answer: NOT DOCUMENTED. Materiaali käsittelee vain omaa käyttäjätunnus/salasana-kirjautumista JWT-tokenilla, ei Google-tunnuksella kirjautumista.
Sources: 8/osa8d.md:372-388; 8/osa8c.md:566-596; 7/osa7e.md:433

## cf-22
Answer: NOT DOCUMENTED. Materiaali käsittelee Expressin reittejä ja middlewareja, mutta ei pyyntömäärien rajoittamista.
Sources: 3/osa3a.md:303-340; 8/osa8e.md:238

## cf-23
Answer: NOT DOCUMENTED. Haku ei löytänyt materiaalista mitään tiedostojen tai kuvien lähettämisestä tai tallentamisesta.
Sources: none

## cf-24
Answer: NOT DOCUMENTED. Haku ei löytänyt materiaalista mitään sovelluksen monikielisyydestä tai kielen vaihtamisesta.
Sources: 1/osa1d.md:1129-1169; 0/osa0a.md:319

## cf-25
Answer: NOT DOCUMENTED. Materiaali kertoo MongoDB Atlasin käyttöönotosta ja yhteydestä Mongoosella, mutta ei varmuuskopioinnista tai palautuksesta.
Sources: 3/osa3c.md:88-191