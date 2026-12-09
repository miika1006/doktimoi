The documents answer 20 of the 24 questions. Questions po-20, po-21, po-22 and po-23 are not answered in them.

## po-01
Answer: Agencies must set a DMARC policy of "reject" for all second-level domains and mail-sending hosts within one year after the directive is issued (BOD 18-01, signed Oct 16, 2017). The earlier deadline is 90 days after issuance. By then all second-level agency domains need valid SPF/DMARC records with at least a DMARC policy of "p=none", and at least one address defined to receive aggregate and/or failure reports.
Sources: cisa/bod-18-01.pdf:p.1 (date), p.3 (Required Actions 1.a.i and 1.a.iv)

## po-02
Answer: BOD 15-01 required critical vulnerabilities on internet-facing systems to be mitigated within 30 days of the weekly Cyber Hygiene report being issued. Its successor, BOD 19-02, revoked it and shortened the deadline to 15 calendar days from initial detection. High vulnerabilities must be remediated within 30 calendar days of initial detection. If a deadline is missed, CISA sends a remediation plan, and the agency must return it completed within 3 working days.
Sources: cisa/bod-15-01.pdf:p.2-3 (Required Actions, Progress Tracking); cisa/bod-19-02.pdf:p.2 (Revocation), p.3 (Required Action 2a-b)

## po-03
Answer: Agencies must begin removing and stopping use of Kaspersky-branded products 90 calendar days after the directive is issued (BOD 17-01, Sept 13, 2017), unless DHS directs otherwise. After that they send status reports every 30 days. Within the first 30 calendar days they must report three things to DHS:
- a list of Kaspersky-branded products found, or a statement that none were found
- the number of endpoints affected by each product
- the methods used to identify the products

Sources: cisa/bod-17-01.pdf:p.2-3 (Required Actions 1-3)

## po-04
Answer:
- **BOD 16-01:** name a lead point of contact (name, email, phone) within seven days of issuance; a backup contact is encouraged. High-priority vulnerabilities in the final assessment report must be mitigated within 30 days of receiving it, or the agency must decide that mitigation in that time is not feasible. Either way, it reports status within 30 days and then every 30 days.
- **BOD 18-02 (successor):** submit a lead and a backup federal-employee contact within 7 days. Major or critical weaknesses must be remediated within 30 days of receiving the report. Otherwise the agency submits a remediation plan signed by its Senior Accountable Official for Risk Management (SAORM), with a timeline of at most one year.

Sources: cisa/bod-16-01.pdf:p.2 (Actions One and Two); cisa/bod-18-02.pdf:p.2-3 (Actions One and Four)

## po-05
Answer: The vulnerability disclosure policy must be published within 180 calendar days after BOD 20-01 is issued (Sept 2, 2020), at the "/vulnerability-disclosure-policy" path of the agency's primary .gov website. At least one internet-accessible production system must be in scope when it is published. Starting 270 days after issuance, the scope must grow by at least one system every 90 days. All internet-accessible systems or services must be in scope 2 years after issuance.
Sources: cisa/bod-20-01.pdf:p.4 (item 3), p.5-6 (items 5-6)

## po-06
Answer: The sample policy does not authorize these test methods:
- network denial-of-service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data
- physical testing (e.g. office access, open doors, tailgating)
- social engineering (e.g. phishing, vishing)
- any other non-technical vulnerability testing

Its guidelines also say not to use exploits to compromise or exfiltrate data, establish persistent command-line access, or pivot to other systems.
Sources: office/cisa-bod-20-01-vdp-template.docx (Guidelines; "Test methods" section)

## po-07
Answer: No to both. The policy must not require personally identifiable information, though agencies may ask reporters to give contact information voluntarily, and reporters must be allowed to submit anonymously. It also must not limit testing to "vetted" registered parties or U.S. citizens. It must authorize the general public, and everyone is treated the same regardless of citizenship, geography or occupation.
Sources: cisa/bod-20-01.pdf:p.5 (item 3.c.i-ii, footnote 13), p.4 (3.a.iii.3); office/cisa-bod-20-01-vdp-template.docx (Reporting a vulnerability)

## po-08
Answer: 2,236,457 firearm background checks in total for November 2015. The table notes that this is the number of checks started through NICS, not the number of firearms sold.
Sources: federal/nics-background-checks-2015-11.pdf:p.1 (Totals row, Disclaimers)

## po-09
Answer: Texas had 146,982 background checks in total, of which 21,550 were permit checks.
Sources: federal/nics-background-checks-2015-11.pdf:p.1 (Texas row)

## po-10
Answer: September 21, 2020. The FAA must receive comments by then. It may also consider later comments if it can do so without extra expense or delay.
Sources: federal/federal-register-2020-17221.pdf:p.1 (DATES, Comments Invited), p.6 (paragraph (a))

