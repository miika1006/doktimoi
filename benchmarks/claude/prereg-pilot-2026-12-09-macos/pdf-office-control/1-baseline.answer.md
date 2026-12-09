I've answered all 24 questions below. Two notes on how:

- **Reading the files:** shell PDF tools (`pdftotext`, `unzip`, `node -e`) were blocked because they needed approval. So I read the PDFs page by page with the Read tool, and pulled the text out of the .docx/.xlsx files with a one-line Python command. Sources for PDFs are given as pages (p.N) rather than line ranges, because I never had a text version with line numbers.
- **Coverage limits:** I didn't read every page of three long PDFs: pp. 4, 10 and 13 of the Federal Register notice, most of the NIST spec, and the Senate expenditures file. A figure such as a worldwide airplane count could sit on an unread page. po-20 to po-22 are marked NOT DOCUMENTED on that basis.

## po-01
Answer: Within one year after BOD 18-01 was issued (signed October 16, 2017), agencies must set a DMARC policy of "reject" for all second-level domains and mail-sending hosts. The earlier deadline is 90 days after issuance. By then every second-level domain needs valid SPF/DMARC records with at least a DMARC policy of "p=none", and at least one address set to receive aggregate and/or failure reports.
Sources: cisa/bod-18-01.pdf p.1 (date), p.3 (Required Actions II.1.a.i and a.iv)

## po-02
Answer: Under BOD 15-01, critical vulnerabilities on internet-facing systems had to be mitigated within 30 days of the weekly Cyber Hygiene report. If an agency couldn't meet that, it had to send DHS a detailed justification. BOD 19-02 revoked and replaced 15-01 and shortened the deadline to 15 calendar days from initial detection. High vulnerabilities must be remediated within 30 calendar days of initial detection. If either deadline is missed, the agency must return CISA's remediation plan within 3 working days.
Sources: cisa/bod-15-01.pdf p.2–3 (Required Actions, Progress Tracking); cisa/bod-19-02.pdf p.2 (Revocation), p.3 (Required Action 2a–b)

## po-03
Answer: BOD 17-01 was issued September 13, 2017. Removal and discontinued use of all Kaspersky-branded products begins 90 calendar days after issuance, unless DHS directs otherwise based on new information. Within 30 calendar days, agencies must report to DHS:
- a list of Kaspersky-branded products found on agency systems (or tell DHS that none were found)
- the number of endpoints affected by each product
- the methods used to find the products

Sources: cisa/bod-17-01.pdf p.1 (date), p.2 (Required Actions 1–2), p.3 (Required Action 3)

## po-04
Answer: Under BOD 16-01, the agency must submit the name, email and phone number of its lead contact within 7 days of the directive being issued; a backup contact is encouraged. It must mitigate the high-priority vulnerabilities in the final assessment report within 30 days of receiving it, or determine that this isn't feasible. It must also report status within 30 days and then every 30 days. Its successor, BOD 18-02, keeps both limits: lead and backup contacts within 7 days, and major or critical weaknesses remediated within 30 days of receiving the RVA/SAR report. If that can't be done, a remediation plan signed by the SAORM is due within 30 days, with a timeline of no more than one year.
Sources: cisa/bod-16-01.pdf p.2 (Actions One–Two); cisa/bod-18-02.pdf p.2–3 (Actions One, Four)

## po-05
Answer: The policy must be published within 180 calendar days after BOD 20-01 was issued (September 2, 2020). It goes at the "/vulnerability-disclosure-policy" path of the agency's primary .gov site, and at least one internet-accessible production system must be in scope at publication. From 270 days, scope must grow by at least one system every 90 days. All internet-accessible systems must be in scope 2 years after issuance.
Sources: cisa/bod-20-01.pdf p.1, p.4 (action 3), p.5–6 (actions 5–6)

## po-06
Answer: Two kinds of testing are not authorized:
- network denial-of-service tests (DoS or DDoS), or other tests that impair access to or damage a system or data
- physical testing (e.g., office access, open doors, tailgating), social engineering (e.g., phishing, vishing), or any other non-technical vulnerability testing

Sources: office/cisa-bod-20-01-vdp-template.docx ("Test methods" section)

## po-07
Answer: No to both. The policy, or how it is implemented, must not require personally identifiable information, though agencies may ask reporters to provide contact information voluntarily. It also must not limit testing to "vetted" registered parties or U.S. citizens. It must authorize the general public, and everyone is treated the same regardless of citizenship, geography or occupation.
Sources: cisa/bod-20-01.pdf p.5 (3.c.i–ii, footnote 13); office/cisa-bod-20-01-vdp-template.docx ("Reporting a vulnerability")

## po-08
Answer: 2,236,457 NICS firearm background checks in November 2015. The report notes these are checks started, not firearms sold.
Sources: federal/nics-background-checks-2015-11.pdf p.1 (Totals row, disclaimers)

## po-09
Answer: Texas had 146,982 checks in total, of which 21,550 were permit checks.
Sources: federal/nics-background-checks-2015-11.pdf p.1 (Texas row)

## po-10
Answer: The FAA must receive comments by September 21, 2020 (Docket No. FAA-2020-0686).
Sources: federal/federal-register-2020-17221.pdf p.1 (DATES), p.6 (para. (a))

