## cf-01
Answer: Pisterajat ovat 72 tehtävää = arvosana 1, 83 = 2, 94 = 3, 105 = 4 ja 116 = 5. Jokainen raja antaa 5 op. Laskuun otetaan mukaan kaikki osien 0–5 tehtävät, myös tähdellä merkityt. 100 tehtävällä saa siis arvosanan 3 ja 5 op. Hyvä koetulos ei nosta arvosanaa, koska koe ei vaikuta arvosanaan. Virallinen suoritusmerkintä kuitenkin vaatii kokeen läpäisyn, ja siihen riittää 75 % kokeen pisteistä. Kokeeseen pääsee vasta, kun tehtäviä on tehty riittävästi 5 op:n suoritukseen.
Sources: 0/osa0a.md:48-65

## cf-02
Answer: Selaimelle näkyvien ympäristömuuttujien nimen täytyy alkaa etuliitteellä `VITE_`. Ilman etuliitettä muuttuja jää vain palvelinpuolelle, eikä sitä sisällytetä bundleen. Tämä on tietoinen turvatoimi, joka estää salaisuuksia vuotamasta vahingossa. Nimeä muuttuja siis esimerkiksi `VITE_BACKEND_URL`. Vite valitsee tiedostot moden mukaan: `npm run dev` käyttää tiedostoja `.env` ja `.env.development`, `npm run build` tiedostoja `.env` ja `.env.production`.
Sources: 7/osa7d.md:307-342

## cf-03
Answer: Vie. Fly.io ei käytä gitiä, joten myös `.env` siirtyy palvelimelle ja sen arvot välittyvät sinne. Tietoturvallisempaa on tehdä hakemiston juureen tiedosto `.dockerignore`, jonka sisältö on `.env`. Tietokannan osoite annetaan silloin komennolla `fly secrets set MONGODB_URI='mongodb+srv://...'`. Renderissä sama muuttuja määritellään dashboardista.
Sources: 3/osa3c.md:545-563

## cf-04
Answer: Lyhyt voimassaoloaika ei poista pääsyä heti. Mitä lyhyempi voimassaolo, sitä turvallisempaa, mutta token on silti käytettävissä rajallisen ajan. Lisäksi käyttäjän täytyy kirjautua useammin. Välittömään poistoon tarvitaan palvelinpuolen sessio: API tallettaa tietokantaan tiedon jokaisesta myönnetystä tokenista ja tarkistaa jokaisen pyynnön yhteydessä, onko käyttöoikeus yhä voimassa. Tämän tavan haittoja ovat backendiin tuleva monimutkaisuus ja pieni suorituskykyvaikutus, koska tarkistus tietokannasta on hitaampi kuin tokenista itsestään. Siksi sessiot talletetaan usein nopeaan avain-arvo-tietokantaan, kuten Redisiin.
Sources: 4/osa4d.md:306-312; 5/osa5a.md:636-640

## cf-05
Answer: `getByText` etsii oletuksena elementtiä, joka sisältää vain annetun tekstin eikä mitään muuta. Osalla tekstistä haetaan lisäoptiolla, esim. `screen.getByText('Does not work anymore :(', { exact: false })`. Toinen tapa on käyttää komentoa `findByText`.
Sources: 5/osa5c.md:204-251

## cf-06
Answer: Laita tiedostoon `playwright.config.js` asetukset `fullyParallel: false` ja `workers: 1`. Oletuskonfiguraatiolla testit ajetaan rinnakkain, mikä aiheuttaa ongelmia, kun testit käyttävät yhteistä tietokantaa. Esimerkissä odotusaika on lisäksi lyhennetty asetuksella `timeout: 3000`.
Sources: 5/osa5d.md:199-211

## cf-07
Answer: `fetch` ei heitä virhettä automaattisesti, vaikka statuskoodi olisi esimerkiksi 404. Virheenkäsittely täytyy tehdä itse, esim. `if (!response.ok) { throw new Error('Failed to fetch notes') }`. Vasta tämän jälkeen vastaus muunnetaan JSON-muotoon.
Sources: 6/osa6d.md:2230-2240; 6/osa6b.md:369

