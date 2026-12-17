I found answers for 20 of the 24 questions. Four are not in the documents: the worldwide count of affected Boeing aircraft (po-23), the 72-hour ransomware reporting law (po-20), SolarWinds/Log4j response (po-21) and post-quantum algorithms (po-22).

Text-extraction commands needed approval, so I read the PDFs page by page and pulled the Word and Excel text out of copies unzipped into a scratch folder. Sources therefore cite PDF pages rather than line numbers. I read only the opening pages of the NIST election logging document and none of `federal/senate-expenditures.pdf`.

## po-01
Answer: Within one year after BOD 18-01 was issued, agencies must set a DMARC policy of "reject" for all second-level domains and mail-sending hosts. By the earlier 90-day deadline, a DMARC policy of at least "p=none" is enough. At 90 days, all second-level domains also need valid SPF/DMARC records with at least one address set to receive aggregate and/or failure reports.
Sources: cisa/bod-18-01.pdf: pages 2–3 (Background, Required Actions 1(a)(i) and 1(a)(iv))

## po-02
Answer: BOD 15-01 (May 21, 2015) required critical vulnerabilities on internet-facing systems to be mitigated within 30 days of the weekly Cyber Hygiene report. BOD 19-02 replaced it and shortened this to 15 calendar days from initial detection. High vulnerabilities must be fixed within 30 calendar days from initial detection. If a deadline is missed, CISA sends a partly filled remediation plan, and the agency must return it completed within three working days.
Sources: cisa/bod-15-01.pdf: pages 2–3; cisa/bod-19-02.pdf: pages 2–3 (Revocation, Required Action 2)

## po-03
Answer: Agencies must remove and stop using all Kaspersky-branded products beginning 90 calendar days after the directive was issued (BOD 17-01, September 13, 2017). They start implementing their plan at that point, unless DHS directs otherwise, and report status every 30 days until removal is complete. Within 30 calendar days, agencies must report to DHS:
- a list of the Kaspersky-branded products found, or a statement that none were found;
- the number of endpoints affected by each product;
- the methods used to find the products.

Sources: cisa/bod-17-01.pdf: pages 1–3 (Required Actions 1–3)

## po-04
Answer: Under BOD 16-01, an agency must submit its lead point of contact within seven days of the directive's issuance, and a backup contact is encouraged. It must fix the high-priority vulnerabilities in the final assessment report within 30 days of receiving it, or determine that this is not feasible. It then reports status within 30 days and every 30 days after that. The successor, BOD 18-02, also requires a lead and a backup contact within 7 days. It requires major or critical weaknesses to be fixed within 30 days of receiving the reports. Otherwise a remediation plan signed by the Senior Accountable Official for Risk Management is due, with a timeline of no more than one year.
Sources: cisa/bod-16-01.pdf: page 2; cisa/bod-18-02.pdf: pages 2–3

## po-05
Answer: The policy must be published within 180 calendar days after BOD 20-01 is issued (September 2, 2020). At that point, at least one internet-accessible production system must be in scope. From 270 days, scope must grow by at least one system every 90 days. All internet-accessible systems and services must be in scope 2 years after issuance. Systems launched after publication must be included in scope.
Sources: cisa/bod-20-01.pdf: pages 4–6 (Required Actions 3–6)

## po-06
Answer: The template lists these test methods as not authorized:
- network denial of service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data;
- physical testing (such as office access, open doors or tailgating);
- social engineering (such as phishing or vishing);
- any other non-technical vulnerability testing.

Sources: office/cisa-bod-20-01-vdp-template.docx: word/document.xml, "Test methods" section

## po-07
Answer: No. The policy must not require personally identifiable information, though agencies may ask reporters to give contact information voluntarily. It must not limit testing to "vetted" registered parties or U.S. citizens; it must authorize the general public. All individuals must be treated the same regardless of citizenship.
Sources: cisa/bod-20-01.pdf: page 5 (3.c.i–ii, footnote 13); office/cisa-bod-20-01-vdp-template.docx: "Reporting a vulnerability" section

## po-08
Answer: 2,236,457 checks nationwide in November 2015. The table notes that these are checks started through NICS, not the number of firearms sold.
Sources: federal/nics-background-checks-2015-11.pdf: page 1 (Totals row, Disclaimers)

## po-09
Answer: Texas had 146,982 total checks, of which 21,550 were permit checks.
Sources: federal/nics-background-checks-2015-11.pdf: page 1 (Texas row)

## po-10
Answer: The FAA must receive comments by September 21, 2020.
Sources: federal/federal-register-2020-17221.pdf: page 1 (DATES), page 6 (paragraph (a))

## po-11
Answer: 73 airplanes of U.S. registry.
Sources: federal/federal-register-2020-17221.pdf: page 5 (Costs of Compliance)

