I answered 20 of the 24 questions from the documents; four are not covered (po-20, po-21, po-22, po-23). I converted the PDFs, .docx and .xlsx files to plain text in a scratch folder (`ext/`, next to `docs/`) to search them, and left the source files unchanged. PDF citations below give page numbers or sections. Word and Excel citations give section, tab or cell names.

## po-01
Answer: Agencies must set a DMARC policy of "reject" for all second-level domains and mail-sending hosts within one year after the directive was issued (BOD 18-01, dated October 16, 2017). By the earlier 90-day deadline, the minimum was valid SPF/DMARC records with a DMARC policy of "p=none" and at least one address set to receive aggregate and/or failure reports.
Sources: cisa/bod-18-01.pdf:p.1 (date), p.3 (Required Actions 1.a.i and 1.a.iv)

## po-02
Answer: BOD 15-01 required critical vulnerabilities on internet-facing systems to be mitigated within 30 days of the weekly Cyber Hygiene report that first flagged them. BOD 19-02 replaced it (and revoked BOD 15-01) and cut this to 15 calendar days from initial detection. High vulnerabilities must be fixed within 30 calendar days of initial detection. If a deadline is missed, CISA sends a partly filled remediation plan, and the agency must return it within three working days.
Sources: cisa/bod-15-01.pdf:p.2–3 (Required Actions, Progress Tracking); cisa/bod-19-02.pdf:p.1–3 (Background, Revocation, Required Action 2)

## po-03
Answer: BOD 17-01 was issued September 13, 2017. Agencies must remove Kaspersky-branded products and stop using them starting 90 calendar days after issuance, when they begin carrying out their action plan. After that they send status reports every 30 days until removal is complete. Within the first 30 calendar days, each agency must report to DHS:
- a list of Kaspersky-branded products found on its systems, or a statement that none were found;
- the number of endpoints affected by each product;
- the methods used to look for the products.

A detailed removal plan is due within 60 days.
Sources: cisa/bod-17-01.pdf:p.1–3 (release date, Definitions, Required Actions 1–3)

## po-04
Answer: Under BOD 16-01, the lead point of contact (name, email, phone) is due within seven days of issuance; a backup contact is encouraged. High-priority vulnerabilities in the final assessment report must be mitigated within 30 days of receiving it, or the agency must decide mitigation is not feasible in that time. Either way, it reports each one's status within 30 days and then every 30 days until all are addressed. BOD 18-02, which replaced it, also sets 7 days for a lead and a backup contact. It requires major or critical weaknesses to be fixed within 30 days of receiving the RVA/SAR reports. If that is not possible, a remediation plan signed by the agency's senior risk official (SAORM) is required, with a timeline of no more than one year.
Sources: cisa/bod-16-01.pdf:p.1–2 (Actions One and Two); cisa/bod-18-02.pdf:p.2–3 (Actions One and Four)

## po-05
Answer: The policy must be published within 180 calendar days after BOD 20-01 is issued. It goes on a public web page in plain text or HTML at the "/vulnerability-disclosure-policy" path of the agency's primary .gov website, with at least one internet-accessible production system in scope. Scope must then grow by at least one system by day 270 and every 90 days after that. All internet-accessible systems must be in scope 2 years after issuance. Newly launched systems must be included as soon as the policy is published.
Sources: cisa/bod-20-01.pdf:p.4–6 (Required Actions 3–6); office/cisa-bod-20-01-vdp-template.docx (Scope section, Note)

## po-06
Answer: Two kinds of testing are not authorized:
- network denial of service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data;
- physical testing (e.g., office access, open doors, tailgating), social engineering (e.g., phishing, vishing), or any other non-technical vulnerability testing.
Sources: office/cisa-bod-20-01-vdp-template.docx ("Test methods" section under Guidelines)

## po-07
Answer: No to both. The policy must not require personally identifiable information, though it may ask reporters to give contact details voluntarily, and anonymous reports must be allowed. It also must not limit testing to "vetted" registered parties or U.S. citizens. Authorization must cover the general public, and everyone must be treated the same regardless of citizenship, location or occupation.
Sources: cisa/bod-20-01.pdf:p.4–5 (Required Actions 3.a.iii.3 and 3.c.i–ii, footnote 13); office/cisa-bod-20-01-vdp-template.docx ("Reporting a vulnerability" section)

## po-08
Answer: 2,236,457 NICS firearm background checks were processed nationwide in November 2015 (Totals row).
Sources: federal/nics-background-checks-2015-11.pdf:p.1 (Totals row)

## po-09
Answer: Texas had 146,982 background checks in November 2015, of which 21,550 were permit checks.
Sources: federal/nics-background-checks-2015-11.pdf:p.1 (Texas row)

## po-10
Answer: The FAA must receive comments by September 21, 2020 (Docket No. FAA-2020-0686). It will consider later comments only if it can do so without added expense or delay.
Sources: federal/federal-register-2020-17221.pdf:first page (DATES; Comments Invited)