## cf-08
Answer: Oletuksena TanStack Query päivittää kyselyt, joiden tila on stale, kun window focus vaihtuu. Toiminnon saa pois kyselykohtaisella asetuksella `refetchOnWindowFocus: false`, esim. `useQuery({ queryKey: ['notes'], queryFn: getNotes, refetchOnWindowFocus: false })`.
Sources: 6/osa6c.md:418-435

## cf-09
Answer: `npm audit fix` ei oletuksena päivitä kirjastoa, jonka major-versionumero on kasvanut. Siksi haavoittuvuuksia jää (esimerkissä 104). Tällaisen riippuvuuden päivitys voi hajottaa sovelluksen. Kaikki ongelmat, myös rikkovat muutokset, korjaa `npm audit fix --force`.
Sources: 7/osa7e.md:369-385

## cf-10
Answer: Merkkijonolla verrattaessa headerin arvon täytyy olla täsmälleen sama. Todellinen arvo on kuitenkin `application/json; charset=utf-8`. Käytä siksi regexiä `.expect('Content-Type', /application\/json/)`, joka hyväksyy headerin, joka sisältää merkkijonon.
Sources: 4/osa4b.md:134-152

## cf-11
Answer: Anna kyselyn välimuistin käyttöä ohjaavalle `fetchPolicy`-optiolle arvo `no-cache`. Saman voi tehdä myös koko sovellukselle.
Sources: 8/osa8d.md:351

## cf-12
Answer: Oletusresolveri ei riitä, koska talletetuilla olioilla ei ole kenttää `address`. Tyypin `Person` kentälle `address` lisätään oma resolveri: `Person: { address: (root) => ({ street: root.street, city: root.city }) }`. Muut kentät (`name`, `phone`, `id`) toimivat edelleen oletusresolverilla, joten niille ei tarvitse kirjoittaa omia.
Sources: 8/osa8a.md:520-590

## cf-13
Answer: Suoritukseen tarvitaan vähintään 22 tehtävää. Tehtävät palautetaan palautussovelluksessa osan omaan kurssi-instanssiin, ja kurssi merkitään siellä suoritetuksi. Suoritusmerkintää ei voida kirjata, ellet ole ilmoittautunut osaa vastaavaan kurssiin. Osa 8 on laajuudeltaan 1 op.
Sources: 8/osa8e.md:988-998; 0/osa0a.md:72-74

## cf-14
Answer: Jos tietokannassa on jo dokumentteja, jotka rikkovat yksikäsitteisyysehdon, indeksiä ei muodosteta. Poista duplikaatit, jotta tietokanta on eheässä tilassa. Silloin indeksi muodostuu ja koodi toimii.
Sources: 4/osa4c.md:379

## cf-15
Answer: Skriptin shell-komennot eivät toimi natiivisti Windowsilla. Käytä PowerShell-versiota: `"build:ui": "@powershell Remove-Item -Recurse -Force dist && cd ../frontend && npm run build && @powershell Copy-Item dist -Recurse ../backend"`. Tarkista myös, että terminaalisi on PowerShell eikä esimerkiksi Command Prompt. Git Bashissa tai muussa Linuxia matkivassa ympäristössä Linux-komennot saattavat toimia sellaisinaan. Polut riippuvat frontendin ja backendin hakemistojen sijainnista.
Sources: 3/osa3b.md:350-361

## cf-16
Answer: Tyylisäännössä rivinvaihtojen tyyppi on `unix`. Kurssi suosittelee Unix-tyyppisiä rivinvaihtoja (`\n`) käyttöjärjestelmästä riippumatta. Konfiguroi Visual Studio Code käyttämään Unix-tyyppisiä rivinvaihtoja.
Sources: 3/osa3d.md:300

