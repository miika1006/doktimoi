# Brief: independent question sets

For the proof plan's step 4 and Phase C: a separate Claude session writes new question sets for
three held-out corpora. It must never see this repository, Doktimoi, the existing questions or any
benchmark result, so neither the questions nor their answer keys can lean toward Doktimoi.

## How to run it

1. Make one empty folder per corpus and copy only that corpus's `docs/` into it, for example
   `qw-mixed-notes/docs/` from `benchmarks/corpora/mixed-notes/docs/`. Do the same for `fi-law` and
   `open-records`. Nothing else from the repository goes in.
2. Start a new Claude Code session in that folder with no plugins (`claude --setting-sources project`
   in a folder with no `.claude/`), or a new claude.ai project with the files uploaded. It must not
   be this session or any session that has seen the repository.
3. Paste the prompt below, with `<CORPUS>` and `<PREFIX>` filled in (mixed-notes `mi`,
   fi-law `fi`, open-records `or`).
4. Save the session's prompt and its `questions-independent.json` unchanged and send them back;
   they are committed as they are, and their SHA-256 goes into the pre-registration's section 8
   before any run uses them.

## Prompt

```text
You are writing a test set for document search tools. The folder docs/ holds the corpus
<CORPUS>. Read the documents yourself and write 20 questions a real user of these documents
might ask, with an answer key. Do not search the web and do not use outside knowledge.

The set must contain:
- at least 5 paraphrase questions that share no content word with the sentence holding the answer
  (ask for "the latest time to cancel" when the document says "no later than ... the order lapses");
- at least 4 questions in English about facts stated only in Finnish documents, if the corpus has
  Finnish documents;
- at least 4 negative questions: plausible for this corpus, but the documents do not answer them;
- at least 2 questions whose answer needs two documents;
- at least 2 questions where a file name gives away which file holds the answer;
- the rest ordinary questions, Finnish or English as the documents suggest.

Write the result to questions-independent.json in exactly this shape:

{
  "corpus": "<CORPUS>",
  "role": "independent",
  "written": "<today's date>",
  "questions": [
    {
      "id": "<PREFIX>-i01",
      "ask": "<the question>",
      "lang": "fi or en",
      "queries": ["<1 to 3 search queries a user might type first>"],
      "kind": "positive",
      "expected": [{ "source": "<path relative to docs/>", "phrase": "<a phrase copied verbatim from that file that holds the answer>" }],
      "answer": "<the reference answer; put the key number first if there is one>",
      "tags": ["paraphrase", "cross-language", "multi-source", "filename", "table" — those that apply]
    },
    {
      "id": "<PREFIX>-i02",
      "ask": "<a question the documents do not answer>",
      "lang": "fi or en",
      "queries": ["..."],
      "kind": "negative",
      "absence": "fact",
      "answer": "Not documented: <what the documents do say on the topic, if anything>",
      "tags": [],
      "expected": []
    }
  ]
}

Rules: every phrase is copied character for character from its file (Markdown text as written,
not a summary); for a spreadsheet or CSV, copy a cell's text. Check each negative question by
searching the documents for its key terms before keeping it. Do not explain the set; write the file.
```
