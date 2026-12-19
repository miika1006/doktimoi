I answered 20 of the 24 questions from the documents. Four are not documented: po-20, po-21, po-22 and po-23. Most PDFs are scanned, so I read them by page and the sources below give page numbers rather than line ranges. I read the Office files by extracting their XML, so their sources name the section, sheet or cell.

## po-01
Answer: Agencies must set a DMARC policy of "reject" (the strongest) for all second-level domains and mail-sending hosts within one year after the directive is issued. The earlier deadline is 90 days. By then every second-level agency domain needs valid SPF/DMARC records with at least a DMARC policy of "p=none" and at least one address set to receive aggregate and/or failure reports. All internet-facing mail servers must also offer STARTTLS by that date.
Sources: cisa/bod-18-01.pdf: page 2 (Email Authentication), page 3 (Required Actions 1.a.i and 1.a.iv)

## po-02
Answer: BOD 15-01 required critical vulnerabilities on internet-facing systems to be fixed within 30 days of the weekly Cyber Hygiene report. If an agency could not meet that, it had to send DHS a detailed justification. BOD 19-02 replaced and revoked BOD 15-01 and shortened the deadline to 15 calendar days from initial detection. High vulnerabilities must be fixed within 30 calendar days of initial detection. If either deadline is missed, CISA sends a partly filled remediation plan, and the agency must return it completed within three working days.
Sources: cisa/bod-15-01.pdf: pages 2–3 (Required Actions, Progress Tracking); cisa/bod-19-02.pdf: page 2 (Revocation), page 3 (Required Action 2a–b)

## po-03
Answer: The directive covers Kaspersky-branded products. Agencies must remove them and stop present and future use beginning 90 calendar days after the directive is issued (it was issued September 13, 2017). "Unless directed otherwise by DHS based on new information," agencies then start carrying out their plan and send status reports every 30 days. Within the first 30 calendar days, agencies must report to DHS:
- a list of the Kaspersky-branded products found on agency information systems, or a statement that none were found;
- the number of endpoints affected by each product;
- the methods used to find the products.

A detailed plan of action is due within 60 days.
Sources: cisa/bod-17-01.pdf: page 1 (release date), page 2 (Required Actions 1–2), page 3 (Required Action 3)

## po-04
Answer: Under BOD 16-01, the agency must send DHS the name, email address(es) and phone number of its lead point of contact within seven days of the directive being issued. Sending a backup contact is encouraged. Agencies must fix the high-priority vulnerabilities in DHS's final high value asset assessment report within 30 days of receiving it, or decide that this is not feasible in that time. They must report the status of each one within 30 days and then every 30 days until all are addressed. The successor, BOD 18-02, keeps the 7-day deadline but asks for a lead and a backup contact. It requires major or critical weaknesses to be fixed within 30 days of receiving the assessment report. Otherwise a remediation plan signed by the SAORM is due, with a timeline of no more than one year.
Sources: cisa/bod-16-01.pdf: page 2 (Actions One and Two); cisa/bod-18-02.pdf: pages 2–3 (Actions One and Four, footnote 8)

## po-05
Answer: The policy must be published within 180 calendar days after BOD 20-01 is issued (the directive is dated September 2, 2020). It goes on a public web page in plain text or HTML at the "/vulnerability-disclosure-policy" path of the agency's primary .gov website, and at least one internet-accessible production system must be in scope when it is published. Starting 270 days after issuance, the scope must grow by at least one system every 90 days. All internet-accessible systems or services must be in scope 2 years after the directive is issued. Any newly launched system must be covered once the policy is published.
Sources: cisa/bod-20-01.pdf: page 1 (release date), page 4 (Required Action 3), pages 5–6 (Required Actions 4–6); office/cisa-bod-20-01-vdp-template.docx: Scope section, "Note"

## po-06
Answer: The template lists two kinds of testing as not authorized:
- network denial of service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data;
- physical testing (e.g. office access, open doors, tailgating), social engineering (e.g. phishing, vishing), or any other non-technical vulnerability testing.

Separately, its guidelines say to use exploits only to confirm a vulnerability. Researchers must not use them to compromise or exfiltrate data, establish persistent command-line access, or pivot to other systems.
Sources: office/cisa-bod-20-01-vdp-template.docx: Guidelines and "Test methods" sections

## po-07
Answer: No to both. The policy, and how it is carried out, must not require reporters to submit personally identifiable information, though an agency may ask them to give contact information voluntarily. It also must not limit testing to "vetted" registered parties or U.S. citizens: it must authorize the general public. Reporters must be allowed to report anonymously.
Sources: cisa/bod-20-01.pdf: page 4 (3.a.iii.3), page 5 (3.c.i–ii, footnote 13); office/cisa-bod-20-01-vdp-template.docx: "Reporting a vulnerability" section

## po-08
Answer: 2,236,457 NICS firearm background checks in November 2015. The table notes that these figures count background checks, not firearms sold.
Sources: federal/nics-background-checks-2015-11.pdf: page 1 (Totals row, Disclaimers)

## po-09
Answer: Texas had 146,982 checks in total, of which 21,550 were permit checks.
Sources: federal/nics-background-checks-2015-11.pdf: page 1 (Texas row)

