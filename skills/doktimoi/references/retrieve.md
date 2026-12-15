# Planning and case-fit analysis

Find the product overview and architecture by filename, heading or a targeted
search. Search each requirement or proposed capability separately (terms,
constraints, integrations, access control) so a popular topic cannot crowd out
another; alternate queries in one call describe the same intent. Retrieve the
smallest sufficient evidence, put independent lookups after `--next` in one
`search` call and reuse still-relevant evidence from the conversation.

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

Pass a JSON object to `batch ROOT --requests JSON`, or supply it on stdin (a leading byte order mark is ignored). Inline
literal commands support both hosts. Use `search` for an ordinary query and
`read ROOT "ref" ...` to expand cited evidence. Legacy JSON arrays retain their
existing search semantics.

| Field | Meaning |
| --- | --- |
| `v`, `questions` | Version 1 and 1–20 questions in answer order. Each needs a nonempty `ask`. |
| `paths`, `exclude` | Per-question literal root-relative files or folders, intersected with CLI scope; they match whole path components, so `docs` does not cover `docs.md`. Exclusions combine. |
| `queries`, `refs` | Use up to four phrasings for prose (default `ask`), and/or read 1–20 returned references in the same question. |
| `lookup` | Select a complete literal `value` for `field` in selector `in`. |
| `compare` | Compute `op` (`min` or `max`) for numeric `field` across selector `in`, optionally with `unit`. |
| `join` | After lookup or comparison, match the selected record's `left` field to the whole `right` field in target selector `in`. Every target record should carry the `right` label (check `files`); keep `in` to those files. |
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
scope. For `partial output_cap`, read the indicated reference or rerun the
question alone. `output_cap +N lower-ranked` means the best-ranked passages
were printed; read the next one only for a point they leave open.
`partial unknown_field` lists the labels that exist. `partial obsolete_ref` needs fresh discovery. An unreadable
operand requires its visual. `OCR operands confidence N` gives the lowest OCR
confidence among the operands; below 85 or when unknown the line ends with
`inspect` and that image, otherwise it ends with `no image check needed`.
`partial missing_unit` names the `unit` to add to the request. `no_evidence` records an exhaustive miss and
requires separate documentation before claiming a product gap. A well-formed
request may exit zero with partial answers. Inspect every question line. A first
line `All questions: partial <reason>` names incomplete coverage shared by every
question; it applies to each answer, and a question without evidence of its own
then reads `partial coverage`.

The shared output budget defaults to 1,600 tokens per question up to 6,000
and 20,000 UTF-8 bytes. `--budget` accepts at least 256 tokens. `--metrics`
reports per-question diagnostics on stderr. V1 accepts `--path`, `--exclude`,
`--verify` and `--mode lexical|auto|hybrid`. Literal record matching and
comparisons use the eligible record set in all three modes.
