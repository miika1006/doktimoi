I found answers to 20 of the 24 questions. Four are not covered by the documents: po-20 (ransomware), po-21 (SolarWinds/Log4j), po-22 (post-quantum) and po-23 (worldwide fleet size). Because the files are PDF, DOCX and XLSX, I extracted their text before searching. The locations below are pages, sections or spreadsheet parts, not line numbers in the original files.

## po-01
Answer: Agencies must set a DMARC policy of "reject" on all second-level domains and mail-sending hosts within one year after BOD 18-01 is issued. The earlier deadline is 90 days, and by then a policy of at least "p=none" is enough. The record must also name at least one recipient for aggregate and/or failure reports, and the domain needs valid SPF/DMARC records.
Sources: cisa/bod-18-01.pdf, p.3 (Required Actions II.1.a.i and II.1.a.iv)

## po-02
Answer: BOD 15-01 required critical vulnerabilities on internet-facing systems to be fixed within 30 days of the weekly Cyber Hygiene report. BOD 19-02 replaced it and shortened this to 15 calendar days from initial detection. High vulnerabilities must be fixed within 30 calendar days of initial detection. If an agency misses these deadlines, CISA sends a remediation plan, which the agency must return completed within 3 working days.
Sources: cisa/bod-15-01.pdf, pp.2-3 (Required Actions, Progress Tracking); cisa/bod-19-02.pdf, pp.1-3 (Background, Revocation, Required Action 2)

## po-03
Answer: Removal and discontinued use of Kaspersky-branded products starts 90 calendar days after BOD 17-01 is issued, unless DHS directs otherwise based on new information. Within the first 30 calendar days, agencies must find any use or presence of Kaspersky products on all federal information systems and send DHS a report. The report must include (a) a list of the products found, or a statement that none were found, (b) the number of endpoints affected by each product, and (c) the methods used to find them. A removal plan is then due within 60 days.
Sources: cisa/bod-17-01.pdf, pp.2-3 (Required Actions 1-3)

## po-04
Answer: Under BOD 16-01, the agency must submit the name, email and phone number of its lead contact within 7 days of the directive; naming a backup contact is encouraged. It must mitigate the high-priority vulnerabilities in the final assessment report within 30 days of receiving it, or decide that this is not feasible in that time. Either way, it reports status within 30 days and then every 30 days until all are addressed. BOD 18-02 keeps the 7-day deadline but requires a lead and at least one backup, both federal employees. It requires major or critical weaknesses to be fixed within 30 days. If that is impossible, a remediation plan signed by the SAORM is needed, with a timeline of no more than one year.
Sources: cisa/bod-16-01.pdf, p.2 (Actions One and Two); cisa/bod-18-02.pdf, pp.2-4 (Actions One and Four)

## po-05
Answer: The policy must be published within 180 calendar days after BOD 20-01 is issued. It goes at the "/vulnerability-disclosure-policy" path of the agency's primary .gov site, and at least one internet-accessible production system must be in scope. By day 270, and every 90 days after that, the scope must grow by at least one system. All internet-accessible systems must be in scope 2 years after issuance. Newly launched systems must be included once the policy is published.
Sources: cisa/bod-20-01.pdf, pp.4-6 (Required Actions 3-6)

## po-06
Answer: The template does not authorize network denial-of-service tests (DoS or DDoS) or other tests that impair access to, or damage, a system or data. It also excludes physical testing (for example office access, open doors, tailgating), social engineering (for example phishing, vishing) and any other non-technical vulnerability testing.
Sources: office/cisa-bod-20-01-vdp-template.docx, "Test methods" section

## po-07
Answer: No to both. The policy must not require reporters to submit personally identifiable information, though agencies may ask them to give contact information voluntarily, and reports may be anonymous. It also must not limit testing to "vetted" registered parties or U.S. citizens. It must authorize the general public, and everyone must be treated the same regardless of citizenship, location or occupation.
Sources: cisa/bod-20-01.pdf, p.5 (Required Action 3.c and footnote 13); office/cisa-bod-20-01-vdp-template.docx, "Reporting a vulnerability" section

## po-08
Answer: 2,236,457 NICS firearm background checks in November 2015. These are checks started through NICS, not the number of firearms sold.
Sources: federal/nics-background-checks-2015-11.pdf, p.1 (Totals row and disclaimers)

## po-09
Answer: Texas had 146,982 checks in total, of which 21,550 were permit checks.
Sources: federal/nics-background-checks-2015-11.pdf, p.1 (Texas row)

## po-10
Answer: The FAA must receive comments by September 21, 2020 (Docket No. FAA-2020-0686, covering the Boeing 737-8 and 737-9).
Sources: federal/federal-register-2020-17221.pdf, p.47697 (DATES) and the proposed AD, paragraph (a) Comments Due Date

