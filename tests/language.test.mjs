import test from 'node:test';
import assert from 'node:assert/strict';
import { LANGUAGES, addLanguage, detect, languageShares } from '../plugin/skills/doktimoi/scripts/language.mjs';

const samples = {
  fi: ['Laki tulee voimaan 1 päivänä tammikuuta 2026.', 'Lähetys saapui varastoon ja kuitti tarkistettiin.',
    'Toimitusehdot: tavara toimitetaan kahden viikon kuluessa tilauksesta.',
    'Hakemus on jätettävä viimeistään kuukauden kuluttua päätöksen tiedoksisaannista, ja siihen on liitettävä selvitys.'],
  en: ['The kubelet uses liveness probes to know when to restart a container.', 'Meeting notes from the team',
    'If the Pod is evicted, the controller creates a replacement on another node.'],
  sv: ['Lagen träder i kraft den 1 januari 2026 och ska tillämpas på alla avtal.', 'Jag bor i Sverige och arbetar i Stockholm.'],
  de: ['Das Gesetz tritt am 1. Januar 2026 in Kraft und gilt für alle Verträge.', 'Die Prüfung der Unterlagen wird von der Behörde durchgeführt.'],
  fr: ['La loi entre en vigueur le 1er janvier 2026 pour tous les contrats.', 'Les données sont conservées pendant la durée nécessaire à leur traitement.'],
  es: ['La ley entra en vigor el 1 de enero de 2026 para todos los contratos.', 'La información se conserva durante el tiempo necesario para su tratamiento.'],
  et: ['Seadus jõustub 1. jaanuaril 2026 ja seda kohaldatakse kõigile lepingutele.', 'Taotlus tuleb esitada hiljemalt ühe kuu jooksul pärast otsuse teatavaks tegemist.'],
};

test('detect names the language of short sentences in each supported language', () => {
  assert.deepEqual([...LANGUAGES].sort(), Object.keys(samples).sort());
  for (const [lang, texts] of Object.entries(samples)) for (const text of texts) {
    const result = detect(text);
    assert.equal(result.lang, lang, text);
    assert.ok(result.confidence > 0.3 && result.confidence <= 1, text);
  }
});

test('detect is unknown for code, names, numbers and too little text', () => {
  for (const text of ['', 'kubectl get pods -n kube-system', 'Name: Alice Smith', '2026-01-15 | 42 | 17.5', 'Hello world', null, undefined]) {
    assert.deepEqual(detect(text), { lang: 'unknown', confidence: 0 }, String(text));
  }
});

test('detect is unknown for a data table whose codes or names happen to be function words', () => {
  const rows = Array.from({ length: 30 }, (_, i) => `row ${i}: 1="Senegal" | 2="SEN" | 3="${1990 + i}" | 4="${i * 7919}.5"`).join('\n');
  assert.equal(detect(`columns: 1="Country Name" | 2="Country Code" | 3="Year" | 4="Value"\n${rows}`).lang, 'unknown');
  assert.equal(detect(Array(40).fill('Sen').join(' ')).lang, 'unknown');
});

test('detect ignores code, links and template shortcodes around the prose', () => {
  const text = 'Käynnistä palvelu ja tarkista, että se vastaa.\n\n```sh\nif [ -f config.yaml ]; then kubectl apply -f config.yaml; fi\n```\n' +
    'Katso lisätietoja osoitteesta https://example.com/the/docs/for/this {{< glossary_tooltip text="the pod" term_id="pod" >}}.';
  assert.equal(detect(text).lang, 'fi');
});

test('detect names a language from its script', () => {
  assert.equal(detect('Закон вступает в силу с первого января').lang, 'ru');
  assert.equal(detect('Закон набирає чинності з першого січня').lang, 'uk');
  assert.equal(detect('これはテストの文書です。東京で書きました。').lang, 'ja');
  assert.equal(detect('Ο νόμος τίθεται σε ισχύ την πρώτη Ιανουαρίου').lang, 'el');
});

test('detect is deterministic and reads only the start of a long text', () => {
  const long = samples.en[0].repeat(5000) + samples.fi[0].repeat(50000);
  assert.deepEqual(detect(long), detect(long));
  assert.equal(detect(long).lang, 'en');
});

test('languageShares weights languages by text and drops small shares and unknown', () => {
  assert.deepEqual(languageShares({ fi: 920, en: 80 }), [['fi', 92], ['en', 8]]);
  assert.deepEqual(languageShares({ fi: 970, en: 20, sv: 10, unknown: 5000 }), [['fi', 97]]);
  assert.deepEqual(languageShares({ a: 1, b: 1, c: 1, d: 1 }), [['a', 25], ['b', 25], ['c', 25]]);
  assert.deepEqual(languageShares({}), []);
  assert.deepEqual(languageShares(undefined), []);
});

test('addLanguage adds the length of detected text only', () => {
  const weights = addLanguage({}, samples.fi[0]);
  addLanguage(weights, 'kubectl get pods');
  addLanguage(weights, samples.fi[1]);
  assert.deepEqual(weights, { fi: samples.fi[0].length + samples.fi[1].length });
});