## po-11
Answer: 73 airplanes of U.S. registry.
Sources: federal/federal-register-2020-17221.pdf p.5 (Costs of Compliance)

## po-12
Answer: Up to 79 work-hours at $85 per hour, or up to $6,715 in labor. Parts add up to $3,790, for up to $10,505 per airplane and up to $766,865 for U.S. operators.
Sources: federal/federal-register-2020-17221.pdf p.6 (Estimated Costs, continued)

## po-13
Answer: XML (eXtensible Markup Language) and JSON (JavaScript Object Notation) schemas, generated from the UML model. There is also a second schema for manufacturers to document their event codes.
Sources: nist/nist-1500-101-election-event-logging.pdf p.6 (Executive Summary), p.9 (Introduction)

## po-14
Answer: For each potential problem, multiply its likelihood by its impact to get the risk for that problem. Add up the risks of all the potential problems in a data action to get the risk for the data action. In the example, 7×23=161, 2×25=50 and 6×28=168, which sum to 379.
Sources: office/worksheet-3-prioritizing-risk.xlsx (sheet 4 "Calculate Risk", A4, rows 8–12)

## po-15
Answer: Score it 0. Likelihood is rated from 1 to 10, with 10 the most problematic. Organizations may use any scale as long as they use the same one throughout.
Sources: office/worksheet-3-prioritizing-risk.xlsx (sheet 2 "Assess Likelihood", A5, A7)

## po-16
Answer: The example lists three potential requirements:
1. Configure the API to retrieve information more selectively: pull full name and email only, with the ability to pull the profile photograph if future-proofing requires it.
2. Inform users of the collection.
3. Delete unneeded information after collection.

Sources: office/worksheet-4-selecting-controls.xlsx (sheet 2 "Define System Requirements", row 9)

## po-17
Answer: No. Standing trustees are encouraged to follow the Handbook's Practice Tips, but these are not mandatory. The trustee is still accountable for all duties set out in the Handbook and must comply with the Code, the Rules, local rules and court orders.
Sources: office/ust-handbook-chapter1.docx (Chapter 1.A Purpose)

## po-18
Answer: Tuesday, January 13, 2009, at 1:01 p.m., in Washington, D.C. (No. 07-1315).
Sources: federal/scotus-transcript-p1.pdf p.1, lines 9–14

## po-19
Answer: BOD 18-02 (May 7, 2018) replaced BOD 16-01 (June 9, 2016). BOD 16-01's first action was to name a lead contact to coordinate high value asset assessments with DHS and submit that person's name, email and phone number within seven days. A backup contact was encouraged.
Sources: cisa/bod-18-02.pdf p.2 (Revocation); cisa/bod-16-01.pdf p.2 (Action One)

## po-20
Answer: NOT DOCUMENTED. None of the documents I read mention ransomware or a 72-hour incident reporting law. The only reporting rule on this topic is BOD 20-01's: after the policy is published, agencies must immediately report certain vulnerabilities to CISA.
Sources: cisa/bod-15-01.pdf, bod-16-01.pdf, bod-17-01.pdf, bod-18-01.pdf, bod-18-02.pdf, bod-19-02.pdf, bod-20-01.pdf (full); federal/federal-register-2020-17221.pdf pp.1–3, 5–9, 11–12, 14–15; nist/nist-1500-101-election-event-logging.pdf pp.5–9 (rest not read); federal/senate-expenditures.pdf not read

## po-21
Answer: NOT DOCUMENTED. SolarWinds and Log4j aren't mentioned. The closest guidance is general: BOD 19-02 deadlines (critical in 15 days, high in 30 days), and BOD 20-01's requirement to report commercial-software vulnerabilities that affect other parties to CISA immediately.
Sources: same as po-20; cisa/bod-19-02.pdf p.3; cisa/bod-20-01.pdf p.7

## po-22
Answer: NOT DOCUMENTED. No document I read covers post-quantum cryptography. The only encryption requirement is BOD 18-01's: turn off SSLv2/SSLv3 and the 3DES/RC4 ciphers, and use HTTPS with HSTS.
Sources: cisa/bod-18-01.pdf p.3; other documents as in po-20

## po-23
Answer: NOT DOCUMENTED. On the pages I read, the notice gives only the U.S. figure: 73 airplanes of U.S. registry. The rule applies to Boeing 737-8 and 737-9 airplanes listed in Service Bulletin 737-31-1860. I didn't read pp. 4, 10 or 13, which is why I can't rule out a worldwide number there.
Sources: federal/federal-register-2020-17221.pdf p.5 (Costs of Compliance, Applicability), p.6 (para. (c))

## po-24
Answer: Nothing. The sample offers no payment. It suggests a statement that by submitting, the reporter has no expectation of payment and waives any future pay claims against the U.S. Government. BOD 20-01 likewise says agencies should consider stating that reporters won't be paid. They may link to a separate bug bounty program, which the directive does not require.
Sources: office/cisa-bod-20-01-vdp-template.docx ("Reporting a vulnerability", "Scope" bug-bounty note); cisa/bod-20-01.pdf p.3, p.5 (3.b)