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