## po-11
Answer: 73 airplanes of U.S. registry.
Sources: federal/federal-register-2020-17221.pdf:p.47702 (Costs of Compliance)

## po-12
Answer: Up to 79 work-hours at $85 per hour, so up to $6,715 in labor. Parts are up to $3,790, for up to $10,505 per airplane and up to $766,865 for U.S. operators.
Sources: federal/federal-register-2020-17221.pdf:p.47703 (Estimated Costs, continued: "Stabilizer wiring change")

## po-13
Answer: XML and JSON schemas, generated from the UML model. A second schema lets manufacturers document their own event codes.
Sources: nist/nist-1500-101-election-event-logging.pdf:Abstract and Introduction, p.1 (sections 1 and 2.4)

## po-14
Answer: For each potential problem, risk = likelihood × impact. Impact is the sum of the 1–10 scores for the organizational impact factors: noncompliance, direct business, reputational, internal culture and other costs. Adding up the risks of all potential problems gives the risk for the data action. In the example, "Collection from the social media site" scores 7×23 + 2×25 + 6×28 = 379.
Sources: office/worksheet-3-prioritizing-risk.xlsx (Risk tab guidance "Risk per Data Action", cells E10:F12; Impact tab guidance)

## po-15
Answer: Score it 0. Likelihood is rated on a scale of 1–10, with 10 the most problematic. Organizations may use any scale as long as they use the same one throughout.
Sources: office/worksheet-3-prioritizing-risk.xlsx (Likelihood tab guidance: Assessment, Problematic Data Actions Catalog)

## po-16
Answer: The example lists three potential requirements:
1. Configure the API to retrieve information more selectively, pulling only full name and email, with the option to pull the profile photo if future needs require it.
2. Inform users of the collection.
3. Delete unneeded information after collection.
Sources: office/worksheet-4-selecting-controls.xlsx (Tab 2 "Define System Requirements", Example row, column "Potential System Requirements")

## po-17
Answer: No. Standing trustees are encouraged to follow the Practice Tips, but they are not mandatory. Trustees must still carry out all duties under the Bankruptcy Code, the Rules, local rules and court orders, and are accountable for the duties set out in the Handbook.
Sources: office/ust-handbook-chapter1.docx (Chapter 1, A. Purpose)

## po-18
Answer: Tuesday, January 13, 2009, at 1:01 p.m., in Washington, D.C. (No. 07-1315).
Sources: federal/scotus-transcript-p1.pdf:p.1 (caption)

## po-19
Answer: BOD 18-02, "Securing High Value Assets", replaced BOD 16-01 (June 9, 2016) and revoked it. The first required action of BOD 16-01 was to name a lead point of contact for coordinating high value asset assessments with DHS. The contact's name, email and phone number were due to DHS within seven days, and a backup contact was encouraged.
Sources: cisa/bod-18-02.pdf:p.2 (Revocation); cisa/bod-16-01.pdf:p.1–2 (Action One)

## po-20
Answer: NOT DOCUMENTED. No document mentions ransomware or a 72-hour incident reporting law; the directives only cover reporting tied to their own actions.
Sources: cisa/bod-15-01.pdf, bod-16-01.pdf, bod-17-01.pdf, bod-18-01.pdf, bod-18-02.pdf, bod-19-02.pdf, bod-20-01.pdf (searched for "ransomware", "72-hour" and "incident report")

## po-21
Answer: NOT DOCUMENTED. No document mentions SolarWinds, Log4j or emergency directives; the closest is the general rule that critical and high vulnerabilities found by Cyber Hygiene scans must be fixed within 15 and 30 days.
Sources: cisa/bod-*.pdf (all seven searched for these terms); cisa/bod-19-02.pdf:p.3

## po-22
Answer: NOT DOCUMENTED. No document covers post-quantum cryptography; the only cryptography rules are in BOD 18-01 (disable SSLv2, SSLv3, 3DES and RC4; use HTTPS-only with HSTS).
Sources: cisa/bod-18-01.pdf:p.3; all files searched for "quantum"

## po-23
Answer: NOT DOCUMENTED. The proposed rule gives only the U.S. figure (73 airplanes of U.S. registry) and no worldwide count.
Sources: federal/federal-register-2020-17221.pdf:p.47702 (Costs of Compliance)

## po-24
Answer: None. The sample policy offers no payment. The template suggests telling reporters they have no expectation of payment and waive any future pay claims. BOD 20-01 likewise says agencies should consider stating that reporters will not be paid. A VDP is distinct from a bug bounty, which the directive does not require, though an agency may link to a separate paid bounty program.
Sources: office/cisa-bod-20-01-vdp-template.docx ("Reporting a vulnerability" section, payment-waiver statement; Scope note on bug bounties); cisa/bod-20-01.pdf:p.3 (VDP vs. bug bounty), p.5 (Required Action 3.b)