## po-10
Answer: The FAA must receive comments by September 21, 2020 (Docket No. FAA‑2020‑0686, for the Boeing 737‑8 and 737‑9 / 737 MAX).
Sources: federal/federal-register-2020-17221.pdf: page 1 (DATES), page 6 ((a) Comments Due Date)

## po-11
Answer: 73 airplanes of U.S. registry.
Sources: federal/federal-register-2020-17221.pdf: page 5 (Costs of Compliance)

## po-12
Answer: Up to 79 work-hours × $85 per hour = up to $6,715 in labor. Parts cost up to $3,790, for up to $10,505 per airplane and up to $766,865 across U.S. operators.
Sources: federal/federal-register-2020-17221.pdf: page 6 (Estimated Costs, continued)

## po-13
Answer: XML (eXtensible Markup Language) and JSON (JavaScript Object Notation) schemas, both generated from the UML model. A second schema lets manufacturers document their own event codes.
Sources: nist/nist-1500-101-election-event-logging.pdf: page 6 (Executive Summary, p. 4)

## po-14
Answer: For each potential problem, the estimated likelihood is multiplied by the estimated impact; that product is the risk for that problem. Impact itself is the sum of the 1–10 scores across the organizational impact factors. The risk of the whole data action is the sum of the risks of all its potential problems.
Sources: office/worksheet-3-prioritizing-risk.xlsx: Tab 4 "Calculate Risk" guidance (Risk per Data Action); Tab 3 "Impact" Assessment guidance

## po-15
Answer: Score it 0. Likelihood is rated on a scale of 1–10, with 10 the most problematic. Organizations may use any scale they prefer, as long as they use the same one throughout.
Sources: office/worksheet-3-prioritizing-risk.xlsx: Tab 2 "Assess Likelihood" guidance (Assessment; Problematic Data Actions Catalog)

## po-16
Answer: The example proposes three requirements:
1. Configure the API to retrieve information more selectively: pull only full name and email, with the option to pull the profile photo if future needs require it.
2. Inform users of the collection.
3. Delete unneeded information after collection.
Sources: office/worksheet-4-selecting-controls.xlsx: Tab 2 "Define System Requirements" example (Potential System Requirements, cell C9)

## po-17
Answer: No. Standing trustees are encouraged to follow the handbook's Practice Tips, but they are not mandatory. The trustee must still meet all duties under the Bankruptcy Code, the Rules, local rules and court orders.
Sources: office/ust-handbook-chapter1.docx: Chapter 1, section A "Purpose"

## po-18
Answer: Tuesday, January 13, 2009, starting at 1:01 p.m. in Washington, D.C. (No. 07‑1315).
Sources: federal/scotus-transcript-p1.pdf: page 1, lines 6–14

## po-19
Answer: BOD 18-02, "Securing High Value Assets" (May 7, 2018), replaced and revoked BOD 16-01 (June 9, 2016). BOD 16-01's first action asked agencies to name a lead point of contact to coordinate high value asset assessments with DHS. They had to send that person's name, email and phone number to FNR.BOD@hq.dhs.gov within seven days, and naming a backup was encouraged.
Sources: cisa/bod-18-02.pdf: pages 1–2 (Revocation); cisa/bod-16-01.pdf: page 2 (Action One)

## po-20
Answer: NOT DOCUMENTED. None of the documents mention ransomware or a 72-hour incident reporting law. The closest is BOD 20-01, which says vulnerability handling procedures should treat any current or past impact as an incident or breach "as applicable."
Sources: cisa/bod-20-01.pdf: pages 1–8; cisa/bod-15-01.pdf, bod-16-01.pdf, bod-17-01.pdf, bod-18-01.pdf, bod-18-02.pdf, bod-19-02.pdf (all read)

## po-21
Answer: NOT DOCUMENTED. No document covers SolarWinds or Log4j. The directives provided only cover Kaspersky product removal, scanning-based remediation, high value assets, email/web security and vulnerability disclosure.
Sources: cisa/bod-15-01.pdf, bod-16-01.pdf, bod-17-01.pdf, bod-18-01.pdf, bod-18-02.pdf, bod-19-02.pdf, bod-20-01.pdf (all read)

## po-22
Answer: NOT DOCUMENTED. No document covers post-quantum cryptography. The only encryption requirement is in BOD 18-01: disable SSLv2/SSLv3 and the 3DES/RC4 ciphers, and use HTTPS with HSTS and STARTTLS.
Sources: cisa/bod-18-01.pdf: page 3; other cisa/*.pdf documents checked

## po-23
Answer: NOT DOCUMENTED. The proposed directive gives only a U.S. figure, 73 airplanes of U.S. registry, and no worldwide total.
Sources: federal/federal-register-2020-17221.pdf: pages 1–6 (Summary, Background, Costs of Compliance, Applicability)

## po-24
Answer: NOT DOCUMENTED. The template offers no payment. It suggests telling reporters that by submitting they have no expectation of payment and waive any future payment claims. BOD 20-01 says agencies should consider stating that no payment is made, may link to a separate bug bounty policy, and are not required to run bug bounties.
Sources: office/cisa-bod-20-01-vdp-template.docx: Scope (bug bounty note) and "Reporting a vulnerability" sections; cisa/bod-20-01.pdf: page 3 (bug bounty), page 5 (3.b)