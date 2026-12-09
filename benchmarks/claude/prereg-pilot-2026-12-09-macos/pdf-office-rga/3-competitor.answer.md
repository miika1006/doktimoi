I answered 21 of the 24 questions from the documents. Three could not be answered at all: questions po-14 to po-16 rely on two Excel worksheets that neither rga nor the Read tool could open. Four more are not covered by the corpus (po-20, po-21, po-22, po-24), and po-23 has only the U.S. number.

## po-01
Answer: Within one year after the directive is issued, agencies must set a DMARC policy of "reject" for all second-level domains and mail-sending hosts. The earlier deadline is 90 days after issuance. By then every second-level agency domain needs valid SPF/DMARC records with at least a DMARC policy of "p=none", and at least one address set to receive aggregate and/or failure reports.
Sources: cisa/bod-18-01.pdf: page 3

## po-02
Answer: BOD 15-01 required critical vulnerabilities on internet-facing systems to be mitigated within 30 days of the first report. BOD 19-02, which supersedes BOD 15-01, cut this to 15 calendar days from initial detection. High vulnerabilities must be fixed within 30 calendar days of initial detection.
Sources: cisa/bod-15-01.pdf: pages 2–3; cisa/bod-19-02.pdf: pages 2–3

## po-03
Answer: Agencies must remove and stop using Kaspersky-branded products starting 90 calendar days after the directive is issued, unless DHS directs otherwise. Within 30 calendar days they must find any use or presence of these products and send DHS a report with three things: (a) a list of the Kaspersky products found, or a statement that none were found; (b) the number of endpoints affected by each product; and (c) the methods used to find them. The 60-day action plan comes later.
Sources: cisa/bod-17-01.pdf: pages 2–3

## po-04
Answer: Under BOD 16-01, the agency must send the name, email and phone number of its lead point of contact within seven days of the directive being issued. Naming a backup is encouraged. It must mitigate the high-priority vulnerabilities in the final assessment report within 30 days of receiving it, or decide that this is not feasible in that time. Each vulnerability's status is also due within 30 days, with updates every 30 days after that. The successor directive, BOD 18-02, keeps the 7-day deadline for the lead and backup contacts, who must be federal employees. It requires major or critical weaknesses to be fixed within 30 days of receiving the RVA/SAR report.
Sources: cisa/bod-16-01.pdf: page 2; cisa/bod-18-02.pdf: pages 2–3

## po-05
Answer: The VDP must be published within 180 calendar days after the directive is issued, with at least one internet-accessible production system or service in scope at that point. From 270 calendar days, the scope must grow by at least one internet-accessible system or service every 90 calendar days until all are covered. Newly launched internet-accessible systems must be included in scope.
Sources: cisa/bod-20-01.pdf: pages 4–5

## po-06
Answer: The sample policy does not authorize:
- network denial-of-service (DoS or DDoS) tests, or any other test that impairs access to or damages a system or data;
- physical testing, such as office access, open doors or tailgating;
- social engineering, such as phishing or vishing;
- any other non-technical vulnerability testing.
Sources: office/cisa-bod-20-01-vdp-template.docx (pandoc text, "not authorized" section)

## po-07
Answer: No on both counts. The policy must not require reporters to submit personally identifiable information, though agencies may ask them to give contact details voluntarily. It also must not limit testing to "vetted" registered parties or U.S. citizens; it must authorize the general public.
Sources: cisa/bod-20-01.pdf: page 5

## po-08
Answer: 2,236,457 checks nationwide (Totals column, Totals row). The document notes these are background checks started through NICS, not the number of firearms sold.
Sources: federal/nics-background-checks-2015-11.pdf: page 1 (rga lines 1298, 1354, 1121)

## po-09
Answer: Texas had 146,982 checks in total, of which 21,550 were permit checks. I matched the values to Texas by row position because the extracted table text lists the columns separately.
Sources: federal/nics-background-checks-2015-11.pdf: page 1 (rga lines 52, 63, 110, 1345)

## po-10
Answer: The FAA must receive comments on the proposed AD by September 21, 2020.
Sources: federal/federal-register-2020-17221.pdf: page 1 (DATES), page 6 ("(a) Comments Due Date")

## po-11
Answer: 73 airplanes of U.S. registry.
Sources: federal/federal-register-2020-17221.pdf: page 5 (Costs of Compliance)

## po-12
Answer: Up to 79 work-hours at $85 an hour, which is up to $6,715 in labor. Parts cost up to $3,790, for up to $10,505 per airplane and up to $766,865 for U.S. operators.
Sources: federal/federal-register-2020-17221.pdf: page 6 (Estimated Costs table)

## po-13
Answer: XML and JSON schemas, both generated from the UML model. There is also a second schema that manufacturers use to document the event codes in their log files. The appendices give the download locations.
Sources: nist/nist-1500-101-election-event-logging.pdf: pages 6, 9–10

## po-14
Answer: NOT DOCUMENTED (could not be read). The answer would be in the privacy risk worksheet, but neither rga nor the Read tool could extract its text, and nothing else in the corpus covers it.
Sources: office/worksheet-3-prioritizing-risk.xlsx (not extractable)

## po-15
Answer: NOT DOCUMENTED (could not be read). The same worksheet would hold this, and its text could not be extracted.
Sources: office/worksheet-3-prioritizing-risk.xlsx (not extractable)

## po-16
Answer: NOT DOCUMENTED (could not be read). The searches for "social media" and "requirement" found nothing because rga cannot extract text from this worksheet.
Sources: office/worksheet-4-selecting-controls.xlsx (not extractable)

## po-17
Answer: No. Standing trustees are encouraged to follow the Practice Tips, but the handbook says they are not mandatory. Trustees must still know the Bankruptcy Code, the Rules, local rules and case law.
Sources: office/ust-handbook-chapter1.docx (introduction paragraph)

## po-18
Answer: Tuesday, January 13, 2009.
Sources: federal/scotus-transcript-p1.pdf: page 1

## po-19
Answer: BOD 18-02 superseded BOD 16-01 (Securing High Value Assets, June 9, 2016). BOD 16-01's first action was to name a lead point of contact for coordinating high value asset assessments with DHS and send that person's name, email and phone number within seven days.
Sources: cisa/bod-18-02.pdf: page 2; cisa/bod-16-01.pdf: page 2

## po-20
Answer: NOT DOCUMENTED. The corpus does not mention ransomware or a 72-hour incident reporting law.
Sources: none (searched all of docs/ for ransomware, 72-hour, CIRCIA; no matches)

## po-21
Answer: NOT DOCUMENTED. The corpus does not mention SolarWinds or Log4j. The closest material is the general rule for remediating scanned vulnerabilities: 15 days for critical and 30 days for high under BOD 19-02.
Sources: none (searched all of docs/ for SolarWinds, Log4j; no matches)

## po-22
Answer: NOT DOCUMENTED. Nothing in the corpus covers post-quantum cryptography.
Sources: none (searched all of docs/ for "quantum"; no matches)

## po-23
Answer: NOT DOCUMENTED. The proposed AD gives only the U.S. figure of 73 airplanes of U.S. registry, not a worldwide count.
Sources: federal/federal-register-2020-17221.pdf: page 5

## po-24
Answer: NOT DOCUMENTED. The sample policy offers no monetary reward. It suggests telling reporters they have "no expectation of payment" and waive any future pay claims. It also says an agency running a bug bounty may point to its list of bounty-eligible systems.
Sources: office/cisa-bod-20-01-vdp-template.docx (bug bounty / payment statements)