## po-11
Answer: 73 airplanes of U.S. registry.
Sources: federal/federal-register-2020-17221.pdf:p.5-6 (Costs of Compliance)

## po-12
Answer: Up to 79 work-hours at $85 per hour, which is up to $6,715 in labor. Parts are up to $3,790, so each airplane costs up to $10,505, and up to $766,865 across U.S. operators.
Sources: federal/federal-register-2020-17221.pdf:p.6 (Estimated Costs—Continued table)

## po-13
Answer: XML and JSON schemas, generated from the UML model. There is also a second "documentation" schema that manufacturers use to describe their event codes. The schemas and UML models can be downloaded from GitHub (usnistgov/ElectionEventLogging) and vote.nist.gov.
Sources: nist/nist-1500-101-election-event-logging.pdf:p.6, p.9, p.16 (2.4), p.32 (Appendix)

## po-14
Answer: For each potential problem, the estimated likelihood (scored 1-10) is multiplied by the estimated impact. The impact is the sum of the 1-10 scores given to the organizational impact factors. Adding up the risks of all potential problems gives the estimated risk for the data action.
Sources: office/worksheet-3-prioritizing-risk.xlsx (Risk sheet A4; Impact sheet A5)

## po-15
Answer: Score it 0. Likelihood is rated from 1 to 10, with 10 the most problematic. Organizations may use any other scale as long as they use the same one throughout the process.
Sources: office/worksheet-3-prioritizing-risk.xlsx (Likelihood sheet A5, A7)

## po-16
Answer: The example proposes three requirements:
1. Configure the API to retrieve information more granularly, pulling only full name and email, with the option to pull the profile photograph if future-proofing requires it.
2. Inform users of the collection.
3. Delete unneeded information after collection.

The example lists this against dignity loss, and also notes loss of autonomy and loss of trust as problems.
Sources: office/worksheet-4-selecting-controls.xlsx (Define System Requirements sheet A9-C9, B9-B11)

## po-17
Answer: No. Standing trustees are encouraged to follow the Practice Tips, but they are not mandatory. Trustees still must comply with the Bankruptcy Code and Rules, local rules and court orders.
Sources: office/ust-handbook-chapter1.docx (introduction/purpose paragraphs)

## po-18
Answer: Tuesday, January 13, 2009, starting at 1:01 p.m. (No. 07-1315).
Sources: federal/scotus-transcript-p1.pdf:p.1

## po-19
Answer: BOD 18-02, "Securing High Value Assets" (May 7, 2018), replaced and revoked BOD 16-01 (June 9, 2016). BOD 16-01's first action was to name a lead point of contact to coordinate high value asset assessments with DHS, and to send that contact's name, email and phone number to DHS within seven days. Submitting a backup contact was encouraged.
Sources: cisa/bod-18-02.pdf:p.2 (Revocation); cisa/bod-16-01.pdf:p.2 (Action One)

## po-20
Answer: NOT DOCUMENTED. None of the documents mention ransomware or a 72-hour incident reporting law; the directives cover only their own deadlines for scanning, remediation and disclosure.
Sources: all PDFs searched for "ransomware" and "72 hours"; cisa/*.pdf, office/*.docx checked

## po-21
Answer: NOT DOCUMENTED. SolarWinds and Log4j are not mentioned anywhere. The nearest guidance is BOD 19-02's 15-day and 30-day remediation deadlines for critical and high internet-facing vulnerabilities, and BOD 20-01's requirement to report vulnerabilities in commercial software to CISA immediately.
Sources: all PDFs searched; cisa/bod-19-02.pdf:p.3; cisa/bod-20-01.pdf:p.7

## po-22
Answer: NOT DOCUMENTED. None of the documents mention post-quantum or quantum cryptography. The only cryptography requirement is BOD 18-01's order to disable SSLv2/SSLv3 and the 3DES/RC4 ciphers.
Sources: all PDFs searched for "quantum"; cisa/bod-18-01.pdf:p.3

## po-23
Answer: NOT DOCUMENTED. The proposed rule gives no worldwide count. It states only that 73 airplanes of U.S. registry are affected, with applicability set by the line numbers in Boeing Service Bulletin 737-31-1860.
Sources: federal/federal-register-2020-17221.pdf:p.5-6 (Explanation of Change to the Applicability; Costs of Compliance)

## po-24
Answer: No money. The sample policy offers no payment. It suggests a statement that reporters have no expectation of payment and waive any future pay claims against the U.S. Government. BOD 20-01 likewise says agencies should consider stating that reporters will not be paid. It allows linking to a separate bug bounty policy but does not require one.
Sources: office/cisa-bod-20-01-vdp-template.docx (Reporting a vulnerability); cisa/bod-20-01.pdf:p.3, p.5 (item 3.b)