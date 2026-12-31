# Planning and case-fit analysis

Find the product overview and architecture by filename, heading or a targeted
search. Give each requirement its own `--ask` in a v1 batch so a popular topic
cannot crowd out another. Group alternate phrasings of one fact in that
question’s JSON `queries` list. Reuse evidence that still applies.

## Gap analysis

Keep customer requirements, meeting notes, released capabilities and roadmap
items separate. Classify each requirement as:

- Supported: cite the current capability and its conditions.
- Requires configuration/integration: cite the extension mechanism and the
  remaining work.
- Documented gap: cite the explicit incompatibility or unsupported capability.
- Unknown: documentation is missing, ambiguous or conflicting; state what to
  verify. Even a reliable absence signal shows only that the documents do not
  say; it never proves lack of support.

Quote the decisive range, not whole documents, with limits, roles,
prerequisites, versions and exceptions. A planned feature is not released, and a
customer requirement is not evidence of support.

## Feature planning and source repositories

Map the feature to documented components, data ownership, integrations and
security rules. Keep repo URLs and code paths from excerpts: they show where to
inspect, not current code behavior. Cite the documentation and label proposals
as proposals. If the task requires implementation verification, read only the
relevant files with the host's read-only repository tools within the user's
scope; never clone or index every linked repository.

When references conflict, retrieve both and explain the conflict, preferring
explicit version/release scope over filenames or scores. The first four results
are not exhaustive: broaden only for unresolved requirements, then list the
remaining uncertainties.


## v1 retrieval

For independent prose questions, use `batch ROOT --ask "delivery fee" --ask "return window"`.
Each `--ask` sets both `ask` and its single query. The same v1 limits apply
(1–40 questions, up to 512 characters each).
Up to 20 questions share 6,000 tokens and 20,000 bytes. A longer batch may print more, up to
8,400 tokens and 28,000 bytes, unless `--budget` is set.
Use `--path` or `--exclude` to scope the whole batch. Keep shell operators and
expansions out of literal arguments. Only indexed folders qualify for automatic
approval. Use index-relative paths with `/` for filters.

In multi-question `--ask` output, `[Lines 2,7] Orders > Returns` gives the
headings on lines 2 and 7 of the cited file. Consecutive Markdown levels may
omit their `#` markers. An excerpt that refers back to a named setting can
include the preceding paragraph under the same heading if both fit.
`[Same text: 4 = 9 under Returns]` means
that line 4 also appears at line 9 in that file. Cite the line whose heading
matches the question. Use the full path and line range in the citation.

