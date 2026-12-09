I have answers for 21 of the 24 questions. Questions 20, 21 and 22 (ransomware under the 72-hour law, SolarWinds/Log4j, post-quantum algorithms) are not covered: a search of the whole corpus finds none of those terms. The source files are PDF, DOCX and XLSX, so line ranges in my own text copies would not match the originals. Locations are given as pages, sections or sheet/tab names instead.

## po-01
Answer: Within one year after BOD 18-01 is issued (it is dated Oct 16, 2017), agencies must set a DMARC policy of "reject" for all second-level domains and mail-sending hosts. The earlier deadline is 90 days after issuance. By then all second-level agency domains need valid SPF/DMARC records, with at least a DMARC policy of "p=none" and at least one address that receives aggregate and/or failure reports. All internet-facing mail servers must also offer STARTTLS by that 90-day point.
Sources: cisa/bod-18-01.pdf p.1 (date), p.3 (Required Actions 1.a.i and 1.a.iv)

## po-02
Answer: BOD 15-01 (May 21, 2015) required critical vulnerabilities (CVSS score of 10) on internet-facing systems to be mitigated within 30 days of the weekly Cyber Hygiene report. Its successor, BOD 19-02 (April 29, 2019), revoked it and shortened the deadline to 15 calendar days from initial detection. Under BOD 19-02, high vulnerabilities must be fixed within 30 calendar days from initial detection. If a deadline is missed, CISA sends a remediation plan, and the agency must return it completed within 3 working days. Under BOD 15-01, an agency that could not meet the 30 days had to give DHS a detailed justification.
Sources: cisa/bod-15-01.pdf p.1–3 (Background, Required Actions, Progress Tracking); cisa/bod-19-02.pdf p.1–3 (Background, Revocation, Required Action 2)

## po-03
Answer: BOD 17-01 (issued Sept 13, 2017) covers Kaspersky-branded products. Agencies must remove them and stop present and future use beginning 90 calendar days after issuance. That is also when they start carrying out their plan of action, unless DHS directs otherwise. Within the first 30 calendar days, agencies must report to DHS:
- a list of Kaspersky-branded products found on their systems, or a statement that none were found;
- the number of endpoints affected by each product;
- the methods used to find the products.

A detailed removal plan is due at 60 days. Status reports follow every 30 days after day 90.
Sources: cisa/bod-17-01.pdf p.1–3 (Definitions; Required Actions 1–3)

## po-04
Answer: Under BOD 16-01, the agency must submit its lead point of contact (name, email, phone) within seven days of the directive; naming a backup is encouraged. It must mitigate the high-priority vulnerabilities in DHS's final assessment report within 30 days of receiving the report, or decide that mitigation is not feasible in that time. It must report each one's status within those 30 days and then every 30 days until all are addressed. The successor, BOD 18-02, keeps the 7-day deadline but requires a lead and at least one backup contact, both federal employees. It requires major or critical weaknesses to be fixed within 30 days of receiving the report. If that is not possible, a remediation plan signed by the SAORM (the senior official accountable for risk management) is due, with a timeline of no more than one year.
Sources: cisa/bod-16-01.pdf p.2 (Actions One and Two); cisa/bod-18-02.pdf p.2–3 (Actions One and Four)

## po-05
Answer: Within 180 calendar days after BOD 20-01 is issued, the agency must publish its policy at the "/vulnerability-disclosure-policy" path of its primary .gov website. At least one internet-accessible production system must be in scope when it is published. Any newly launched internet-accessible system must be in scope after publication. By 270 days, and every 90 days after that, scope must grow by at least one system. At 2 years after issuance, all internet-accessible systems or services must be in scope.
Sources: cisa/bod-20-01.pdf p.4–6 (Required Actions 3–6)

## po-06
Answer: The template lists two kinds of testing that are not authorized:
- network denial-of-service tests (DoS or DDoS), or other tests that impair access to or damage a system or data;
- physical testing (e.g. office access, open doors, tailgating), social engineering (e.g. phishing, vishing), or any other non-technical vulnerability testing.
Sources: office/cisa-bod-20-01-vdp-template.docx, "Guidelines – Test methods" section

## po-07
Answer: No to both. The policy, or how it is carried out, must not require reporters to submit personally identifiable information, though agencies may ask them to give contact information voluntarily. It also must not limit testing to "vetted" registered parties or U.S. citizens. The policy must authorize the general public, and everyone must be treated the same regardless of citizenship, location, job or any other distinguishing factor. The policy must also tell reporters clearly that they may report anonymously.
Sources: cisa/bod-20-01.pdf p.4–5 (Required Action 3.a.iii.3, 3.c.i–ii, footnote 13); office/cisa-bod-20-01-vdp-template.docx, "Reporting a vulnerability"

## po-08
Answer: 2,236,457 NICS firearm background checks nationwide in November 2015. The report notes that these are checks started through NICS, not the number of firearms sold.
Sources: federal/nics-background-checks-2015-11.pdf p.1 (Totals row; Disclaimers)

## po-09
Answer: Texas had 146,982 checks in total, and 21,550 of them were permit checks.
Sources: federal/nics-background-checks-2015-11.pdf p.1 (Texas row)