## po-11
Answer: 73 airplanes on the U.S. register.
Sources: federal/federal-register-2020-17221.pdf, Costs of Compliance section (pp.47702-47703)

## po-12
Answer: Up to 79 work-hours at $85 per hour, which is up to $6,715 in labor. Parts add up to $3,790, for up to $10,505 per airplane and up to $766,865 for U.S. operators.
Sources: federal/federal-register-2020-17221.pdf, p.47703 (Estimated Costs, continued)

## po-13
Answer: XML and JSON schemas, generated from the UML model. There is also a second schema that manufacturers use to document their event codes.
Sources: nist/nist-1500-101-election-event-logging.pdf, Abstract and Section 1 (Introduction), and Section 2.4 (Documentation schema)

## po-14
Answer: For each potential problem, multiply its likelihood by its impact. Impact is the sum of the 1-10 scores for the organizational impact factors: noncompliance, direct business, reputational, internal culture and other costs. The risk of a data action is the sum of the risks of all its potential problems.
Sources: office/worksheet-3-prioritizing-risk.xlsx, sharedStrings (Risk tab guidance "Risk per Data Action", Impact tab assessment guidance) and Risk sheet formulas (C*D, SUM)

## po-15
Answer: Score it as 0. Likelihood is rated from 1 to 10, with 10 the most problematic. Organizations may use another scale as long as they use the same one throughout.
Sources: office/worksheet-3-prioritizing-risk.xlsx, sharedStrings (Likelihood tab guidance: Problematic Data Actions Catalog note and "Assessment" text)

## po-16
Answer: The example's first requirement is to configure the API to retrieve information more granularly, pulling only full name and email, with the option to pull the profile photo if future-proofing requires it. The example lists two more potential requirements: tell users about the collection, and delete unneeded information after collecting it.
Sources: office/worksheet-4-selecting-controls.xlsx, Tab 2 "Define System Requirements" example (sharedStrings)

## po-17
Answer: No. The handbook says standing trustees are encouraged to follow its Practice Tips, but they are not mandatory.
Sources: office/ust-handbook-chapter1.docx, Chapter 1 introductory paragraph

## po-18
Answer: Tuesday, January 13, 2009, at 1:01 p.m. (No. 07-1315).
Sources: federal/scotus-transcript-p1.pdf, p.1 (lines 9-14)

## po-19
Answer: BOD 18-02 (Securing High Value Assets, May 7, 2018) replaced and revoked BOD 16-01 (June 9, 2016). BOD 16-01's first action asked agencies to name a lead point of contact for coordinating high value asset assessments with DHS. They had to send that person's name, email and phone number within 7 days, and naming a backup was encouraged.
Sources: cisa/bod-18-02.pdf, p.2 (Revocation); cisa/bod-16-01.pdf, p.2 (Action One)

## po-20
Answer: NOT DOCUMENTED. None of the documents mention ransomware or a 72-hour incident reporting law; the closest is BOD 20-01, which says past or current impact from reported vulnerabilities should be treated as an incident or breach and some reports should go straight to CISA.
Sources: all extracted documents (keyword search); cisa/bod-20-01.pdf, pp.6-7

## po-21
Answer: NOT DOCUMENTED. SolarWinds and Log4j do not appear in any document; the directives only cover general rules such as fixing Cyber Hygiene vulnerabilities (BOD 19-02) and reporting vulnerabilities in commercial software to CISA (BOD 20-01).
Sources: all extracted documents (keyword search); cisa/bod-19-02.pdf; cisa/bod-20-01.pdf, p.7

## po-22
Answer: NOT DOCUMENTED. Post-quantum algorithms are not mentioned; the only cryptography rules are in BOD 18-01, which requires disabling SSLv2, SSLv3, 3DES and RC4 and using HTTPS with HSTS.
Sources: all extracted documents (keyword search); cisa/bod-18-01.pdf, p.3

## po-23
Answer: NOT DOCUMENTED. The proposed AD gives only the U.S. figure of 73 airplanes on the U.S. register and no worldwide count.
Sources: federal/federal-register-2020-17221.pdf, Costs of Compliance and Applicability sections

## po-24
Answer: NOT DOCUMENTED as an amount: the template offers no money. Instead it suggests a statement that reporters have no expectation of payment and give up any future pay claims. BOD 20-01 says agencies should consider stating that reporters will not be paid, may link to a separate paid bug bounty policy, and are not required to run one.
Sources: office/cisa-bod-20-01-vdp-template.docx, "Reporting a vulnerability" section; cisa/bod-20-01.pdf, pp.3 and 5 (bug bounty paragraph, Required Action 3.b)