For alternate terms, individual scopes, records or reference reads, pass an
object to `batch ROOT --requests JSON` or supply JSON on stdin (a leading byte
order mark is ignored). Use [shell quoting](index.md#json-arguments). Keep
`--ask`, `--requests` and `--small` separate. `read ROOT "ref" ...` expands
cited evidence. Legacy JSON arrays retain their existing search semantics.

| Field | Meaning |
| --- | --- |
| `v`, `questions` | Version 1 and 1–40 questions in answer order. Each needs a nonempty `ask`. |
| `paths`, `exclude` | Per-question literal root-relative files or folders, intersected with CLI scope; they match whole path components, so `docs` does not cover `docs.md`. Exclusions combine. |
| `queries`, `refs` | Use up to four phrasings for prose (default `ask`), and/or read 1–20 returned references in the same question. |
| `lookup` | Select a complete literal `value` for `field` in selector `in`; `where` as for `compare`. Several matches with one ask word equal to one match's value (a year) select that match, marked `where <field>=<value> from the ask`. Without a match, `no_exact_value` cites records whose longer value contains the wanted words, and `no_evidence` names the values the looked-up record has for the unmatched `where` field. |
| `compare` | Compute `op` (`min` or `max`) for numeric `field` across selector `in`, optionally with `unit`; `where` (`{"year": "2025"}`, up to 4 fields) keeps only records whose field holds that whole value. Of more than five compared records the five nearest the result are shown. |
| `join` | After lookup or comparison, match the selected record's `left` field to the whole `right` field in target selector `in`; `where` as for `compare` keeps one row of a target with a row per year or category. Every target record should carry the `right` label (check `files`); keep `in` to those files. |
| `calculate` | With `join`: `op` (`divide` or `subtract`) of field `left` of the first record and field `right` of the joined record, as in GDP per person or growth since last year. The answer line shows both operands and the result; `subtract` adds the percentage of a positive `right`. |
| `asOf`, `editions` | Supply both. A calendar date (YYYY-MM-DD) or record field selects 1–4 document families. One file is one edition with a single `start` date (one file per effective date). Each family uses `in`, effective `start`, optional inclusive `end`, optional observed `match`, and optional `charge`. |
| `fingerprints`, `known` | Ask for fingerprints with `fingerprints:true`. Send up to 20 in envelope `known` only while their **full excerpts** are still in context. |

Choose one base action per question. Selectors take `paths`, lowercase `formats`
or both. A field label is a literal string or 1–4 aliases. A selector list
has up to 20 entries. Text fields have at most 512 characters, and the whole
object has at most 16 KiB of UTF-8. Start with source-language alternatives
and format selectors if labels are unfamiliar. Inspect returned source shapes
and retry with the observed field label. Preserve identifier punctuation and
leading zeroes.

```json
{
  "v": 1,
  "questions": [{
    "ask": "Which form has the most cases, and what charge applied on its shipping date?",
    "compare": {"op": "max", "in": {"paths": ["forms"]}, "field": "Cases", "unit": "case"},
    "join": {"left": "Tag", "in": {"paths": ["logbook"]}, "right": "Tag"},
    "asOf": {"field": "@date"},
    "editions": [
      {"in": {"paths": ["policies"]}, "start": "Applies", "match": "Color"},
      {"in": {"paths": ["rates"]}, "start": "From",
       "charge": {"row": "Class", "rate": "GBP / case", "cap": "Max GBP / tag",
                  "currency": "GBP", "group": "Tag"}}
    ]
  }]
}
```

Paths and field labels above are placeholders. Take folders and labels from the
`fields:` lines of `files`, unchanged and in the sources' language.

Here the quantity and unit come from the comparison. For a lookup, or to
override that quantity, supply both `charge.quantity` (field label) and
`charge.unit`. Each calculation needs a row category, unit rate, group cap,
currency and grouping field. Use the original governing paragraph to interpret
conditional arithmetic. Open the source visual of OCR operands only when the
answer line ends with `inspect`.

`Q1 complete` identifies a determinate finite operation. `evidence` supplies
passages or conditional arithmetic for interpretation. `ambiguous` exposes
competing values and sources. `partial unknown_path` calls for a corrected
scope. For `partial output_cap`, check which facts are still missing before
reading the indicated reference or rerunning the question alone. `output_cap +N lower-ranked` means the best-ranked passages
were printed; read the next one only for a point they leave open.
`partial unknown_field` lists the labels that exist. `partial obsolete_ref` needs fresh discovery. An unreadable
operand requires its visual. `OCR operands confidence N` gives the lowest OCR
confidence of the operands' pages and lines, or of a line of their passage read with
less than 80; below 95 or when unknown the line ends with `inspect` and that image,
otherwise it ends with `no image check needed`.
`partial missing_unit` names the `unit` to add to the request. `no_evidence` records an exhaustive miss and
requires separate documentation before claiming a product gap. A well-formed
request may exit zero with partial answers. Inspect every question line. A first
line `All questions: partial <reason>` names incomplete coverage shared by every
question; it applies to each answer, and a question without evidence of its own
then reads `partial coverage`.

When no passage matches every term, `In no source as typed` describes a spelling
in the indexed text within scope. Other terms may still have matches.
`Possible spelling` points to two words separated by a space or hyphen in a
matching passage. Check whether they actually refer to the requested subject.
`No two-word form` covers that split within indexed passages. It says nothing
about synonyms, alternative names or text that was not extracted.
A prose batch may include the only line mentioning a term as a separate
citation. For a match under a relevant heading it can also include the opening
of a neighbouring section under the same topic. This extra context favours
distinct openings and skips a tie between sources. Check that the passage
applies to the requested subject. Read more if the relationship is unclear.

The shared output budget defaults to 1,600 tokens per question up to the batch
limits above. An explicit `--budget` must be at least 256 tokens and is capped
at 6,000 even for a longer batch. `--metrics`
reports per-question diagnostics on stderr. V1 accepts `--path`, `--exclude`,
`--verify` and `--mode lexical|auto|hybrid`. Literal record matching and
comparisons use the eligible record set in all three modes. In a folder with
embeddings `hybrid` makes room for the piece nearest in meaning to the question first,
then for the matching words; `auto` does so only for a question whose words no
passage holds together. Both need `embed`; without `--mode` a batch searches by
words, which is better for many questions in one call. Some piece is always the nearest
in meaning, so both print `evidence` even for a topic that no document mentions; only a
search by words can answer `no_evidence`.

## Passages added to later calls

In Claude Code, after the first prose search in a session, a later `batch` or `read` can add a part that begins
`Not shown to you before: passages that may answer the questions asked so far.` It holds up
to 5,000 tokens of short passages, `U1`, `U2` and so on, that this session was not shown.

- They are the likeliest for **all** questions of the session, not only those of this call, and
  the footnotes and linked sections of likely passages. Footnotes of Markdown,
  reStructuredText and Word files are found, those of PDF and HTML files are not.
- They are ordered by file and line, not by how well they fit. The room is filled also when
  nothing left fits well, so a passage there is no sign that the folder answers the question.
- A later call's folder, `--path`, `--exclude` and `--where` restrictions also apply to
  passages from earlier questions. Each question keeps its own path and metadata filters.
  When every prose search is restricted, earlier passages must match at least one of those scopes.
  If a source's front matter changes, repeat a metadata-filtered question to find its passages again.
- Record selections, dated editions and fixed references without search terms do not
  start extra searches from their labels. A v1 batch containing only these actions or a
  legacy batch with separate restrictions on every search omits the extra passages.
- Cite and `read` their references like those of other excerpts. Labels name the section and the header
  row of a table above the passage, or the first row of its sheet, which can be a title. A CSV file whose rows
  are not single lines is cited by its whole section.
- `--budget` limits the call's own answer only. The two together stay within the 30,000
  bytes that Claude Code shows, so a long answer leaves less room.
- A subagent shares its parent's session: what one was shown is not added for the other. The
  same holds for text shown before the conversation was compacted; ask again for it.
- `.doktimoi/` keeps which passages may answer each question and how likely, without text or
  paths. `DOKTIMOI_USAGE=0` in the environment turns this part off, with the usage log and the record
  of what was read. A host without a session ID, such as most MCP hosts, never gets it.

## Unread passages that fit a draft

`unread ROOT --ask "question and answer so far"` (up to 40) or one `--draft FILE`
(text or Markdown, up to 1 MB) lists passages that fit each statement and hold lines this session was not shown.
A draft file is searched heading by heading, in parts of about 600
characters, but a paragraph is not cut. The numbers in brackets name the statement: the n-th `--ask`, or
`L12` for the part that starts on line 12 of the draft. A draft kept in the folder does not
list itself; leave out its older versions with `--exclude`, or they fit best of all.

```text
Unread passages that fit the statements in brackets. Read those that could change them, e.g. "guide/pool.md:88-120".
guide/pool.md
88-120 — Pool > Timeouts [1 3]
```

- `--limit N` titles per statement (1–20, default 3), `--budget N` tokens in all
  (256–6,000, default 2,000), `--path` and `--exclude` as in a batch. A long draft can need a
  larger budget: the output says when nothing is listed for some of its statements.
- In a folder with embeddings it also searches by meaning; `--mode lexical` turns
  that off. The model reads the whole draft, up to a minute for one of 100 KB.
- “Read” means printed by Doktimoi in this session, also to a subagent or before the
  conversation was compacted. The command line keeps salted hashes of the lines it printed
  in `.doktimoi/`, no text and no paths; `DOKTIMOI_USAGE=0` turns this off, and with it the
  passages added to later calls. Without a
  session ID from the host only the places that the draft cites count as read, and the
  output says so.
- It names passages, it does not judge the draft: an error in a passage already
  read, or a condition no passage states, stays unnoticed.