## po-10
Answer: The FAA must receive comments by September 21, 2020. The rule is the proposed AD on the Boeing 737-8/737-9 (737 MAX), Docket FAA-2020-0686.
Sources: federal/federal-register-2020-17221.pdf p.47698 (DATES); proposed AD paragraph (a) "Comments Due Date" (p.47703)

## po-11
Answer: 73 airplanes of U.S. registry.
Sources: federal/federal-register-2020-17221.pdf p.47702 (Costs of Compliance)

## po-12
Answer: Up to 79 work-hours at $85 per hour, which is up to $6,715 in labor. Parts are up to $3,790, so the cost per airplane is up to $10,505 and the cost on U.S. operators is up to $766,865.
Sources: federal/federal-register-2020-17221.pdf p.47703 (Estimated Costs table, "Stabilizer wiring change")

## po-13
Answer: XML and JSON schemas, both generated from the UML model. The publication also includes a second schema that manufacturers use to document their own event codes. The XML and JSON schemas can be downloaded along with the specification and the UML models.
Sources: nist/nist-1500-101-election-event-logging.pdf Executive Summary and Introduction; Appendix on file locations (p.30)

## po-14
Answer: For each potential problem, multiply its likelihood by its impact to get the risk per potential problem. Impact is the sum of the 1–10 scores given to the organizational impact factors: noncompliance, direct business, reputational, internal culture and other costs. The risk per data action is the sum of the risks of all its potential problems. The worksheet also shows each data action's share of total system risk and its rank.
Sources: office/worksheet-3-prioritizing-risk.xlsx, Risk tab ("Risk per Data Action" guidance, formulas C×D and SUM), Impact tab guidance, Risk Prioritization SAMPLE tab

## po-15
Answer: Score it 0. Likelihood is rated from 1 to 10, with 10 the most problematic. Organizations may use any scale they prefer, as long as they use the same scale throughout the process.
Sources: office/worksheet-3-prioritizing-risk.xlsx, Likelihood tab guidance ("Problematic Data Actions Catalog" and "Assessment" notes)

## po-16
Answer: The example lists three potential system requirements for "Collection from the Social Media Site":
1. Configure the API to retrieve information more selectively, pulling only full name and email, with the option to pull the profile photo if future needs require it.
2. Inform users of the collection.
3. Delete unneeded information after collection.
Sources: office/worksheet-4-selecting-controls.xlsx, Tab 2 "Define System Requirements" example (shared strings)

## po-17
Answer: No. Standing trustees are encouraged to follow the Practice Tips, but they are not mandatory. The trustee must still be familiar with the Bankruptcy Code, the Rules, local rules and case law.
Sources: office/ust-handbook-chapter1.docx, Chapter 1 – Introduction, "Purpose" section

## po-18
Answer: Tuesday, January 13, 2009, at 1:01 p.m. (No. 07-1315).
Sources: federal/scotus-transcript-p1.pdf p.1

## po-19
Answer: BOD 18-02, "Securing High Value Assets" (May 7, 2018), replaced and revoked BOD 16-01 (June 9, 2016). BOD 16-01's first action was to name a lead point of contact to coordinate the high value asset assessments with DHS. Agencies had to submit that person's name, email and phone number within seven days, and submitting a backup was encouraged.
Sources: cisa/bod-18-02.pdf p.2 (Revocation); cisa/bod-16-01.pdf p.2 (Action One)

## po-20
Answer: NOT DOCUMENTED. The documents do not mention ransomware or a 72-hour incident reporting law; the closest point is BOD 20-01, which says any current or past impact of a reported vulnerability should be assessed and treated as an incident or breach as applicable.
Sources: cisa/bod-15-01.pdf, bod-16-01.pdf, bod-17-01.pdf, bod-18-01.pdf, bod-18-02.pdf, bod-19-02.pdf, bod-20-01.pdf (p.6); full-corpus search

## po-21
Answer: NOT DOCUMENTED. Neither SolarWinds nor Log4j appears in the documents; the closest point is BOD 20-01, which tells agencies to report immediately to CISA any credible reports of new vulnerabilities in commercial software or services that are likely to affect others.
Sources: cisa/bod-20-01.pdf p.7 (Required Action 8); full-corpus search

## po-22
Answer: NOT DOCUMENTED. The documents say nothing about post-quantum algorithms; the only cryptography requirement is BOD 18-01's order to disable SSLv2/SSLv3 and the 3DES and RC4 ciphers on mail and web servers, and to use HTTPS with HSTS.
Sources: cisa/bod-18-01.pdf p.3; full-corpus search

## po-23
Answer: NOT DOCUMENTED. The proposed AD gives only the U.S. figure of 73 airplanes of U.S. registry and says it applies to Model 737-8 and 737-9 airplanes identified in Boeing Special Attention Service Bulletin 737-31-1860.
Sources: federal/federal-register-2020-17221.pdf p.47702 (Costs of Compliance), paragraph (c) Applicability

## po-24
Answer: No money. The sample policy offers no payment. It suggests a statement that reporters have no expectation of payment and waive any future pay claims against the U.S. Government. BOD 20-01 says agencies should consider stating that reporters will not be paid, and may link to a separate bug bounty program if they have one. The directive does not require bug bounties.
Sources: office/cisa-bod-20-01-vdp-template.docx, "Reporting a vulnerability" section; cisa/bod-20-01.pdf p.3 (bug bounty paragraph), p.5 (Required Action 3.b)