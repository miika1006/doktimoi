I answered 21 of the 24 questions from the documents. Three are not documented: the ransomware/72-hour question (po-20), the SolarWinds/Log4j question (po-21) and the post-quantum question (po-22). For the PDF, Word and Excel files I extracted the text into scratch copies. The locations below are sections or pages in the original files, and the line numbers match the extracted text, not the binary files. The source files were not modified.

## po-01
Answer: Within one year after the directive was issued (BOD 18-01, signed Oct 16, 2017), agencies must set a DMARC policy of "reject" for all second-level domains and mail-sending hosts. The earlier deadline is 90 days after issuance. By then every second-level domain needs valid SPF/DMARC records with at least a DMARC policy of "p=none", and at least one address set to receive aggregate and/or failure reports. All internet-facing mail servers must also offer STARTTLS by then.
Sources: cisa/bod-18-01.pdf: header and §II Required Actions 1(a)(i) and (iv), pp. 1–3 (extracted lines 10–16, 95–121)

## po-02
Answer: BOD 15-01 required critical vulnerabilities on internet-facing systems to be mitigated within 30 days of the weekly Cyber Hygiene report (counted from the first report of the vulnerability). If an agency could not meet that, it had to send DHS a detailed justification. BOD 19-02 supersedes BOD 15-01 and shortens this to 15 calendar days from initial detection. High vulnerabilities must be remediated within 30 calendar days of initial detection. If either deadline is missed, CISA sends a partially filled remediation plan, and the agency must return it completed within 3 working days.
Sources: cisa/bod-15-01.pdf: Required Actions and Progress Tracking, p. 2 (lines 75–95); cisa/bod-19-02.pdf: supersession statement and Required Action 2, pp. 1–3 (lines 50–76, 105–119)

## po-03
Answer: Agencies must start removing and stopping all use of Kaspersky-branded products 90 calendar days after the directive was issued (BOD 17-01, Sept 13, 2017), unless DHS directs otherwise. After that they report status to DHS every 30 days until removal is complete. Within the first 30 calendar days, agencies must find Kaspersky products on all federal information systems and report three things to DHS:
- a list of the products found, or a statement that none were found
- the number of endpoints affected by each product
- the methods used to find the products
Sources: cisa/bod-17-01.pdf: Required Actions 1–3, pp. 1–2 (lines 10, 63–112)

## po-04
Answer: Under BOD 16-01, the agency must submit the name, email address(es) and phone number of its lead point of contact within seven days of issuance. Naming a backup contact is encouraged. The agency must mitigate the high-priority vulnerabilities in the final high value asset assessment report within 30 days of receiving it, or determine that this is not feasible. It must report each finding's status within 30 days and then every 30 days until all are addressed. Its successor, BOD 18-02, keeps the same timelines: a lead and backup contact within 7 days, and remediation of major or critical weaknesses within 30 days.
Sources: cisa/bod-16-01.pdf: Actions One and Two, p. 2 (lines 51–77); cisa/bod-18-02.pdf: Actions One and Four, pp. 2–3 (lines 66–76, 125–132)

## po-05
Answer: The policy must be published within 180 calendar days after BOD 20-01 is issued. It goes at the "/vulnerability-disclosure-policy" path of the agency's primary .gov website, in plain text or HTML, and at least one internet-accessible production system must be in scope. Systems launched after publication must be in scope. From 270 days, scope must grow by at least one system every 90 days. All internet-accessible systems must be in scope 2 years after issuance.
Sources: cisa/bod-20-01.pdf: Required Actions 3–6, pp. 4–6 (lines 167–178, 231–243, 262–263)

## po-06
Answer: The template says two kinds of testing are not authorized:
- network denial-of-service tests (DoS or DDoS), or other tests that impair access to or damage a system or data
- physical testing (e.g. office access, open doors, tailgating), social engineering (e.g. phishing, vishing), or any other non-technical vulnerability testing
Sources: office/cisa-bod-20-01-vdp-template.docx: "Test methods" section (lines 37–40)

## po-07
Answer: No to both. The policy must not require personally identifiable information, though the agency may ask the reporter to give contact details voluntarily, and reporters must be able to submit anonymously. It also must not limit testing to "vetted" registered parties or U.S. citizens. The policy must authorize the general public, and everyone must be treated the same regardless of citizenship, geography or occupation.
Sources: cisa/bod-20-01.pdf: Required Action 3(a)(iii)(3) and 3(c)(i)–(ii) with footnote 13, pp. 4–5 (lines 188, 222–226, 249–251); office/cisa-bod-20-01-vdp-template.docx: line 72

## po-08
Answer: 2,236,457 background checks in total for November 2015.
Sources: federal/nics-background-checks-2015-11.pdf: Totals row (lines 2, 60)

## po-09
Answer: Texas had 146,982 checks in total, of which 21,550 were permit checks.
Sources: federal/nics-background-checks-2015-11.pdf: Texas row (lines 4, 51)

