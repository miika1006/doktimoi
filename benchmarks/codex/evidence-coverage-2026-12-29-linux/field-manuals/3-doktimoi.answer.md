## em-01
Answer: The delay starts when the last key is released (event 562242). If an upload is active, wait until it finishes, then start a full delay (event 707724). Elapsed idle time does not count.
Sources: manuals/08/article-086.md:7-13

## em-02
Answer: NOT DOCUMENTED. Other terminals restore the most recent complete copy from the local drawer and stop if its date is unreadable, but no procedure or event numbers are documented for Quorxzytdo.
Sources: manuals/04/article-004.md:19-25, manuals/08/article-112.md:19-23, manuals/12/article-129.md:19-23

## em-03
Answer: Trace export writes a separate file to the removable card (event 628026). If the card is locked, keep the trace in memory and signal event 466612. Do not overwrite any previous export.
Sources: manuals/06/article-201.md:7-15

## em-04
Answer: Badge printing uses the white strip from the inner reel (event 679431). If empty (event 564397), pause the job and insert a fresh white strip before restarting. The outer reel is reserved for test prints.
Sources: manuals/03/article-237.md:15-21

## em-05
Answer: Pairing copies the number engraved on the sensor collar (event 947276). If another sensor already uses it, leave both assignments unchanged and record event 342290. An operator must resolve the conflict manually.
Sources: manuals/05/article-200.md:17-17, manuals/05/article-200.md:21-25

## em-06
Answer: NOT DOCUMENTED. Other terminals start the delay when the last key is released and postpone it until an active upload finishes, but no procedure or event numbers are documented for Foudacrade.
Sources: manuals/13/article-221.md:19-25, manuals/08/article-268.md:19-23, manuals/03/article-159.md:19-23

## em-07
Answer: Note merging sorts entries by capture time, earliest first (event 412402). Identical times are resolved by ascending slot number (event 490232), retaining both entries.
Sources: manuals/07/article-020.md:19-27

## em-08
Answer: The vertical scale fits the minimum and maximum observations (event 174399). For a constant series, retain the previous scale and mark each end of the line with a dot (event 538970).
Sources: manuals/02/article-145.md:15-21

## em-09
Answer: Drum alignment uses the blue arrow on the rim (event 957467). If obscured, align the two raised dots on the hub (event 710804). A pencil mark is invalid.
Sources: manuals/08/article-268.md:7-15

## em-10
Answer: A single press of the round key wakes the panel (event 817556). In transport mode, hold the round key until the green light flashes, then release it (event 936766).
Sources: manuals/08/article-060.md:7-13

## em-11
Answer: Buffer rotation reuses the oldest unpinned page (event 271373). If every page is pinned, defer the write until a page is released and record event 331757 without discarding the sample.
Sources: manuals/11/article-245.md:19-25

## em-12
Answer: Sidelight calibration uses the amber target (event 611527). A cold lamp requires a warm-up cycle before a reading (event 377625). The previous calibration remains in effect until the cycle ends.
Sources: manuals/01/article-157.md:5-11

## em-13
Answer: Meter filtering uses the median of the last three readings (event 761364). Missing input triggers event 110010. Show a gap until three fresh readings are available, without copying the most recent value into the gap.
Sources: manuals/11/article-128.md:7-15

## em-14
Answer: Restore uses the most recent complete copy from the local drawer (event 944163). An unreadable date stops the restore (event 156927). Ask the operator to identify the copy before continuing. Never choose by file size.
Sources: manuals/05/article-148.md:19-25

## em-15
Answer: NOT DOCUMENTED. Other terminals reuse the oldest unpinned page and defer writes without discarding the sample when all pages are pinned, but no procedure or event numbers are documented for Pelaqrayay.
Sources: manuals/01/article-222.md:19-25, manuals/04/article-069.md:19-23, manuals/04/article-199.md:7-11