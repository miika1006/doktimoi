## em-01
Answer: The sleep delay starts when the last key is released (event 562242). If an upload is active, wait until it finishes, then start a full delay (event 707724). Elapsed idle time does not count.  
Sources: manuals/08/article-086.md:7-13

## em-02
Answer: NOT DOCUMENTED. Other models restore the most recent complete local copy and require operator identification if its date is unreadable, but no Quorxzytdo procedure or event numbers are documented.  
Sources: manuals/04/article-004.md:19-25, manuals/08/article-112.md:19-23, manuals/12/article-129.md:19-23

## em-03
Answer: Trace export writes a separate file to the removable card (event 628026). If the card is locked, retain the trace in memory and signal event 466612. Do not overwrite any previous export.  
Sources: manuals/06/article-201.md:7-15

## em-04
Answer: Badge printing uses the white strip from the inner reel (event 679431). If empty (event 564397), pause the job and insert a fresh white strip before restarting. The outer reel is reserved for test prints.  
Sources: manuals/03/article-237.md:17-17, manuals/03/article-237.md:21-25

## em-05
Answer: Channel pairing copies the number engraved on the sensor collar (event 947276). If another sensor already uses it, leave both assignments unchanged and record event 342290. An operator must resolve the conflict manually.  
Sources: manuals/05/article-200.md:17-17, manuals/05/article-200.md:21-25

## em-06
Answer: NOT DOCUMENTED. Other models start the delay when the last key is released or start a full delay after an active upload finishes, but no Foudacrade procedure or event numbers are documented.  
Sources: manuals/13/article-221.md:19-25, manuals/08/article-268.md:19-23, manuals/03/article-159.md:19-23

## em-07
Answer: Note merging sorts entries by capture time, earliest first (event 412402). Identical times are resolved by ascending slot number (event 490232), retaining both entries.  
Sources: manuals/07/article-020.md:19-27

## em-08
Answer: Chart layout fits the vertical scale to the minimum and maximum observations (event 174399). For a constant series, retain the previous scale and mark each end of the line with a dot (event 538970).  
Sources: manuals/02/article-145.md:17-17, manuals/02/article-145.md:21-25

## em-09
Answer: Drum alignment uses the blue arrow on the rim (event 957467). If obscured, align the two raised dots on the hub (event 710804). A pencil mark is invalid.  
Sources: manuals/08/article-268.md:7-15

## em-10
Answer: A single press of the round key normally wakes the panel (event 817556). In transport mode, hold the round key until the green light flashes, then release it (event 936766).  
Sources: manuals/08/article-060.md:7-13

## em-11
Answer: Buffer rotation reuses the oldest unpinned page (event 271373). If all pages are pinned, defer the write until a page is released and record event 331757 without discarding the sample.  
Sources: manuals/11/article-245.md:19-25

## em-12
Answer: Sidelight calibration uses the amber target (event 611527). A cold lamp requires a warm-up cycle before taking a reading (event 377625). The previous calibration remains in effect until the cycle ends.  
Sources: manuals/01/article-157.md:7-7, manuals/01/article-157.md:11-15

## em-13
Answer: Meter filtering uses the median of the last three readings (event 761364). Missing input triggers event 110010. Show a gap until three fresh readings are available, without filling it with the most recent value.  
Sources: manuals/11/article-128.md:7-15

## em-14
Answer: Archive restore uses the most recent complete copy from the local drawer (event 944163). An unreadable date stops the restore (event 156927). Ask the operator to identify the copy before continuing. Never choose by file size.  
Sources: manuals/05/article-148.md:19-25

## em-15
Answer: NOT DOCUMENTED. Other models reuse the oldest unpinned page and defer writes without discarding the sample when all pages are pinned, but no Pelaqrayay procedure or event numbers are documented.  
Sources: manuals/01/article-222.md:19-25, manuals/04/article-069.md:19-23, manuals/04/article-199.md:7-11, manuals/04/article-225.md:17-21, manuals/03/article-172.md:7-11, manuals/12/article-142.md:7-11, manuals/08/article-242.md:17-21, manuals/11/article-128.md:19-23, manuals/04/article-212.md:17-21