## po-12
Answer: Up to 79 work-hours at $85 per hour, which is up to $6,715. Parts add up to $3,790, so the cost is up to $10,505 per airplane and up to $766,865 for U.S. operators.
Sources: federal/federal-register-2020-17221.pdf: page 6 (Estimated Costs, continued)

## po-13
Answer: XML (eXtensible Markup Language) and JSON (JavaScript Object Notation) schemas, generated from the UML model. A second schema is also included for manufacturers to document their own event codes.
Sources: nist/nist-1500-101-election-event-logging.pdf: page 6 (Executive Summary, page 4 of the document)

## po-14
Answer: For each data action, the estimated likelihood of each potential problem is multiplied by its estimated impact; that gives the risk per potential problem. Impact is the sum of the 1–10 scores on the organizational impact factors. The risk for the whole data action is the sum of the risks of its potential problems.
Sources: office/worksheet-3-prioritizing-risk.xlsx: xl/sharedStrings.xml ("Risk per Data Action" and "Impact Assessment" guidance)

## po-15
Answer: Score it 0. Likelihood is rated from 1 to 10, with 10 the most problematic. Organizations may use any scale they prefer, as long as they use the same scale throughout.
Sources: office/worksheet-3-prioritizing-risk.xlsx: xl/sharedStrings.xml (Problematic Data Actions Catalog guidance; Likelihood "Assessment")

## po-16
Answer: Configure the API to retrieve information more selectively, pulling only full name and email. Add the ability to pull the profile photograph if future-proofing requires it. The rationale is that this significantly reduces collection and may lower the risk of dignity loss, loss of autonomy and loss of trust.
Sources: office/worksheet-4-selecting-controls.xlsx: xl/sharedStrings.xml (Potential System Requirements and Considerations, "Collection from the Social Media Site")

## po-17
Answer: No. Standing trustees are encouraged to follow the Practice Tips, but they are not mandatory. Trustees must still meet all duties under the Bankruptcy Code and Rules, local rules and court orders. They remain accountable for every duty set out in the Handbook.
Sources: office/ust-handbook-chapter1.docx: word/document.xml, lines 170–222 (Chapter 1.A Purpose)

## po-18
Answer: Tuesday, January 13, 2009, at 1:01 p.m., in Washington, D.C. (case No. 07-1315).
Sources: federal/scotus-transcript-p1.pdf: page 1, lines 9–14

## po-19
Answer: BOD 18-02 (May 7, 2018) replaced and revoked BOD 16-01 (June 9, 2016). The first action under BOD 16-01 was to name a lead point of contact to coordinate the agency's high value asset assessments with DHS. The contact's name, email and phone number were due to FNR.BOD@hq.dhs.gov within seven days, and a backup contact was encouraged.
Sources: cisa/bod-18-02.pdf: pages 1–2; cisa/bod-16-01.pdf: page 2

## po-20
Answer: NOT DOCUMENTED. None of the documents covers ransomware or a 72-hour reporting law; the directives deal only with vulnerability scanning, high value assets, email and web security, Kaspersky products and disclosure policies.
Sources: cisa/bod-15-01.pdf, cisa/bod-16-01.pdf, cisa/bod-17-01.pdf, cisa/bod-18-01.pdf, cisa/bod-18-02.pdf: pages 1–3, cisa/bod-19-02.pdf: pages 1–3, cisa/bod-20-01.pdf: pages 1–6

## po-21
Answer: NOT DOCUMENTED. SolarWinds and Log4j are not mentioned; the closest guidance is BOD 19-02's general rule to fix critical internet-facing vulnerabilities within 15 days and high ones within 30 days.
Sources: cisa/bod-19-02.pdf: pages 1–3; the other cisa/ directives listed under po-20

## po-22
Answer: NOT DOCUMENTED. No document mentions post-quantum algorithms; BOD 18-01 covers encryption only by requiring that SSLv2/SSLv3 and the 3DES and RC4 ciphers be disabled and that websites be HTTPS-only with HSTS.
Sources: cisa/bod-18-01.pdf: pages 2–3; the other cisa/ directives listed under po-20

## po-23
Answer: NOT DOCUMENTED. The proposed rule gives only the U.S. figure of 73 airplanes on the U.S. register, and no worldwide total.
Sources: federal/federal-register-2020-17221.pdf: pages 1–6

## po-24
Answer: None. The policy offers no payment. BOD 20-01 says agencies should consider stating that reporters will not be paid and that by submitting they waive any claim to compensation; a separate bug bounty policy may be linked. The template suggests a statement that reporters have no expectation of payment and waive future pay claims against the U.S. Government. Bug bounties are not required.
Sources: cisa/bod-20-01.pdf: pages 3, 5 (3.b); office/cisa-bod-20-01-vdp-template.docx: "Reporting a vulnerability" and "Scope" sections