I read the PDFs page by page, so their locations are PDF page numbers. Word sources use paragraph numbers and spreadsheets use tab and cell. Calendar dates marked "calculated" are my own arithmetic from the issue dates.

## po-01
Answer: Agencies must set a DMARC policy of "reject" within one year after the directive was issued (issued October 16, 2017, so by about October 16, 2018, calculated). This covers all second-level domains and mail-sending hosts. By the earlier deadline, within 90 days of issuance, a minimum policy of "p=none" is enough. All second-level agency domains must then have valid SPF/DMARC records, with at least one address defined to receive aggregate and/or failure reports. An agency that expects to miss a deadline should explain the challenges, and how it will overcome them, in its 30-day plan of action.
Sources: cisa/bod-18-01.pdf: pp. 1-3 (Required Actions 1(a)(i), 1(a)(iv), 2)

## po-02
Answer: The deadline for critical vulnerabilities was halved.
- **BOD 15-01 (2015):** critical vulnerabilities had to be mitigated within 30 days of issuance of the weekly Cyber Hygiene report (also worded as 30 days of initial reporting). Otherwise the agency had to give DHS a detailed justification.
- **BOD 19-02 (2019, supersedes and revokes 15-01):** critical vulnerabilities must be remediated within 15 calendar days of initial detection, and high ones within 30 calendar days of initial detection.

If a BOD 19-02 deadline is missed, CISA sends a partially populated remediation plan, which the agency must complete and return within three working days.
Sources: cisa/bod-15-01.pdf: pp. 2-3; cisa/bod-19-02.pdf: pp. 2-3 (Revocation; Required Action 2)

## po-03
Answer: Removal and discontinuation of Kaspersky-branded products begins 90 calendar days after the directive was issued (issued September 13, 2017, so about December 12, 2017, calculated), unless DHS directs otherwise based on new information. Status reports then follow every 30 days until removal is complete.

Within the first 30 calendar days, agencies must identify the products on all federal information systems and report to DHS:
- a list of the Kaspersky-branded products found, or a statement that none were found
- the number of endpoints impacted by each product
- the methodologies used to identify them

A detailed removal plan is due within 60 days. The directive does not cover National Security Systems, certain Defense Department and Intelligence Community systems, Kaspersky code embedded in other companies' products, Kaspersky Threat Intelligence or Kaspersky Security Training.
Sources: cisa/bod-17-01.pdf: pp. 1-3 (Definitions; Required Actions 1-3)

## po-04
Answer: The contact must be submitted within 7 days of the directive's issuance, and the findings must be fixed within 30 days of receiving the assessment report. Both the original BOD 16-01 and its replacement, BOD 18-02, set these periods.
- **BOD 18-02 (current of the two):** requires a lead and at least one backup contact, both federal employees. "Major or critical weaknesses" must be remediated within 30 days of receiving the RVA and/or SAR report. If the Senior Accountable Official for Risk Management determines that is not possible, a signed remediation plan is due within the same 30 days, with a timeline of no more than one year and status reports every 30 days.
- **BOD 16-01 (revoked):** used the term "high-priority vulnerabilities". It allowed the agency to determine that 30-day mitigation was not feasible, with status updates every 30 days. A backup contact was only encouraged.

Sources: cisa/bod-16-01.pdf: p. 2 (Actions One and Two); cisa/bod-18-02.pdf: pp. 2-4 (Revocation; Actions One and Four; footnote 8)

## po-05
Answer: The policy must be published within 180 calendar days after the directive was issued (issued September 2, 2020, so about March 1, 2021, calculated). It must be a public web page at the "/vulnerability-disclosure-policy" path of the agency's primary .gov website, with at least one internet-accessible production system or service in scope. All internet-accessible systems or services must be in scope at 2 years after issuance (September 2, 2022, calculated). In between, the scope must grow by at least one system or service by day 270 and within every 90 days after that. Newly launched systems must be included once the policy is published.
Sources: cisa/bod-20-01.pdf: pp. 1, 4-6 (Required Actions 3-6)

