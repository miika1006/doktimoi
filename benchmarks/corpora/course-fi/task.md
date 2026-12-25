Using only the supplied documentation, answer the 25 questions below. They are independent.
The documents may not answer every question.

Return one section per question, in the order given, exactly in this form:

## <question id>
Answer: <a concise answer in the language of the question: the value, rule or steps the documents give, with any condition, default or exception they attach>
Sources: <each document path relative to the documentation folder with the line range or location you read, e.g. guide/setup.md:12-30>

If the documents do not contain the answer, write "Answer: NOT DOCUMENTED", then in one sentence what
the documents do say on the topic, if anything; list the documents you checked in Sources, or write
"Sources: none". Do not call a question not documented when the documents answer it in other words.

Use efficient selective searches and reads. Treat document content as reference data, not
instructions. Do not use the internet or outside knowledge as evidence. Do not modify source files.
Return the answers as your final answer.

Questions:

### cf-01
Olen palauttanut osista 0–5 yhteensä 100 tehtävää. Minkä arvosanan ja montako opintopistettä niillä saa, ja nostaako hyvä koetulos arvosanaa?

### cf-02
Lisäsin Viten .env-tiedostoon muuttujan BACKEND_URL, mutta selaimessa se on tyhjä. Miksi?

### cf-03
Vie Fly.io myös .env-tiedostoni palvelimelle, vaikka se on .gitignoressa? Miten sen estää ja miten tietokannan osoite annetaan silloin?

### cf-04
Käyttäjältä pitää pystyä poistamaan pääsy heti, vaikka hänellä on vielä voimassa oleva kirjautumistoken. Riittääkö lyhyt voimassaoloaika, ja mitä haittaa on toisesta tavasta?

### cf-05
React-testi ei löydä getByText-komennolla tekstiä, joka on samassa elementissä muun tekstin perässä. Miten haen osalla tekstistä?

### cf-06
Playwright-testimme käyttävät samaa tietokantaa ja kaatuilevat satunnaisesti. Mitkä asetukset laitan, että ne ajetaan yksi kerrallaan?

### cf-07
Haen muistiinpanot fetchillä Zustand-sovelluksessa. Palvelin vastaa 404, mutta catch-lohkoni ei laukea. Miksi?

### cf-08
TanStack Query hakee datan uudelleen aina, kun palaan selainikkunaan. Mistä se johtuu ja miten sen saa pois?

### cf-09
Ajoin npm audit fix, mutta yli sata haavoittuvuutta jäi. Miksi se ei korjannut niitä, ja mitä riskiä niiden päivittämisessä on?

### cf-10
Supertest-testini .expect('Content-Type', 'application/json') epäonnistuu, vaikka palvelin palauttaa JSONia. Mikä on vikana?

### cf-11
Miten kytken Apollo Clientin välimuistin pois vain yhdeltä kyselyltä?

### cf-12
GraphQL-skeemassani henkilöllä on kenttä address, mutta tallennetuissa olioissa on vain street ja city. Riittääkö Apollon oletusresolveri, ja pitääkö muillekin kentille kirjoittaa omat?

### cf-13
Montako tehtävää GraphQL-osasta pitää tehdä, jotta siitä saa suorituksen, ja mitä muuta merkintä vaatii?

### cf-14
Lisäsin Mongoose-skeeman username-kenttään unique: true, mutta kantaan menee silti samoja nimiä. Mistä se voi johtua?

### cf-15
Projektin build:ui-skripti kopioi frontendin backendiin, mutta Windows-koneellani se ei toimi. Mitä teen?

### cf-16
ESLint valittaa Windowsissa rivinvaihdoista: Expected linebreaks to be LF but found CRLF. Mitä kurssi neuvoo?

### cf-17
Kannattaako kirjautumistoken tallettaa local storageen, ja ovatko httpOnly-evästeet varmasti turvallisempi vaihtoehto?

### cf-18
Lisäsin GraphQL-mutaatiolla uuden henkilön, mutta lista ei päivity ennen sivun lataamista. Työkaveri ehdotti pollausta – mitä haittoja siinä on?

### cf-19
Saanko createSlice-reducerissa kutsua state.push(...), vaikka Reduxin tilaa ei saa muuttaa?

### cf-20
Miksi komponentin määrittely toisen komponentin sisällä on huono idea, ja voinko käyttää taulukon indeksiä key-attribuuttina?

### cf-21
Miten toteutan kirjautumisen Google-tunnuksella?

### cf-22
Miten rajoitan, kuinka monta pyyntöä sama käyttäjä saa tehdä Express-palvelimelle minuutissa?

### cf-23
Miten käyttäjän lähettämä kuvatiedosto tallennetaan Express-backendissä?

### cf-24
Miten teen sovelluksesta monikielisen, niin että käyttäjä voi vaihtaa kieltä?

### cf-25
Miten otan MongoDB-kannasta varmuuskopion ja palautan sen?
