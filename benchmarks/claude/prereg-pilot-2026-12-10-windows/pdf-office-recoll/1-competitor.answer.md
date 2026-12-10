I answered 21 of the 24 questions from the corpus. Three are not covered: po-20 (ransomware under the 72-hour law), po-21 (SolarWinds/Log4j) and po-22 (post-quantum algorithms). Searches for those terms found no matches in any of the 15 documents. The search tool shows no line numbers for PDFs, so I cite PDF pages. For the Federal Register rule I also give the printed page numbers. For .docx and .xlsx files I cite the section or sheet.

## po-01
Answer: Agencies must set a DMARC policy of "reject" for all second-level domains and mail-sending hosts within one year after the directive is issued (BOD 18-01, issued October 2017). The earlier deadline is 90 days after issuance. By then all second-level agency domains need valid SPF/DMARC records with at least a DMARC policy of "p=none", and at least one address must be set to receive aggregate and/or failure reports.
Sources: cisa/bod-18-01.pdf: p.1 (issue date), p.3 (Required Actions 1.a.i and 1.a.iv)

## po-02
Answer: BOD 15-01 required critical vulnerabilities on internet-facing systems to be fixed within 30 days of the weekly Cyber Hygiene report. Its successor, BOD 19-02, cut this to 15 calendar days from initial detection, and BOD 19-02 revokes BOD 15-01. Under BOD 19-02, high vulnerabilities must be fixed within 30 calendar days of initial detection. If a deadline is missed, the agency must return a completed remediation plan within 3 working days of receiving it.
Sources: cisa/bod-15-01.pdf: p.2–3 (Required Actions, Progress Tracking); cisa/bod-19-02.pdf: p.1–3 (Background, Revocation, Required Action 2)

## po-03
Answer: BOD 17-01 (released September 13, 2017) requires agencies to remove Kaspersky-branded products and stop using them, starting 90 calendar days after the directive is issued. Within the first 30 calendar days, agencies must find any use of Kaspersky-branded products and send DHS a report with:
- a list of the products found, or a statement that none were found;
- the number of endpoints affected by each product;
- the methods used to find the products.

A detailed removal plan is due within 60 days. Status reports are due every 30 days from day 90.
Sources: cisa/bod-17-01.pdf: p.1–3 (Required Actions 1–3)

## po-04
Answer: Under BOD 16-01, the agency must send DHS the name, email address(es) and phone number of its lead contact within seven days of issuance. Sending a backup contact is encouraged. It must fix the high-priority vulnerabilities in the final assessment report within 30 days of receiving it, or decide that this is not feasible in that time. Within those 30 days it must report the status of each one, then send updates every 30 days. BOD 18-02, which replaced it, keeps 7 days for a lead contact and at least one backup. It requires major or critical weaknesses to be fixed within 30 days. If that is not possible, the agency submits a remediation plan signed by its senior risk official (SAORM), with a timeline of no more than one year.
Sources: cisa/bod-16-01.pdf: p.2 (Actions One and Two); cisa/bod-18-02.pdf: p.2–3 (Actions One and Four)

## po-05
Answer: Under BOD 20-01, the agency must publish its vulnerability disclosure policy within 180 calendar days after the directive is issued. It goes at the "/vulnerability-disclosure-policy" path of the agency's primary .gov website, and at least one internet-accessible production system must be in scope. By 270 days, and every 90 days after that, the scope must grow by at least one system. All internet-accessible systems or services must be in scope 2 years after issuance.
Sources: cisa/bod-20-01.pdf: p.4–6 (Required Actions 3, 5, 6)

## po-06
Answer: The sample policy does not authorize two kinds of testing:
- network denial-of-service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data;
- physical testing (e.g. office access, open doors, tailgating), social engineering (e.g. phishing, vishing), or any other non-technical testing.

Services not listed in scope are also excluded from testing.
Sources: office/cisa-bod-20-01-vdp-template.docx: "Test methods" and "Scope" sections

## po-07
Answer: No to both. The policy must not require reporters to submit personally identifiable information, though the agency may ask them to give contact information voluntarily. It must not limit testing to "vetted" registered parties or U.S. citizens. It must authorize the general public, and everyone must be treated the same regardless of citizenship.
Sources: cisa/bod-20-01.pdf: p.5 (Required Action 3.c.i–ii, footnote 13); office/cisa-bod-20-01-vdp-template.docx: "Reporting a vulnerability" section

## po-08
Answer: 2,236,457 NICS firearm background checks nationwide in November 2015. The document notes that these are checks started, not the number of firearms sold.
Sources: federal/nics-background-checks-2015-11.pdf: p.1 (Totals row/column, Disclaimers)

## po-09
Answer: Texas had 146,982 checks in total, of which 21,550 were permit checks.
Sources: federal/nics-background-checks-2015-11.pdf: p.1 (Texas row, Permit and Totals columns)