## po-06
Answer: The template lists these test methods as not authorized:
- Network denial of service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data.
- Physical testing (e.g. office access, open doors, tailgating), social engineering (e.g. phishing, vishing), or any other non-technical vulnerability testing.

Services not expressly listed in the policy's scope are also not authorized for testing.
Sources: office/cisa-bod-20-01-vdp-template.docx: paragraphs 36-39 ("Test methods") and 62 ("Scope")

## po-07
Answer: No to both. The policy, or its implementation, must not require the submission of personally identifiable information, although the agency may ask reporters to provide contact information voluntarily. It must also state that reports may be submitted anonymously. It must not limit testing solely to "vetted" registered parties or U.S. citizens, and must authorize the general public. Everyone must be treated the same regardless of citizenship, geography, occupation or other discriminating factor.
Sources: cisa/bod-20-01.pdf: pp. 4-5 (Required Action 3(a)(iii), 3(c)(i)-(ii), footnote 13); office/cisa-bod-20-01-vdp-template.docx: paragraph 71

## po-08
Answer: 2,236,457 (all states and territories listed). This counts background checks initiated through NICS, not firearms sold.
Sources: federal/nics-background-checks-2015-11.pdf: p. 1 ("Totals" row, "Totals" column; Disclaimers)

## po-09
Answer: Texas had 146,982 background checks in total in November 2015, of which 21,550 were permit checks.
Sources: federal/nics-background-checks-2015-11.pdf: p. 1 (Texas row, "Totals" and "Permit" columns)

## po-10
Answer: September 21, 2020. The FAA must receive comments by that date. It will consider later comments only if it can do so without incurring expense or delay.
Sources: federal/federal-register-2020-17221.pdf: p. 1 (DATES; Comments Invited) and p. 6 (paragraph (a))

## po-11
Answer: An estimated 73 airplanes of U.S. registry.
Sources: federal/federal-register-2020-17221.pdf: p. 5 (Costs of Compliance)

## po-12
Answer: Up to 79 work-hours at $85 per hour, i.e. up to $6,715 in labor per airplane. With parts of up to $3,790, the cost is up to $10,505 per airplane and up to $766,865 for U.S. operators. The manufacturer says some or all costs may be covered under warranty.
Sources: federal/federal-register-2020-17221.pdf: p. 6 (Estimated Costs—Continued, "Stabilizer wiring change")

## po-13
Answer: XML and JSON schemas, both generated from the specification's UML model. They can be downloaded from the NIST GitHub repository or NIST's voting program site.
Sources: nist/nist-1500-101-election-event-logging.pdf: PDF p. 6 (Executive Summary), PDF p. 9 (section 1) and PDF p. 32 (Appendix D)

## po-14
Answer: The risk of one potential problem is its estimated likelihood multiplied by its estimated impact. Impact is itself the sum of the scores given to the organizational impact factors (noncompliance, direct business, reputational, internal culture and other costs). The risk of the whole data action is the sum of the risks of all its potential problems.
Sources: office/worksheet-3-prioritizing-risk.xlsx: tab "Risk" A4, E10:F12; tab "Impact" A5, J19:J21

## po-15
Answer: Score it 0. Likelihood is rated from 1 to 10, with 10 being most problematic. Organizations can use any scale they prefer, as long as they use the same one throughout the process.
Sources: office/worksheet-3-prioritizing-risk.xlsx: tab "Likelihood" A5-A6

## po-16
Answer: The example lists three potential system requirements:
1. Configure the API for more granular retrieval, pulling full name and email only, and enable the capability to pull the profile photograph if future proofing requires it.
2. Inform users of the collection.
3. Delete unneeded information after collection.

The considerations column says the first significantly reduces collection. It says informing users may not improve risk across the system. Deletion decreases the risk of dignity loss, but not necessarily loss of autonomy or trust.
Sources: office/worksheet-4-selecting-controls.xlsx: tab "Define System Requirements" A9:D9

