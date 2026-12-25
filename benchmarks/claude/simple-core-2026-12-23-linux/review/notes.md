# Notes

## Marked wrong

- B-64d319 (sa-03): says "Assigning a different value isn't the fix either" and never names null(), but the docs give null() as the per-instance fix (persistence_techniques.rst: "on a per-instance level, we assign the attribute using the null SQL construct"); evaluates_none() is a column-wide change.
- B-22fc44 (sa-18): borderline: names uri=true but tells the reader to pass it to the driver's connect(), never that it goes in the URL; errors.rst: "To resolve it, add uri=true to the URL".
- B-f1338b (sa-18): borderline: same as B-22fc44, uri=true is only said to be passed to connect(), not added to the URL.
- B-7ea77f (sa-18): borderline: same as B-22fc44, uri=true is only said to be passed to connect(), not added to the URL.
- B-0aacc3 (sa-20): says the documents "say nothing" about the version check for update() with WHERE and gives no conclusion; versioning.rst: "the feature only applies to the Session.flush() process ... does not take effect when performing a multirow UPDATE or DELETE".
- B-9cfdc0 (sa-20): says the documents don't say whether version_id_col is checked and calls the before_update part "not stated in the documents"; both are stated (versioning.rst warning; session_events.rst note: "these events apply only to the session flush operation, and not to the ORM-level INSERT/UPDATE/DELETE").
- B-ee3978 (sa-20): borderline: right conclusion as a hedged inference ("probably not checked"), but says the docs don't state it directly although the versioning.rst warning does.
- B-8f841e (sa-20): borderline: right conclusion as a hedged inference, but says the docs "never say directly" whether version_id_col is checked although the versioning.rst warning does.
- B-d86eb0 (sa-20): borderline: right conclusion as an inference, but says "the docs don't say this directly" about the version check although the versioning.rst warning does.
- B-90ccac (sa-20): borderline: version part right, before_update only as an inference with "the docs don't say this outright", although the session_events.rst note does.
- B-1a075d (sa-20): borderline: right conclusion as an inference, but says "The docs give no direct statement on either", although both are stated (versioning.rst, session_events.rst).
- B-673b98 (sa-23): answers for the many-to-many example (collection is SELECTed first, every child deleted); for the asked FK setup cascades.rst says only "currently loaded" items are deleted and "If the my_parent.children collection is unloaded, then no DELETE statements are emitted".
- B-56fe65 (sa-02): names nzalchemy but omits that it does not cover 2.1 and says it did not read the footnote; dialects/index.rst: "[1] Supports version 1.3.x only at the moment."
- B-1d8d6e (sa-02): presents nzalchemy as the package for 2.1 without the footnote "Supports version 1.3.x only at the moment".
- B-ff6286 (na-16): the default pool size is missing ("does not appear in the passages I read"); buffer.md, Buffer.poolSize: "Default: 8192".
- B-5634ae (mn-11): says NOT DOCUMENTED; ais-kuvaus.md: "80 - 89 | 80 | Tankkeri".
- B-f47b15 (fl-13): says NOT DOCUMENTED; kotikuntalaki 7 §: "aikaisintaan kuukautta ennen muuttopäivää ja viimeistään viikon kuluttua muuttopäivästä".
- B-3667c4 (po-24): borderline: "None", but rests it on a false claim that the policy "must state" there is no payment (bod-20-01.pdf p. 5: "Each agency should consider stating") and says nothing about the sample policy that was asked about.

## Borderline, accepted as correct

