# p-lean working notes (WIP, remove or fold into the README at the end)

Goal: fewer search output tokens at equal accuracy. Gates against t10.json and the replays.

Dev runs (search tokens kube/fi-law/mixed/node; base 19548/23756/16240/30240):
- Budget x0.75: coverage equal but replays drop (heldout 71->70, meeting 43->39). Rejected.
- Weak chunks out of the depth phase: meeting replay drops (a single-term identifier query's
  chunk scores below the other query's chunks). Exempting chunks where one unit holds every
  term of a query fixes it.
- Ranks >= 3 get only their best unit (no whole, no other units), weak cut 0.6/0.7, query-complete
  exemption: 17374/22674/14271/25910 (0.6), 16998/22674/14190/25214 (0.7), gates OK.
- Cutting non-novel chunks below 0.8-0.9 of top loses mn-19, na-16, network-additive. Rejected.
- Markdown reference definitions as silent units: node-api -190 more (budget refills).
- Whole display of ranks 1-2 only up to 400/600/800 tokens: replays drop at 400 and 600
  (batch 70->68/69, heldout 71->64), 800 changes little. Rejected.
- KEEP=1 (weak cut also at rank 1): loses fl-20, replays drop. Rejected.
- Clean implementation (TOP=3, WEAK=0.7 with query-complete exemption, other matching units
  only for the first WHOLE_TOP chunks): 16998/22508/13805/25198, finnish-dispatch equal,
  replays equal (70/71/43, 18/18).
- Markdown link reference definitions are silent units (as comments), and comment units are no
  longer split into lines (a long comment or definition block was split and shown as text
  lines); a chunk with only silent units is not a core. node-api search 25198 -> 23614, v1
  26470 -> 24940, mixed-notes -67, others equal, gates OK.
- Short chunks below TOP shown by their best unit too: loses na-16. Rejected.
- KEEP=1 only when chunk 0 is the top by a factor 2 (0.5): -660 total, gates OK but replay
  tokens move; at 0.7 replays drop. Rejected as too small for an extra rule.
- MORE_TOP 3 -> 2 (more units only for the chunks also filled whole): kube -313, fi-law -159,
  mixed -173, node -596, gates OK. Kept. ADJACENT 2 (-175 total) and MORE 0.7 (-570) not kept.

## Blind gate (go-docs, open-records, pdf-office; aggregates only)
- Full dev design (TOP 3 with lower chunks best unit only, WEAK 0.7, MORE_TOP 2): go-docs 17->15
  covered (28->25 phrases), open-records 14->13. Not shippable.
- Ablations on the gate aggregates: WEAK 0.7 costs open-records 1 and go-docs 1 phrase; lower
  chunks without their other matching units cost go-docs 2 phrases (also when only units with a
  query term the best unit lacks are kept). Weak chunks out of the depth phase raise go-docs and
  pdf-office tokens (+320, +620). All rejected.
- Kept: TOP 3 for whole display only (lower chunks keep every matching unit), link reference
  definitions silent, comments not split, all-silent chunks not cores. Dev: kube -44, fi-law -346,
  mixed -1765, node -2553, gates OK.
- Front matter shown only when it matches: -145 on mixed-notes; dropped (records may keep facts there).