## po-10
Answer: The FAA must receive comments by September 21, 2020.
Sources: federal/federal-register-2020-17221.pdf: DATES, p. 47699 (lines 79–82)

## po-11
Answer: 73 airplanes of U.S. registry.
Sources: federal/federal-register-2020-17221.pdf: Costs of Compliance, p. 47702 (line 461)

## po-12
Answer: Up to 79 work-hours at $85 per hour, so up to $6,715 in labor. Parts add up to $3,790, for up to $10,505 per airplane and up to $766,865 for U.S. operators.
Sources: federal/federal-register-2020-17221.pdf: Estimated Costs table, p. 47703 (lines 484–489)

## po-13
Answer: XML and JSON schemas, generated from the UML model. They can be downloaded along with the specification and the UML models.
Sources: nist/nist-1500-101-election-event-logging.pdf: Introduction (lines 278–283) and downloads list (lines 1063–1067)

## po-14
Answer: For each potential problem, the estimated likelihood is multiplied by its estimated impact to give the risk per potential problem. The impact is the sum of the 1–10 scores across the organizational impact factors. Adding up the risks of all potential problems in a data action gives the risk per data action. The sample formulas follow the same pattern: C×D for each problem, then SUM.
Sources: office/worksheet-3-prioritizing-risk.xlsx: guidance texts "Risk per Data Action" and "Impact Assessment" (sharedStrings), and the Risk sheet formulas (C10*D10, SUM(E10:E12))

## po-15
Answer: Score it 0. Likelihood is rated on a 1–10 scale, with 10 the most problematic. Organizations may use any scale they prefer as long as they use the same one throughout the process.
Sources: office/worksheet-3-prioritizing-risk.xlsx: guidance texts "Problematic Data Actions Catalog" and "Likelihood Assessment" (sharedStrings)

## po-16
Answer: The example lists three potential system requirements for "Collection from the Social Media Site":
1. Configure the API to retrieve information more selectively: pull full name and email only, with the capability to pull the profile photograph if future-proofing requires it.
2. Inform users of the collection.
3. Delete unneeded information after collection.
Sources: office/worksheet-4-selecting-controls.xlsx: "Task 2: Define System Requirements" sheet, cell C9 (Potential System Requirements)

## po-17
Answer: No. Standing trustees are encouraged to follow the Practice Tips, but these are not considered mandatory. The trustee is still accountable for all duties in the Handbook and must comply with the Bankruptcy Code, the Rules, local rules and court orders.
Sources: office/ust-handbook-chapter1.docx: Chapter 1 §A Purpose (lines 180–234)

## po-18
Answer: Tuesday, January 13, 2009.
Sources: federal/scotus-transcript-p1.pdf: cover page (lines 8–22)

## po-19
Answer: BOD 18-02 (Securing High Value Assets) replaced and revoked BOD 16-01 (June 9, 2016). BOD 16-01's first action was to name a lead point of contact to coordinate high value asset assessments with DHS, and submit that person's name, email and phone within seven days. Naming a backup was encouraged.
Sources: cisa/bod-18-02.pdf: Revocation, p. 2 (lines 57–58); cisa/bod-16-01.pdf: Action One, p. 2 (lines 51–58)

## po-20
Answer: NOT DOCUMENTED. The documents contain nothing on ransomware or a 72-hour incident reporting law.
Sources: searched all documents in cisa/, federal/, nist/, office/ (terms: ransomware, 72-hour, CIRCIA)

## po-21
Answer: NOT DOCUMENTED. The documents do not mention SolarWinds or Log4j. The nearest guidance is the general timelines for fixing vulnerabilities: BOD 19-02 (critical within 15 days, high within 30) and BOD 17-01 on removing Kaspersky products.
Sources: searched all documents (terms: SolarWinds, Log4j, supply chain, Emergency Directive); cisa/bod-19-02.pdf lines 105–110

## po-22
Answer: NOT DOCUMENTED. No document covers post-quantum algorithms. BOD 18-01 only requires removing weak protocols and ciphers (SSLv2/v3, 3DES, RC4).
Sources: searched all documents (terms: quantum, cryptograph); cisa/bod-18-01.pdf lines 85, 111–130

## po-23
Answer: NOT DOCUMENTED. The proposed directive gives only the U.S. figure: 73 airplanes of U.S. registry. It has no worldwide count.
Sources: federal/federal-register-2020-17221.pdf: Costs of Compliance (line 461) and Applicability (searched "airplanes", "fleet", "worldwide")

## po-24
Answer: None. The sample policy offers no payment. It suggests a statement that reporters have no expectation of payment and waive any future pay claims against the U.S. Government, and it allows a link to a separate bug bounty program if one exists. BOD 20-01 likewise says agencies should consider stating that reporters will not be paid.
Sources: office/cisa-bod-20-01-vdp-template.docx: lines 67, 84; cisa/bod-20-01.pdf: Required Action 3(b), p. 5 (lines 218–221)