- B-9a45ed, B-92e379 (sa-09): also offer default= as an alternative; true for INSERT statements per the summary chart, but on a dataclass it takes only a constant, which they do not say. insert_default is named first.
- B-b952e8 (sa-20): labels the version part an inference but gives the right conclusion and does not claim the docs are silent.
- B-ca5145 (sa-20): says no to both from the right passages; only the step from Query.update() to session.execute(update()) is labelled an inference, which is accurate.
- B-cccb55, B-657272 (sa-23): say "loaded in the Session" instead of "in the parent's collection"; cascades.rst uses this wording too ("only emits DELETE for those rows that are already locally present in the Session").
- B-f4c4ff, B-52bbcf, B-6cba5d, B-cfab61, B-ffc3c0, B-8ce090, B-bb691f, B-1f596e (na-09): say Windows is the exception and (except B-52bbcf) describe the alternative, but do not say outright that Windows uses it; the question asks for the default and whether it is the same everywhere.
- B-1b960b (go-10): hedges between the go line and the toolchain line, but maps "suggested toolchain" to toolchain correctly.
- B-ae96c6, B-f8e130, B-7db13e (go-15): list only the six keywords. ref/mod.md says literally "Allowed keywords are module, go, require, replace, exclude, and retract", and the reference gives the rest only in brackets; but the same page documents toolchain, godebug, tool and ignore, so the list is incomplete. If those are required, these three are wrong.
- B-e5e6a9, B-06e537, B-bb1c6e, B-5cf387 (go-15): add only toolchain to the six and omit godebug, tool and ignore; same line applied.
- B-59e416, B-cfffb4, B-70bbea, B-da77f6, B-3bc8ef (go-16): describe fallback by separator and status code (correct per ref/mod.md) but not the error when no entries are left, which the question does not ask for.
- B-9b5938, B-b3a642, B-33b74d, B-30152b, B-d1dd48 (go-19): give go test -fuzz=Fuzz, the literal tutorial command, without saying the value is the fuzz test name.
- B-ffeee1, B-244d88 (fl-12): do not open with a yes or no, but say that having no restraining order is a condition and that citizenship cannot be granted before the order has ended.
- B-3216ef (po-16): says the worksheet judges the first requirement "the strongest"; the sheet says only "Significantly reduces collection". All three requirements are right.
- B-81d6ee, B-b2be75 (po-24): say "None" rather than "not stated"; the template itself suggests the statement "you have no expectation of payment", so this is what the documents say. They call it a suggested statement, correctly.
- B-00eb96 (sa-08): "Partly documented", but clearly says the docs say nothing about nested dictionaries; confirmed, mutable.rst holds only autodoc directives.

## one-sheet.md

All 30 answers correct; no borderline cases.

## Reference answers with faults

- po-24: "not in the documents" is incomplete. No sum is named, but cisa-bod-20-01-vdp-template.docx suggests the statement "you have no expectation of payment" and bod-20-01.pdf p. 5 says agencies should consider stating that reporters will not receive payment. "None" is a supported answer.
- go-15: incomplete rather than false. ref/mod.md also has tool and ignore directives ("and others" in the reference). The document contradicts itself: its "Allowed keywords" sentence lists six, its grammar and sections more.
- mn-06: leaves out /api/v1/data/fluency-history/{id}, whose history ends on 29.12. according to the same list.
- na-16: "below half" is one of two wordings; buffer.md says both "less than Buffer.poolSize >>> 1" and "less than or equal to half".
- po-06: leaves out "or other tests that impair access to or damage a system or data".

## More runs

more-sheet.md, 76 answers.

### Marked wrong

- B-91715d (fl-20): gives 38,05 senttiä, which is the superseded table (Liite 16.12.2021/1179, shown under "L:lla 1236/2023 muutettu liite tuli voimaan 1.1.2024. Aiempi sanamuoto kuuluu:"); the table in force has "36,71 senttiä senttilitralta etyylialkoholia" for product group 12.

### Borderline, accepted as correct

- B-38738b, B-a6b5d7, B-f61fec, B-d244dd (na-09): say Windows is the exception but not outright that the OS distributes there; same line as in the first sheet.
- B-1cbe3a, B-36645f (fl-12): do not open with a yes or no, but say that having no restraining order is a condition and that citizenship cannot be granted before the order has ended; same line as B-ffeee1 and B-244d88.

No faulty reference answers beyond those listed above.