## cf-17
Answer: Tokenin tallennus local storageen voi olla pienimuotoinen turvallisuusriski, jos sovelluksessa on XSS-aukko. React sanitoi renderöimänsä sisällön, joten aukkoa ei normaalisti pitäisi olla. Varman päälle pelaava ei tallenna tokenia local storageen, ainakaan jos tokenin joutuminen vääriin käsiin olisi traagista. httpOnly-evästeitä on tarjottu turvallisemmaksi, koska JavaScript ei pääse niihin käsiksi. Ne eivät kuitenkaan ole vedenpitäviä, ja joidenkin mukaan ne ovat yhtä "turvattomia" kuin local storage. Lisäksi niiden käyttö SPA-sovelluksessa on vaikeaa ja vaatisi erillisen kirjautumisnäkymän. Tärkeintä on ohjelmoida tavoilla, jotka minimoivat XSS-riskin.
Sources: 5/osa5a.md:636-648

## cf-18
Answer: Pollauksessa kysely tehdään palvelimelle toistuvasti, esim. `pollInterval: 2000`. Haittoja on kaksi: turha verkkoliikenne ja sivun välkkyminen. Välkkyminen johtuu siitä, että komponentti renderöidään uudelleen jokaisen kyselyn yhteydessä ja `loading...`-teksti vilahtaa ruudulla. Hyviä puolia ovat yksinkertaisuus ja se, että muiden käyttäjien lisäykset näkyvät heti kaikille. Vaihtoehto on mutaation `refetchQueries: [{ query: ALL_PERSONS }]`.
Sources: 8/osa8b.md:556-617

## cf-19
Answer: Saat. `createSlice`-reducerit käyttävät Immer-kirjastoa, joka sallii `state`-argumentin mutatoinnin. Immer muodostaa mutatoidusta tilasta uuden, immutablen tilan, joten immutabiliteetti säilyy. Tilaa voi muuttaa myös mutatoimatta palauttamalla uuden tilan.
Sources: 6/osa6d.md:1916-1932

## cf-20
Answer: Toisen komponentin sisällä määritelty komponentti on Reactin näkökulmasta jokaisella renderöinnillä uusi komponentti. Tapa on hyödytön, johtaa usein ongelmiin ja tekee optimoinnista Reactille mahdotonta. Taulukon indeksin käyttö key-attribuuttina poistaa kyllä varoituksen, mutta se ei ole suositeltavaa ja voi aiheuttaa ongelmia (antipattern). Avaimena kannattaa käyttää uniikkia arvoa, kuten `note.id`.
Sources: 1/osa1d.md:1075; 2/osa2a.md:205-234; 2/osa2a.md:319-341

## cf-21
Answer: NOT DOCUMENTED. Dokumentit käsittelevät vain käyttäjätunnus- ja salasanakirjautumista token-pohjaisesti (esim. GraphQL-tehtävä 8.18); Google-kirjautumista ei mainita.
Sources: 8/osa8d.md:370-388; 7/osa7e.md:431-433

## cf-22
Answer: NOT DOCUMENTED. Express-palvelimen pyyntömäärän rajoittamisesta (rate limiting) ei löytynyt ohjeita.
Sources: 3/osa3a.md:305-318; 8/osa8e.md:238

## cf-23
Answer: NOT DOCUMENTED. Materiaali käsittelee vain JSON-datan lähettämistä palvelimelle (Axios, Postman); tiedostojen tai kuvien tallennusta ei mainita.
Sources: 3/osa3a.md:567-569; 2/osa2d.md:52

## cf-24
Answer: NOT DOCUMENTED. Monikielisyydestä tai kielen vaihtamisesta ei löytynyt mitään; hakusana "käännös" osuu vain JSX:n kääntämiseen JavaScriptiksi.
Sources: 1/osa1a.md:208-230

## cf-25
Answer: NOT DOCUMENTED. Dokumentit kertovat MongoDB Atlaksen käyttöönotosta ja yhdistämisestä Mongoosella, mutta varmuuskopioinnista ja palautuksesta ei ole ohjeita.
Sources: 3/osa3c.md:106-191