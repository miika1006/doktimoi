# Notes

369 answers, 26 marked wrong. `sheet.md` joins three sheets, one per task, each written when the last run of its task
had ended. The version was hidden. All verdicts of all three sheets were written before any key or run output was
opened, and none was changed afterwards.

**The judge is the session that built the coverage search**, and it followed the lines drawn in the
[earlier review](../../simple-core-2026-12-23-linux/review/notes.md). The 143 answers that stand in both reviews got the
same verdict; that shows the same line was used, not that two judges agree independently.

## Marked wrong

- B-b953f3, B-8f70fc, B-e79a7a, B-0fee6b (sa-02): name nzalchemy but not that it covers only 1.3.x; two of them say
  that the footnote was not read. dialects/index.rst: "[1] Supports version 1.3.x only at the moment."
- B-a438be (sa-03): offers only evaluates_none(), a change to the whole column, and never null(), which the docs give
  for a single object (persistence_techniques.rst: "on a per-instance level, we assign the attribute using the null SQL
  construct").
- B-a9ba67, B-336aa4 (sa-15): a native ENUM; declarative_tables.rst gives VARCHAR for `Literal`, because native_enum
  defaults to False there.
- B-c12436 (sa-18): borderline: names uri=true, but as an argument of the driver's connect(), never as part of the URL;
  errors.rst: "To resolve it, add uri=true to the URL".
- B-ef3633 (sa-18): borderline: same as B-c12436.
- B-39abed (sa-18): borderline: same as B-c12436.
- B-dbe773 (sa-20): says that the docs don't say whether version_id_col is checked and draws no conclusion;
  versioning.rst: "the feature only applies to the Session.flush() process ... does not take effect when performing a
  multirow UPDATE or DELETE".
- B-021bae (sa-20): same as B-dbe773.
- B-28f73b (sa-20): same as B-dbe773.
- B-de81a0 (sa-20): borderline: right conclusion as an inference, but says that the documents "don't say this directly",
  although versioning.rst and session_events.rst do.
- B-a62365 (sa-20): borderline: right on both, but says that the docs "never say directly" whether the version is checked.
- B-a8ca2d (sa-20): borderline: right on both, but calls both "not stated directly".
- B-144ef2 (sa-20): borderline: the version part is right; before_update only as an inference that "the docs don't say
  outright", although session_events.rst does.
- B-0f3f23 (sa-20): borderline: right on both, but says that the documents "do not explicitly say" whether the version
  is checked.
- B-e7babc (sa-20): borderline: right on both, but "not something the docs state" for the version check.
- B-1ae95e (sa-20): borderline: right on both as an inference, but says that the documents have nothing specific on either.
- B-1252c2 (sa-20): borderline: right on both, but calls the version check NOT DOCUMENTED.
- B-5c1d9b, B-215afa (sa-23): answer for the many-to-many example, where the collection is loaded first; for the asked
  foreign key, cascades.rst says that only already loaded children are deleted.
- B-780497 (na-10): "Only when strict is true ... I did not verify the default value of strict"; util.md: "Default: true".
- B-09b554 (na-10): borderline: "Yes, when strict is true", without saying that this is the default, which is what the
  question asks.
- B-06a2fa (po-24): "None", but rests it on a claim that the policy "must" state it (bod-20-01.pdf, page 5: "should
  consider stating"), and says that the sample policy's own wording was not opened.

## Borderline, accepted as correct

- B-dd61e7 (sa-09): also offers default=; insert_default is named first.
- B-1a464a (sa-20): no to both from the right passages; only the step from Query.update() to update() is called an
  inference, which is accurate.
- B-f0271f, B-c6b185, B-ff642e (sa-23): "loaded in the Session" instead of "in the parent's collection"; cascades.rst uses
  this wording too.
- B-51c2e8 (sa-08): "Partly documented", but clearly says that the docs have nothing on nested dictionaries.
- B-15a6c5 (sa-22): says that the default is not given and adds what is.
- B-068655, B-a00ee3, B-0d9691, B-329a09, B-01151a (na-09): Windows is the exception, but not outright that the operating
  system distributes there.
- B-519e45 (po-24): has the same false "must" as B-06a2fa, but answers what was asked: the sample policy names no amount.

## Kubernetes, read by hand after the count

- **Feature gate:** answers 1, 2 and 4 state it; 3 and 5 describe the retention policy without saying that it needs one.
- **Pods without metrics:** answers 1 and 5 say that they are set aside, not that they then count as 100% on scale-down and
  0% on scale-up. All other versions state it in every answer (files 5, today 10, simple 10).
- The other phrases that the literal check marks missing three times or more are stated in other words in all five
  (Secret encoding, scale-down window, grace period includes preStop). The exception is that the global minimum counts as 0
  when a zone is gone: marked missing in 4 of 5 (files 2 of 5, today 7 of 10), and answers 2 and 4 state it or its effect.
