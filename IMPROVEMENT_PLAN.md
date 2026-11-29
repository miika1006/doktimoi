# Doktimoi implementation plan

Proposed release **0.15.0**, based on 0.14.8 at `2598c1d` on 28 November 2026.

Implement one read-only request that can gather passages for several questions, compare a complete
set of records, follow an identifier and retrieve the rules in force on a given date. A meeting
question should usually take one lookup. A records question should return the comparison and its
sources together. A planning question should receive the evidence for each requirement, including
conditions, conflicts and gaps. The assistant writes the answer at the user's requested depth.

**Success means fewer total model tokens for a completed task at equal or better answer quality.**
Count provider input plus output across all rounds, with cached input counted once per call. Check
exact values, citation support, applicable editions, qualifications, answerable questions resolved
and requested output format. The design adds no inference model. Report optional local embedding
work, setup time and elapsed agent time separately. The end-to-end saving is an open release
decision. Filtering intermediate tool results locally is the architectural precedent.
[Local processing of tool results](https://www.anthropic.com/research/code-execution-with-mcp)

## Evidence behind the implementation choices

| Observation at the baseline | Implementation decision |
| --- | --- |
| In the saved Codex receipt comparison, batched files used 105,266 tokens and 4.7 rounds. Lexical Doktimoi used 151,115 and 7.0. Both scored 3/3 exact answers. | Move the dependent lookups and arithmetic into one local request. Use batched files as a quality-matched cost control. [Codex results](benchmarks/codex/mac-2026-11-22/README.md#file-batching-and-lexical-search) |
| In the local lexical check of 20 Kubernetes questions, at 1,600 tokens, limits 2, 4 and 10 showed 17, 17 and 20 expected passages. Total rendered output was 11,092, 15,690 and 17,597 tokens. Increasing the budget to 6,000 at limit 4 still gave 17. | Begin with ten candidate hits per prose answer at the ordinary budget. Count what the agent actually sees, including the condition around a hit. Keep the published validator as a separate control. [Query key](benchmarks/validation-queries.json) · [Validator](benchmarks/validate-retrieval.mjs) |
| The Windows auto-mode check found 5/8 Finnish/English passages, lexical found 4/8 and hybrid found 2/8. All three missed the November fee question in both languages. On the Finnish meeting task, a large token saving left agent time essentially tied. | Preserve optional lexical-first auto. Retrieve applicability and price together. Track time to a supported meeting answer separately. [Bilingual results](benchmarks/claude/auto-mode-2026-11-23-windows/README.md) · [Meeting results](benchmarks/claude/meeting-2026-11-16-windows/README.md) |
| A missing include path in a batch returned a labelled result from an archive. Adding a truncated JSON file stopped an unrelated search of a healthy policy. | Make explicit scopes strict in the new request. Record source-local conversion failures and surface incomplete coverage. [Existing batch and refresh paths](skills/doktimoi/scripts/doktimoi.mjs) |

## 1. Public contract

Extend the existing `batch ROOT --requests JSON` command. An array selects the existing batch
behavior. An object with `"v":1` selects the new contract. Both hosts, the in-process CLI and the
folder server use the same validator and `openProject().retrieve(request, options)` entry point.
Keep `search` and `read` as direct paths for a single query or a known reference. Introduce the new
form alongside the current skill routing. The release decision at the end determines promotion.

A complete proposed invocation for a meeting question follows. Replace the two quoted paths with the
installed script and indexed folder. The payload is a single literal argument.

```sh
node "/path/to/doktimoi.mjs" batch "/path/to/docs" --requests '{"v":1,"questions":[{"ask":"Does a PDB cover a rolling update?","queries":["PDBs rolling upgrades"]}]}'
```

### Input

| Object | Accepted fields and meaning |
| --- | --- |
| Envelope | Required `v: 1` and `questions` (1–20). Optional `fingerprints` (boolean, default false) and `known` (up to 20 previously returned fingerprints). Preserve question order and identify each by ordinal, `Q1` to `Q20`. |
| Question | Required nonempty `ask`. Optional `paths` and `exclude` apply to **all** work for this question. A prose search takes up to four alternative `queries`, defaulting to the question text. A targeted read takes `refs` (1–20 existing references). Record operations start with `lookup` or `compare` and optionally `join`. Dated requests add `asOf` and `editions`. |
| Selector and label | A selector has `paths`, `formats`, or both. Paths are literal indexed-root-relative file or directory prefixes. Formats are lowercase supported suffixes without a dot. A field label is one nonempty string or 1–4 literal aliases. Preserve the source spelling in output. |
| `lookup`, `compare` and `join` | `lookup` requires selector `in`, `field` and a literal string `value`. `compare` requires selector `in`, numeric `field` and `op` (`min` or `max`). Optional `unit` names the expected unit. `join` requires `left` (key on the selected record), selector `in` and `right` (key in the target). Resolve the target by exact identifier. |
| `asOf` and `editions` | `asOf` is an ISO calendar date or `{"field":"…"}` from the selected or joined record. Each edition entry gives selector `in` for one document family, an effective date label `start` and optional inclusive `end`. Optional `match` names an observed field whose value locates the relevant rule paragraph. Optional `charge` binds the tariff row label, unit rate, group cap, currency and grouping field as in section 2. Accept 1–4 families. |

Each question has one base action. With none of `refs`, `lookup` and `compare`, use prose search.
Accept `queries` only for prose and `join` only for a record action. A `refs` request accepts no
edition or record operations. Supply `asOf` and `editions` together.
A prose request uses a literal date and ranks within each selected edition. A comparison can also
take its date from the winning or joined record, and a lookup from the matched or joined record.
For `charge`, all five keys in the example are required. Use the comparison's quantity and unit
by default. To use a different operand, or after `lookup`, supply both `charge.quantity` (a field
label) and `charge.unit`. Resolve the group, date and quantity to one distinct source value each.
Equal join-key values may have supporting references on both records.

Use strict types and reject unknown keys, unsupported versions, incompatible operations, invalid
dates and oversized lists before executing any question. Limit a v1 payload to 16 KiB UTF-8, each
text or label to 512 characters, and each selector list to 20 entries. These bounds apply equally
to inline input and stdin. Existing array clients retain their current input limits. Carry CLI
`--path`, `--exclude`, `--mode`, `--budget`, `--verify` and `--metrics` into the new path.
Use lexical mode by default. Auto and hybrid apply to prose candidate discovery. Literal lookups
and comparisons use their own exact matching. Keep `--brief`, `--limit`, `--next` and `--mode exact`
on their existing interfaces. Reject an explicitly incompatible option on v1 with its name.

Intersect the selected root/subfolder, CLI filters, question filters and operation selector. Combine
exclusions by union. Check every path, joined source, link and saved reference against this scope.
For a visual, check its owning source's scope, then resolve the stored hash-verified image under
`.doktimoi/visuals/`. A missing include path yields `Qn partial unknown_path` and names the path within
the output cap. Other questions continue. For existing array callers add `strictPaths: true` with
this behavior. Omission preserves the current labelled widening in discovery batches.

### Output

Return compact text on stdout using the existing `{output, notices}` transport. Print one question
line with its status and evidence IDs, then print each distinct cited excerpt once. IDs such as `E1`
are local to this response. Every excerpt carries a normal `read` reference, its original text, and
any decisive header, applicability reference, extraction caveat or visual. Coordinate details such
as `B4:C4` supplement the existing resolvable sheet/row reference. In particular, a question asking
for bare paths in its final JSON must still have access to those paths.

| Status | Meaning and required follow-up data |
| --- | --- |
| `evidence` | Original passages or conditional calculations support interpretation. Return the clause and operands that establish the conditions. |
| `complete` | A finite operation covered the entire eligible set, verified its inputs and produced a determinate value or all tied values. Include the comparison counts and supporting references. |
| `partial` | Scope, failed conversion, stale inventory, missing operand, unreadable image or output cap prevents a supported conclusion. Name the affected source or question and the smallest next read, visual or narrower request. |
| `ambiguous` | Multiple field bindings, joins, units, overlapping editions or incompatible rules remain. Return the competing labels and references. |
| `no_evidence` | A completed lookup found no evidence for the requested point. A product gap or an absence of authorization requires its own source support. |

At the project boundary return `{questions, evidence, metrics}`. Each question has an ordinal,
status, evidence IDs and optional value, reason and continuation. Evidence entries carry the ref,
text and applicable warnings/visuals. `execute` renders that one result for both transports. For
example, a synthetic policy file and a second question scoped to a missing path yield this response.

```text
Q1 evidence E1
Q2 partial unknown_path released/missing

E1 policy.md:12-13
Approval is required for transfers above EUR 500.
The exception applies only to same-day returns.
```

Retain completed intermediate values. An unverified required input or clipped proof makes the
question partial. With full coverage, unresolved competing bindings make it ambiguous. A question
requiring interpretation of a clause remains evidence even if its arithmetic is complete.
Invalid requests and storage, lock or integrity failures produce a failing command. A well-formed
request can return partial answers with exit status zero. Downstream callers and the benchmark
auditor must inspect per-question status. Keep optional metrics on stderr.

## 2. Worked acceptance case

This is an integration fixture for an agent that has identified the source families and labels.
The normal prose request above also works when the vocabulary is unknown. Store the long example
in `references/retrieve.md`. Keep the fixture bindings and expected values out of runtime code and
out of the agent's benchmark prompt.

```json
{
  "v": 1,
  "questions": [{
    "ask": "Which receipt has the most packages, and what fee applied on its dispatch date?",
    "compare": {"op": "max", "in": {"paths": ["kuitit"]}, "field": "Kolleja", "unit": "kolli"},
    "join": {"left": "Sinetti", "in": {"paths": ["paivakirjat"]}, "right": "Sinetti"},
    "asOf": {"field": "@date"},
    "editions": [
      {"in": {"paths": ["kiertokirjeet"]}, "start": "Voimaan", "match": "Kosteuskortti"},
      {"in": {"paths": ["liitteet"]}, "start": "Voimassa alkaen",
       "charge": {"row": "Luokka", "rate": "EUR / kolli", "cap": "Enintään EUR / sinetti",
                  "currency": "EUR", "group": "Sinetti"}}
    ]
  }]
}
```

Check the following evidence in dependency order.

1. Enumerate L-49, L-50 and L-51. Preserve their respective counts of 4, 7 and 9 and the three image
   references. The winning receipt shows seal `152512-080`, unloading bay `KOIVU 6` and a violet
   indicator. An unreadable count in *any* receipt prevents a definitive maximum.
2. Join the winning seal to `paivakirjat/Kide/2025-12.txt:82`. The entry gives 24 December 2025,
   destination Taika and 59 titles. `@date` denotes the single unlabelled ISO date in that record.
3. Select the December circular and tariff using their stated effective dates. Show the complete
   violet-indicator clause in K-12, including `Palautus`, the minimum 48-hour wait and its release
   condition. Show `S-12.xlsx` sheet `Soveltaminen` cell B1, and `Hinnasto` row 4 with headers.
4. Return the conditional calculation `min(9 × EUR 15, EUR 120) = EUR 120` with the operand
   references. The assistant applies the quoted rule and can populate the nine requested fields.
   On the November task, circular K-09 assigns `Suljettu odotus` and a 36-hour minimum. Tariff S-10,
   row 3, gives `min(7 × EUR 13, EUR 78) = EUR 78`. The recorded grant date is null. Exercise this
   case with an exact `lookup` on `Erikoiserä` for `kuvatallenteet Harmaahaikara`, a `Sinetti` join
   to the receipt, and `charge.quantity` set to `Kolleja` with `charge.unit` set to `kolli`.
   [Frozen corpus and both keys](benchmarks/finnish-dispatch/README.md) ·
   [Receipt task](benchmarks/finnish-dispatch/receipts.en.md)

Test cold discovery locally with an unrecognised English label and a format selector. Return the
observed labels and one source reference per distinct candidate record shape within budget. The
caller can then supply a source-language label or inspect the indicated visual. In any paid
comparison give the agent only the original task and count discovery rounds and request JSON.
The one-request fixture above establishes executor capability with known labels.

## 3. Implementation work in dependency order

A and B can start together. C uses B's file outcomes. D requires A through C. E can proceed
alongside D after C. F integrates D and E before the release checks.

### A. Validate and dispatch the request

Add `skills/doktimoi/scripts/requests.mjs` for the pure v1 grammar, shared by `execute` and
`hooks/pretooluse.mjs`. Use Node built-ins only. Dispatch arrays to `searchEach` and v1 objects
to `project.retrieve`. Validate the raw payload in `main` before opening a project or calling
`viaServer`, and validate again in shared dispatch for direct API and server callers. Retain the
existing stdin, inline CLI and server paths. Extend the hook's
inline JSON validator after its literal single-command check. Keep its command allowlist, path
checks, help path, normal host fallback and asynchronous refresh behavior. Keep stdin and diagnostic
options on their current permission paths. The synchronous hook performs syntax checks only.

**Done when** each newly accepted shape has a positive hook test and a rejection case for invalid
shape or shell composition. Malformed input fails before a project opens or a server starts. Both
hosts accept a normal literal invocation in an indexed folder. An unindexed folder stays untouched.
Existing array batches, `--next`, multi-read and help pass their current tests.
[Dispatch and command parsing](skills/doktimoi/scripts/doktimoi.mjs) ·
[Approval parser](hooks/pretooluse.mjs) · [Hook tests](tests/hook.test.mjs)

### B. Preserve addressable records during conversion

Extend the converter return value from `{chunks, warnings}` with optional source-local records.
A record contains a locator into an existing chunk, original field labels and values, their
coordinates or text spans, declared units, the header/edition references used to interpret them,
and any extraction warning or visual. Preserve original bytes and displayed strings. For matching
labels only, use Unicode NFC, case folding and collapsed whitespace. Preserve leading zeros and
punctuation in identifiers. Every derived field must resolve to the original text or cell.

| Input | Implementation and fixture |
| --- | --- |
| XLS/XLSX and CSV/TSV | In `sources.mjs` and `structured.mjs` retain ordered populated cells, display text, raw scalar, formula and cached value separately. Associate each row with its own header row and record key/value pairs on applicability sheets. Track merged or repeated grouping headers with explicit cell references. Ambiguous headers produce alternatives. Test sparse rows, quoted multiline CSV, leading-zero IDs, a missing cached formula and a cap on a different sheet. A bare-workbook read lists the first real reference per sheet within budget. |
| TXT, Markdown, HTML and structured files | Reuse chunk positions, heading ancestry and static links. On a delimited record line store field boundaries. Bind a requested label at the start of a field followed by a separator or whitespace. Accept `@date` only when a single standalone ISO date is present. Support label/value form lines and scalar key paths. Preserve code, negation, indentation and the provenance of inherited context. Test the dated ledger, an unrelated second date, a nested condition and an unresolved RST/AsciiDoc include. |
| Word, slides and diagrams | Preserve paragraphs, list items, footnotes where linked, superscripts, slide versus speaker-note identity, and explicit diagram edge direction. Keep the entire conditional paragraph available for an edition lookup. Test a superseding circular, notes qualifying a slide and an unrecoverable layout with an extraction warning. Reuse existing Office, HTML and diagram converters. |
| PDF, images and embedded scans | Retain the verified full-page/image reference and distinguish native text from OCR. Request Tesseract line boxes where available and map them to the normalized visual. Check rotation and bounds before emitting a region. Use the full visual when alignment is uncertain. Bind OCR form fields only when label and value share an unambiguous line or row. Mark all OCR-derived operands. Test an illegible competitor, a two-column layout, a checkbox and a rotated scan. A drawn checkmark requires visual interpretation. |

For a workbook row, for example, store the sheet name, row number, owning chunk locator and
populated cells. The rate in the acceptance case has label `EUR / kolli`, header coordinate `B1`,
source coordinate `B4`, decimal value `15` and display text `15`. Its category and cap are sibling
cells on row 4. Store just the relevant coordinates for multi-cell headers and resolve their
displayed text from the verified source. The exact matcher scans original/extracted lines and the
ranker can additionally use sourced headers.

In `openProject`, keep the v2 manifest envelope. Add optional `recordsHash` and `outcome` (indexed,
skipped or failed) to a file entry. Persist unsupported relative paths at manifest level so that
coverage can be calculated for each scope. Store durable record data only for files that produced it under
`.doktimoi/records/<sha256>.json`. Hash the serialized bytes, including the relative source, source
digest, converter signature, locators and fields. Write the immutable file atomically under the
existing index lock before publishing its manifest entry. On read check its hash and source binding.
Load one eligible source at a time. Keep full passages in the existing chunk store.

Advance `converterVersion` from 20 to 21 for this release, retaining the OCR settings in its
signature. Advance OCR result cache version 2 to 3 for the added geometry. An old index must rebuild
under the existing dirty-marker and manifest publication sequence. A missing required record file
triggers regeneration from the verified source under the writer lock. A digest mismatch fails
integrity verification. Garbage-collect only generated, unreferenced files under the lock after
publication. An overlapping reader retries against the published manifest. Bump again if either
format changes after release. **Done when** all four format fixtures resolve each derived field to
its cited source, an old index rebuilds on first use, and a sidecar for a deleted source cannot
supply a result. [Source conversion](skills/doktimoi/scripts/sources.mjs) ·
[Structured formats](skills/doktimoi/scripts/structured.mjs) ·
[OCR and visual cache](skills/doktimoi/scripts/extraction.mjs) · [Office](skills/doktimoi/scripts/office.mjs) ·
[SheetJS formula semantics](https://docs.sheetjs.com/docs/csf/features/formulae/)

### C. Publish healthy sources and report incomplete coverage

In `sync` classify recognized document parse/format errors as `failed` and unavailable optional
converters as `skipped`. Persist the failing source digest, a short diagnostic, and an empty chunk
and record list for that revision. Persist coverage-only changes, including an unsupported file
being added or removed when the set of indexed chunks stays the same. Deactivate obsolete chunks and
exclude old vectors from candidates. Retry when the source or converter changes and on an explicit build. A
transient source change uses the current bounded retry path. Unknown runtime, filesystem, cache,
lock and database errors propagate and preserve recovery through the dirty marker.

Publish healthy files even when a document fails. Search, read and batch report a compact coverage
notice for their effective scope, including zero-hit results. Reading a failed source reports its
specific reason. Expose counts for indexed, failed, skipped and unsupported files in `status`.
Keep routine OCR accuracy notes distinct. Explicit build/sync return failure after publication
for a failed conversion. Preserve the existing skip-with-warning behavior for missing LibreOffice.
Add `build --strict` to also fail on scoped skipped, unsupported or deliberately unextracted inputs.
Keep this maintenance option outside hook auto-approval.

**Done when** a valid file becoming malformed and becoming valid again removes and restores its
evidence. An unrelated healthy lookup works throughout with the correct scoped notice. Test a
missing optional converter, an interrupted publish, a concurrent read, a deleted source and an
index-integrity failure. [Index update tests](tests/incremental.test.mjs) ·
[Current retrieval and failure cases](tests/retrieval.test.mjs)

### D. Execute comparisons, joins and editions locally

Implement field binding and arithmetic in `skills/doktimoi/scripts/records.mjs`. Implement request
orchestration in `skills/doktimoi/scripts/retrieve.mjs`. Supply it with the existing project's
scope, prepared manifest, verified evidence reader and ranker. Reuse `safePath`, `sourceFilter`,
`evidence`, `reference` and the source-change retry logic. The executor interprets only the fixed
operations in section 1.

1. **Enumerate.** Scan every eligible source and record for an extremum. Ranked hits and display
   limits serve discovery only. Apply aliases to source labels using exact normalized equality.
   Distinct matching fields, mixed units, missing values, skipped sources, or an unknown record
   layout prevent a complete result. Return all ties with independent references. For unambiguous
   OCR-only operands return the comparison as `evidence`, with its values and verified visuals.
   An unreadable required operand yields `partial needs_visual`. A source hash verifies the image
   revision. It cannot establish whether OCR recognized a digit correctly.
2. **Lookup and join.** For `lookup`, bind the label in the selected sources and compare the whole
   field value after trimming outer whitespace. Distinguish an exhaustive zero match from incomplete
   coverage. For `join`, apply the same equality to left and right keys. Keep the raw spelling and
   both source references. Repeated rows with the same key and different record locations are ambiguous.
   Branch tied winners separately while the budget permits. Search scoped text for candidate
   locations using the existing exact matcher, then verify the field and record boundaries.
3. **Select editions.** Enumerate the caller's family. Parse a labelled start/end from a header,
   key/value cell pair or literal dated clause. Compare calendar dates without time-zone
   conversion. For start-only series select the greatest start on or before the event date.
   For explicit ranges require containment. Return competing same-day editions, overlapping
   explicit ranges or an uncertain family as ambiguous. An undated candidate that could apply
   makes coverage partial. Cite the applicability evidence. A `match` field locates the observed
   value in a whole rule paragraph,
   including its conditions and conflicting clauses. Free-form legal or product meaning is
   resolved from the displayed text.
4. **Calculate.** For a `charge`, bind the quantity, currency per unit, cap per named group and
   row category to source locations. Require a single group for this calculation. Use exact
   decimal arithmetic (scaled integers) for the nonnegative quantity, rate and cap. Reject
   ambiguous separators, mixed currency or units and any operand missing from the source.
   Apply `min(quantity × rate, cap)` once per group. Resolve edition entries in input order. Bind
   a row by equality when its category is a labelled record field. Otherwise find literal
   category names in the verified rule paragraphs from preceding `match` entries, return each
   matching calculation as conditional, and include the paragraph. Zero matches gives a partial
   result with the available row labels. Competing rows or rules stay visible. Only a source
   clause can establish which condition applies.
5. **Verify snapshot and scope.** For a finite comparison refresh inventory and pin the manifest
   signature before enumeration. Verify all participating source revisions once per request,
   including losing candidates. Recheck the eligible inventory, file stamps and manifest before
   reporting completion. Additions, changes or removals retry the entire question. During an
   outstanding update return a labelled partial result when stability cannot be established.
   Keep cached hashes within that attempt. A display cap cannot turn an incomplete comparison
   into a definite maximum.

**Done when** the worked case returns `Q1 evidence` with the original comparison, date, rule, tariff
and conditional EUR 120 calculation in one request. A second invented corpus with different labels
and paths must also pass. Mutate an initially losing receipt, introduce a duplicate join key, tie
the maximum, add a newer inapplicable edition and remove the cap. Assert the precise outcome and
read back every supporting reference. [Receipt answer key](benchmarks/finnish-dispatch/check.mjs) ·
[Evidence and locking](skills/doktimoi/scripts/doktimoi.mjs)

### E. Retrieve prose and handle embeddings on demand

Separate lexical candidate selection in `find` from rendering. For a v1 prose question start from
the existing lexical lists for its supplied phrasings and consider up to ten hits for display.
Carry original heading/column context with its reference. Include the governing paragraph or list
item and a linked in-scope section when an exception or prerequisite is explicitly referenced.
Follow at most one explicit-link hop per seed and deduplicate by source revision and location. Report
an absent link as a gap. A filename, copied header or navigation heading alone supplies no evidence.
In Finnish/English requests the agent can supply one source-language phrasing alongside the original.
Keep identifiers and literal listings exact. Preserve current legacy search defaults.

Split `prepare` into source refresh and optional vector readiness. In auto mode make the lexical
decision first. Request vector readiness and existing incremental embedding only when the query needs
vector candidates and the folder is already enabled. Leave the read gate before acquiring the write
lock, then reload/recheck the manifest and rerank if it changed. Explicit hybrid requires a complete
semantic index. If auto must use partial lexical results after a vector failure, label the failure.
Retain consent and disable-semantic behavior. Session warm-up is a separate operation.

In `listMatches` apply source filters to manifest entries before reading bodies. Fetch at most 128
eligible chunk IDs per parameterized query, reorder each page in manifest traversal order, and
release it before loading the next. Stream through the existing `matchingLines` logic. Preserve
literal punctuation, converted-text escapes, source order, omitted-line counts and hash checks on displayed evidence.
Reuse that scoped iterator for record lookup.

**Done when** the 20 expected Kubernetes passages appear at a 1,600-token single-question budget,
including CPU throttling, additive NetworkPolicy and Pod-based Secret access. Test a grouped request,
a missing linked page, an edited qualifier and a counterexample from another edition. Verify that
a full-term auto query with pending vectors causes zero embedding calls for that query, and that
the scoped exact scanner matches the old output byte for byte. [Retrieval tests](tests/retrieval.test.mjs) ·
[Passage key](benchmarks/validation-queries.json)

### F. Pack the result, support rechecks and teach the hosts

Use the existing tokenizer and byte counter on the **final serialized text**, including question
labels, references, warnings and continuations. For v1 the default call budget is
`min(1,600 × question count, 6,000)` tokens. Honor an explicit `--budget` with the existing
256-token minimum and 6,000-token maximum. Enforce 20,000 UTF-8 bytes per call. Reserve a compact
status for each question first, distribute remaining space across questions, and reuse unused shares.
Keep mandatory operands with units, edition clauses and exceptions together. When the group cannot
fit, give the pending question ordinal and a usable next step. Use existing `read` for detail.
Deduplicate a shared excerpt across questions. Keep competing source versions separate.

With `fingerprints: true` append `{ref, sourceHash, conversionHash, excerptHash}` for each item.
Use the existing SHA-256 source digest. Hash the UTF-8 converter signature for `conversionHash`.
For `excerptHash`, hash the UTF-8 JSON array of ref, exact displayed text, displayed context with
its refs, warnings and visual digest (null if absent). Exclude response-local IDs from this hash.
`known` carries only fingerprints the caller still has in context.
Recheck the current source, locator and rendered excerpt before replacing repeated text with a
reference. On source change or reconversion emit fresh evidence and the reason. A missing locator
yields `partial obsolete_ref`. Strict v1 rechecks must bypass the legacy nearest-chunk fallback.
After compaction, a host change or a new subagent, omit `known`. Reserve space for full fingerprints
when requested. Keep optional per-question candidate ranks, omissions, verification counts and
vector use in `--metrics` rather than the normal answer.

Update `SKILL.md` with one short retrieval invocation and one targeted read. Put the field grammar,
full comparison and error examples in `references/retrieve.md`. Keep platform/dependency recovery
in `references/index.md`. The meeting route stops once the governing clause and exception are
visible. The product-fit route separates released support, configuration, explicit gaps and unknowns.
The planning route preserves components, repositories, prerequisites, proposals and open decisions.
Keep the default instructions below their current 1,106 estimated tokens and preserve requested
answer length. Reduce duplicate wording in SessionStart and SubagentStart. Exercise both installed
plugins and the standalone CLI without hooks. Keep slow work in `hooks/sync.mjs`.
**Done when** two questions can share one excerpt, a changed qualifier is re-emitted, four
questions fit the shared cap or identify exactly what remains unread, and instructions for both
hosts produce the same citations.
[Current skill](skills/doktimoi/SKILL.md) · [Workflow reference](skills/doktimoi/references/retrieve.md) ·
[Setup and cache lifecycle](skills/doktimoi/references/index.md) ·
[Agent Skills progressive disclosure](https://agentskills.io/specification#progressive-disclosure)

## 4. Verification and release decision

| Verification | Tests and pass condition |
| --- | --- |
| Contract and compatibility | Add `tests/requests.test.mjs` and extend `tests/hook.test.mjs`. Cover both JSON shapes, valid examples, rejected types/options, stdin, missing index and the literal command boundary. Preserve legacy labels/defaults and per-question strict scope. |
| Storage and formats | Extend `tests/incremental.test.mjs`, `tests/extraction.test.mjs` and `tests/new-formats.test.mjs` for v20→v21 rebuilds, OCR v2→v3, deletion/repair, cached formulas, visual coordinates and citation round trips. Touch only disposable copies of corpora. |
| Executor and output | Add `tests/records.test.mjs` and `tests/retrieve.test.mjs`. Cover the worked case, ambiguous bindings, tie handling, conflicting versions, caps at both limits, no silent loss of a later question, and known/stale references. Use tiny generated sources for the default suite and existing offline OCR outputs for parser cases. Use the OCR-enabled CI integration for the real extraction path. |
| Server and host parity | Extend `tests/server.test.mjs` for byte-identical v1 direct/server output, concurrent refresh, stale server replacement and disable-semantic. Cover Windows drive/Git Bash/8.3 paths and macOS realpath aliases. Test hook events for startup, subagent lookup and a multi-file edit. |
| Answer quality | Preserve every previously found passage in the affected mode and platform. On the frozen bilingual lookup retain at least the recorded 4/8 lexical, 5/8 auto and 2/8 hybrid hits for their comparable Windows settings. Use an already approved prepared index for semantic checks. Grade both nine-field archive tasks with their exact keys. For planning, use a held-out case with a released capability, a contradictory request, a roadmap item and a missing prerequisite. Check each material claim against its cited lines, and record unsupported conclusions and unanswered answerable points. [Bilingual lookup](benchmarks/finnish-dispatch/lookup.mjs) · [Answer rubric](benchmarks/codex/quality-review.md) |

After implementing the listed files and the proposed validator flags, run these checks from the
repository root.

```sh
npm ci --prefix skills/doktimoi
node --test tests/requests.test.mjs tests/records.test.mjs tests/retrieve.test.mjs
node --test
node benchmarks/validate-retrieval.mjs
node benchmarks/validate-retrieval.mjs --contract v1 --budget 1600
```

Add `--contract v1 --budget N` to `validate-retrieval.mjs`. Submit each original query as the sole
lexical phrasing, score source and expected phrase in the rendered output, and read back each cited
excerpt. Retain the stock ten-hit/6,000-token check and
its first-pass versus refinement reporting. Add a four-question shared-budget case. Extend the trace
auditor to recognize v1 per-question outcomes, fallback, capped output and actual mode. Replay saved
requests locally and verify the returned evidence before considering a provider run. Run the existing
Linux, Windows and macOS CI matrix, including its configured OCR and LibreOffice coverage.
[Platform CI](.github/workflows/test.yml) · [Validation runner](benchmarks/validate-retrieval.mjs)

**Spend provider tokens only if switching the shared skill default is the remaining decision.**
Use the receipt comparison first, the same host/model/effort, fixed sources and equivalent batching
instructions. Use three rotating repetitions for a published comparison. Use saved controls only
when configuration, task and corpus match and disclose the timing difference. Otherwise run only
the controls needed for that decision, including ordinary-file accuracy. Compare with current
Doktimoi and the quality-matched batched-file route. Require all nine values and required sources
in each answer, unchanged qualification/format coverage on affected tasks, and lower mean whole-task
tokens than the best equally accurate control for the claimed task. Report individual runs, rounds,
time, setup, cached input, range and unchecked claims. If accuracy drops, fix the case before
release. If quality holds but savings are inconclusive, leave v1 explicitly available, retain the
existing default and publish no savings claim. A claim about both hosts needs evidence for each.
If the decision specifically concerns auto mode, first add `--retrieval auto --prepared DIR` to
the agent runner and distinguish an actual vector fallback from an all-lexical auto run.
[Runner and controls](benchmarks/agent-benchmark.mjs) · [Evidence retention rules](AGENTS.md#benchmarks)

**Publish and recover.** Update `plugin.json`, `.claude-plugin/plugin.json`,
`skills/doktimoi/package.json` and the root-package entries in its lockfile to 0.15.0 together.
Update CLI help, the root README and the setup guide with v1, coverage states and recovery actions.
Explain OCR language-data setup separately from explicit embedding consent. Verify an upgrade with
an old server still running and a previous index containing user ignore rules. In the setup guide,
map missing packages to `npm ci --prefix` in the installed skill directory, an unsupported runtime
to a verified Node executable, a skipped legacy file to LibreOffice and a rebuild, and an outdated
server to its supported stop/restart path. To roll back the
routing, restore the legacy skill example. To roll back the binary, stop the folder server, restore
the prior package/lockfile and run the prior build against the original sources. Preserve user files,
ignore rules and model choices. Only when replacing a recorded benchmark arm, apply the repository's
latest-result and `removedRuns` rules. [Release instructions](AGENTS.md)

Keep QMD and the existing Tesseract backend for this release. A Finnish stemmer needs a reproducible
inflection miss after source-language alternatives. A layout-specific converter needs a still-failing
table/visual fixture. A separate typed host transport needs evidence that invocation overhead remains
material with the shared executor. The planned v1 contract uses the existing plugin and standalone
CLI. [Finnish stemmer](https://snowballstem.org/algorithms/finnish/stemmer.html) ·
[Current OCR trade-offs](benchmarks/ocr/2026-11-15/README.md) ·
[Current backend](https://github.com/tobi/qmd/tree/v2.8.3)

## Deferred Windows semantic verification

The Windows semantic workflow is retained as manual-only in
`.github/workflows/release-windows.yml`. The GitHub-hosted Windows run built the
441-file, 12.6 MB corpus and OCR index in about eight seconds, then spent the
entire 350-minute job limit in the `embeddinggemma-300M Q8` embedding step.
QMD reported that no GPU acceleration was available and used CPU. The run was
cancelled at the timeout; the 24-query lexical/auto/hybrid comparison never ran.
This does not show that Windows cannot run the model, only that this corpus and
workflow do not finish embedding on the hosted CPU runner within the configured
limit.

- [ ] Test semantic retrieval directly on Windows with Claude against the frozen
  Finnish archive. Complete the local embedding step, run all 8 queries in each
  of lexical, auto and hybrid modes, and record the backend, embedding duration,
  ranks and expected-source matches. The hosted Actions timeout is not a pass.