## po-17
Answer: No. Standing trustees are encouraged to follow the Practice Tips, but these are not considered mandatory. The trustee remains accountable for all duties set forth in the Handbook, and must still comply with the Bankruptcy Code and Rules, local rules and court orders.
Sources: office/ust-handbook-chapter1.docx: paragraphs 15 and 17 (section A, Purpose)

## po-18
Answer: Tuesday, January 13, 2009 (at 1:01 p.m., No. 07-1315).
Sources: federal/scotus-transcript-p1.pdf: p. 1, lines 3-14

## po-19
Answer: BOD 18-02, "Securing High Value Assets" (May 7, 2018), superseded and revoked BOD 16-01 (June 9, 2016). BOD 16-01's Action One was to identify a lead point of contact to coordinate the agency's high value asset assessments with DHS. The agency had to submit that person's name, email address(es) and phone number within seven days of issuance. Submitting at least one backup contact was encouraged.
Sources: cisa/bod-18-02.pdf: pp. 1-2 (Revocation); cisa/bod-16-01.pdf: p. 2 (Action One)

## po-20
Answer: NOT DOCUMENTED. The documents do not mention ransomware or a 72-hour incident reporting law; the closest material is BOD 20-01, which only requires agencies to immediately report certain vulnerabilities to CISA and to treat any impact from reported vulnerabilities as an incident or breach, as applicable.
Sources: cisa/bod-15-01.pdf: pp. 1-3; cisa/bod-16-01.pdf: pp. 1-4; cisa/bod-17-01.pdf: pp. 1-3; cisa/bod-18-01.pdf: pp. 1-4; cisa/bod-18-02.pdf: pp. 1-4; cisa/bod-19-02.pdf: pp. 1-3; cisa/bod-20-01.pdf: pp. 6-7

## po-21
Answer: NOT DOCUMENTED. The documents never mention SolarWinds or Log4j and give no response procedure for such a compromise; they only set general rules, such as BOD 19-02's 15-day (critical) and 30-day (high) deadlines for vulnerabilities that Cyber Hygiene scanning detects on internet-accessible systems.
Sources: cisa/bod-15-01.pdf: pp. 1-3; cisa/bod-16-01.pdf: pp. 1-4; cisa/bod-17-01.pdf: pp. 1-3; cisa/bod-18-01.pdf: pp. 1-4; cisa/bod-18-02.pdf: pp. 1-4; cisa/bod-19-02.pdf: pp. 2-3; cisa/bod-20-01.pdf: pp. 1-8

## po-22
Answer: NOT DOCUMENTED. The documents do not mention post-quantum algorithms; on encryption, BOD 18-01 only requires STARTTLS on mail servers, HTTPS with HSTS on websites, and disabling SSLv2, SSLv3, 3DES and RC4.
Sources: cisa/bod-18-01.pdf: pp. 1-4; cisa/bod-15-01.pdf: pp. 1-3; cisa/bod-16-01.pdf: pp. 1-4; cisa/bod-17-01.pdf: pp. 1-3; cisa/bod-18-02.pdf: pp. 1-4; cisa/bod-19-02.pdf: pp. 1-3; cisa/bod-20-01.pdf: pp. 1-8

## po-23
Answer: NOT DOCUMENTED. The proposed rule gives no worldwide figure; it only estimates 73 affected airplanes of U.S. registry and says it applies to the Model 737-8 and 737-9 airplanes identified in Boeing Special Attention Service Bulletin 737-31-1860.
Sources: federal/federal-register-2020-17221.pdf: pp. 1-15 (especially p. 5, Costs of Compliance and Explanation of Change to the Applicability, and p. 6, paragraph (c))

## po-24
Answer: None; the sample policy offers no payment and states no amount. It suggests an optional statement that, by submitting, reporters acknowledge they have "no expectation of payment" and waive any future pay claims against the U.S. Government related to the submission. An agency that runs a separate bug bounty program may reference it in the policy, but BOD 20-01 does not require one.
Sources: office/cisa-bod-20-01-vdp-template.docx: paragraphs 66 and 83; cisa/bod-20-01.pdf: p. 3 (Background) and p. 5 (Required Action 3(b))