## po-10
Answer: The FAA must receive comments on the proposed AD by September 21, 2020.
Sources: federal/federal-register-2020-17221.pdf: p.1 (85 FR 47698, DATES)

## po-11
Answer: 73 airplanes of U.S. registry.
Sources: federal/federal-register-2020-17221.pdf: p.5 (85 FR 47702, Costs of Compliance)

## po-12
Answer: The stabilizer wiring change is estimated at up to 79 work-hours × $85 per hour, so up to $6,715 in labor. Parts are up to $3,790, for up to $10,505 per airplane and up to $766,865 for U.S. operators.
Sources: federal/federal-register-2020-17221.pdf: p.6 (85 FR 47703, Estimated Costs table)

## po-13
Answer: XML (eXtensible Markup Language) and JSON (JavaScript Object Notation) schemas, both generated from the election event logging UML model. A second schema lets manufacturers document their logs.
Sources: nist/nist-1500-101-election-event-logging.pdf: p.6, p.9

## po-14
Answer: For each potential problem, the estimated likelihood is multiplied by its estimated impact, which gives the risk per potential problem. Impact is the sum of the 1–10 scores for the organizational impact factors. The risks of all potential problems for a data action are added together to give the risk per data action.
Sources: office/worksheet-3-prioritizing-risk.xlsx: guidance text ("Risk per Data Action", "Impact Assessment")

## po-15
Answer: Score it 0. Likelihood is rated on a scale from 1 to 10, where 10 is most problematic. Organizations may use any scale they prefer, as long as they use the same scale throughout.
Sources: office/worksheet-3-prioritizing-risk.xlsx: guidance text ("Problematic Data Actions Catalog", "Task 1: Assess Likelihood")

## po-16
Answer: The example proposes three requirements:
1. Configure the API to retrieve information more selectively: pull only full name and email, with the option to pull the profile photograph if future-proofing needs it.
2. Inform users of the collection.
3. Delete unneeded information after collection.
Sources: office/worksheet-4-selecting-controls.xlsx: example row "Collection from the Social Media Site" (Potential System Requirements)

## po-17
Answer: No. Standing trustees are encouraged to follow the handbook's Practice Tips, but these are not mandatory. The trustee must still comply with all duties under the Bankruptcy Code and Rules, local rules and court orders.
Sources: office/ust-handbook-chapter1.docx: Chapter 1, section A "Purpose"

## po-18
Answer: Tuesday, January 13, 2009, at 1:01 p.m., in Washington, D.C. (No. 07-1315).
Sources: federal/scotus-transcript-p1.pdf: p.1, lines 8–14

## po-19
Answer: BOD 18-02 (May 7, 2018) replaced and revoked BOD 16-01. BOD 16-01's Action One asked each agency to name a lead contact for coordinating high value asset assessments with DHS. The agency had to send that contact's name, email address(es) and phone number within seven days, and sending a backup contact was encouraged.
Sources: cisa/bod-18-02.pdf: p.1–2 (Revocation); cisa/bod-16-01.pdf: p.2 (Action One)

## po-20
Answer: NOT DOCUMENTED. The corpus does not mention ransomware or a 72-hour incident reporting law. The closest guidance is in BOD 20-01: handling procedures must say how any current or past impact of a reported vulnerability will be treated as an incident or breach, and certain vulnerability reports must be sent to CISA immediately.
Sources: cisa/bod-20-01.pdf: p.6–7; search for ransomware/CIRCIA/"72 hours" across all docs returned 0 results

## po-21
Answer: NOT DOCUMENTED. SolarWinds and Log4j do not appear in the corpus. The directives only cover general vulnerability handling, such as BOD 19-02's 15-day and 30-day remediation deadlines.
Sources: cisa/bod-19-02.pdf: p.2–3; search for SolarWinds/Log4j across all docs returned 0 results

## po-22
Answer: NOT DOCUMENTED. Post-quantum encryption is not mentioned anywhere. The only cryptography requirements are in BOD 18-01: disable SSLv2/SSLv3 and 3DES/RC4, and use HTTPS with HSTS.
Sources: cisa/bod-18-01.pdf: p.3; search for quantum/post-quantum across all docs returned 0 results

## po-23
Answer: NOT DOCUMENTED. The proposed AD gives no worldwide count. It only says the AD affects 73 airplanes of U.S. registry.
Sources: federal/federal-register-2020-17221.pdf: p.5 (85 FR 47702); "world" does not appear in the extracted text

## po-24
Answer: NOT DOCUMENTED. The sample policy offers no amount. It suggests a statement that reporters have no expectation of payment and waive any future pay claims. BOD 20-01 likewise says agencies should consider stating that reporters will not be paid, and does not require bug bounty programs.
Sources: office/cisa-bod-20-01-vdp-template.docx: "Reporting a vulnerability" section; cisa/bod-20-01.pdf: p.3, p.5 (3.b)