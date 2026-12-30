## po-01
Answer: Agencies must set a DMARC policy of "reject" for all second-level domains and mail-sending hosts within one year after the directive was issued (issued October 16, 2017, so by about October 16, 2018). By the earlier deadline, within 90 days of issuance, a minimum policy of "p=none" is enough. All second-level domains must then also have valid SPF/DMARC records and at least one address defined to receive aggregate and/or failure reports.
Sources: cisa/bod-18-01.pdf: pages 1-3 (Required Actions 1(a)(i) and 1(a)(iv))

## po-02
Answer: The deadline for critical vulnerabilities was cut from 30 days to 15 calendar days, and the starting point changed.
- BOD 15-01: mitigate within 30 days of issuance of the weekly Cyber Hygiene report.
- BOD 19-02, which supersedes and revokes BOD 15-01: remediate within 15 calendar days of initial detection.
- High vulnerabilities under BOD 19-02: remediate within 30 calendar days of initial detection.
- If the deadlines are missed, CISA sends a partially populated remediation plan, which the agency must complete and return within three working days of receipt.

Sources: cisa/bod-15-01.pdf: pages 2-3 (Required Actions, Progress Tracking); cisa/bod-19-02.pdf: pages 2-3 (Revocation, Required Action 2)

## po-03
Answer: Removal and discontinuation of present and future use of Kaspersky-branded products begins 90 calendar days after issuance of the directive (issued September 13, 2017, so about December 12, 2017), unless DHS directs otherwise based on new information.

Within the first 30 calendar days, agencies must identify the use or presence of these products on all federal information systems and report to DHS:
- a list of the products found, or a statement that none were found
- the number of endpoints impacted by each product
- the methodologies used to identify them

Exceptions: the directive does not address Kaspersky code embedded in other companies' products, Kaspersky Threat Intelligence or Kaspersky Security Training. It also does not apply to National Security Systems or certain Defense and Intelligence Community systems.
Sources: cisa/bod-17-01.pdf: pages 1-3 (Definitions, Required Actions 1-3)

## po-04
Answer: The contact must be submitted within 7 days of the directive's issuance, and the findings must be mitigated within 30 days of receiving the assessment report. Both the original and the current directive use these periods.
- BOD 16-01 (original, now revoked): submit the lead contact within seven days. Mitigate high-priority vulnerabilities within 30 days of receiving the final assessment report, or determine that this is not feasible. Report status within 30 days, then every 30 days until all are addressed.
- BOD 18-02 (current): submit a lead and at least one backup contact, both federal employees, within 7 days. Remediate all major or critical weaknesses within 30 days of receiving the RVA and/or SAR reports. If the Senior Accountable Official for Risk Management determines that is not possible, submit a signed remediation plan within the same 30 days, with a timeline of no more than one year, and report status every 30 days.

Unremediated high-priority findings from BOD 16-01 count as "major or critical weaknesses" under BOD 18-02.
Sources: cisa/bod-16-01.pdf: page 2 (Actions One and Two); cisa/bod-18-02.pdf: pages 2-4 (Revocation, Actions One and Four, footnote 8)

## po-05
Answer: The policy must be published within 180 calendar days after the directive's issuance (issued September 2, 2020, so about March 1, 2021), with at least one internet-accessible production system or service in scope. All internet-accessible systems or services must be in scope at 2 years after issuance (September 2, 2022). In between, scope must grow by at least one system or service by 270 calendar days after issuance and within every 90 calendar days thereafter. Systems newly launched after publication must be included in scope.
Sources: cisa/bod-20-01.pdf: pages 1, 4-6 (Required Actions 3-6); office/cisa-bod-20-01-vdp-template.docx: Scope section (paragraphs 41-49)

## po-06
Answer: The following test methods are not authorized:
- Network denial of service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data.
- Physical testing (e.g. office access, open doors, tailgating), social engineering (e.g. phishing, vishing), or any other non-technical vulnerability testing.

Services not expressly listed in the policy's scope are also not authorized for testing.
Sources: office/cisa-bod-20-01-vdp-template.docx: Test methods section (paragraphs 36-39) and Scope section (paragraph 62)

## po-07
Answer: No to both.
- The policy must not require submission of personally identifiable information, and it must clearly state that reports may be submitted anonymously. The agency may ask reporters to provide contact information voluntarily.
- The policy must not limit testing solely to "vetted" registered parties or U.S. citizens. It must authorize the general public, and everyone must be treated the same regardless of citizenship, geography or occupation.

Sources: cisa/bod-20-01.pdf: pages 4-5 (Required Action 3(a)(iii)(3), 3(c)(i)-(ii), footnote 13); office/cisa-bod-20-01-vdp-template.docx: Reporting a vulnerability section (paragraph 71)

## po-08
Answer: 2,236,457. This is the number of background checks initiated through NICS, not the number of firearms sold.
Sources: federal/nics-background-checks-2015-11.pdf: page 1 (Totals row and Disclaimers)

## po-09
Answer: Texas had 146,982 background checks in total in November 2015, of which 21,550 were permit checks.
Sources: federal/nics-background-checks-2015-11.pdf: page 1 (Texas row, Permit and Totals columns)

## po-10
Answer: September 21, 2020, the date by which the FAA must receive comments. The FAA will consider later comments only if it can do so without incurring expense or delay.
Sources: federal/federal-register-2020-17221.pdf: page 1 (FR 47698, DATES and Comments Invited) and page 6 (FR 47703, paragraph (a))

## po-11
Answer: 73 airplanes of U.S. registry (FAA estimate).
Sources: federal/federal-register-2020-17221.pdf: page 5 (FR 47702, Costs of Compliance)

## po-12
Answer: Up to 79 work-hours per airplane at $85 per hour, which is up to $6,715 in labor. Parts cost up to $3,790 more, for a total of up to $10,505 per airplane.
Sources: federal/federal-register-2020-17221.pdf: page 6 (FR 47703, Estimated Costs—Continued, "Stabilizer wiring change")

## po-13
Answer: XML and JSON schemas, both generated from the UML model.
Sources: nist/nist-1500-101-election-event-logging.pdf: PDF page 6 (printed p. 4, Executive Summary) and PDF page 9 (printed p. 7, sections 1 and 1.1)

## po-14
Answer: The risk of one potential problem is its estimated likelihood multiplied by its estimated impact. The impact is itself the sum of the scores for the organizational impact factors. The risk of the data action is the sum of the risks of all its potential problems. In the worksheet's example, 7×23=161, 2×25=50 and 6×28=168, giving 379 for the data action.
Sources: office/worksheet-3-prioritizing-risk.xlsx: "Risk" sheet, A4 and A8:F12; "Impact" sheet, A5 and J19:J21

## po-15
Answer: Score it 0. Likelihood is rated on a scale from 1 to 10, with 10 being most problematic. Organizations may use any scale they prefer, as long as they use the same one throughout the process.
Sources: office/worksheet-3-prioritizing-risk.xlsx: "Likelihood" sheet, A5 and A7

## po-16
Answer: The example lists three potential system requirements:
1. Configure the API for more granular retrieval of information, pulling full name and email only, and enable the capability to pull the profile photograph if future proofing requires it.
2. Inform users of the collection.
3. Delete unneeded information after collection.

Sources: office/worksheet-4-selecting-controls.xlsx: "Define System Requirements" sheet, A9:D9 (requirements in C9)

## po-17
Answer: No. Standing trustees are encouraged to follow the Practice Tips, but they are not considered mandatory. The trustee remains accountable for all duties set forth in the Handbook and must comply with the Bankruptcy Code and Rules, local rules and court orders.
Sources: office/ust-handbook-chapter1.docx: section A, Purpose (paragraphs 15 and 17)

## po-18
Answer: Tuesday, January 13, 2009 (at 1:01 p.m., No. 07-1315).
Sources: federal/scotus-transcript-p1.pdf: page 1, lines 1-14

## po-19
Answer: BOD 18-02, "Securing High Value Assets" (May 7, 2018), superseded and revoked BOD 16-01 (June 9, 2016). The first action in BOD 16-01 was to identify a lead point of contact to coordinate the agency's high value asset assessments with DHS. Agencies had to submit that person's name, email address(es) and phone number within seven days of issuance, and a backup contact was encouraged.
Sources: cisa/bod-18-02.pdf: pages 1-2 (Revocation); cisa/bod-16-01.pdf: page 2 (Action One)

## po-20
Answer: NOT DOCUMENTED
The documents do not mention ransomware or a 72-hour incident reporting law; the closest material is BOD 20-01, which covers vulnerability disclosure and says only that the impact of reported vulnerabilities must be assessed and treated as an incident/breach, as applicable.
Sources: cisa/bod-20-01.pdf: pages 6-7; cisa/bod-15-01.pdf: pages 1-3; cisa/bod-16-01.pdf: pages 1-4; cisa/bod-17-01.pdf: pages 1-3; cisa/bod-18-01.pdf: pages 1-4; cisa/bod-18-02.pdf: pages 1-4; cisa/bod-19-02.pdf: pages 1-3

## po-21
Answer: NOT DOCUMENTED
The documents do not mention SolarWinds or Log4j; they give only general rules, such as BOD 19-02's requirement to remediate critical vulnerabilities on internet-accessible systems within 15 calendar days and high ones within 30 calendar days of initial detection.
Sources: cisa/bod-19-02.pdf: pages 2-3; cisa/bod-20-01.pdf: pages 6-7; cisa/bod-15-01.pdf: pages 1-3; cisa/bod-16-01.pdf: pages 1-4; cisa/bod-17-01.pdf: pages 1-3; cisa/bod-18-01.pdf: pages 1-4; cisa/bod-18-02.pdf: pages 1-4

## po-22
Answer: NOT DOCUMENTED
The documents do not mention post-quantum encryption; on cryptography, BOD 18-01 only requires disabling SSLv2, SSLv3, 3DES and RC4 on mail and web servers, offering STARTTLS, and using HTTPS with HSTS.
Sources: cisa/bod-18-01.pdf: pages 2-3

## po-23
Answer: NOT DOCUMENTED
The proposed directive gives only the U.S. figure, an estimated 73 airplanes of U.S. registry, and defines the affected 737-8 and 737-9 airplanes by reference to a Boeing service bulletin without stating a worldwide number.
Sources: federal/federal-register-2020-17221.pdf: page 5 (FR 47702, Explanation of Change to the Applicability, Costs of Compliance) and page 6 (FR 47703, paragraph (c))

## po-24
Answer: None; the sample policy offers no payment. It suggests an optional statement that, by submitting, reporters acknowledge they have no expectation of payment and expressly waive any future pay claims against the U.S. Government related to the submission. An agency that runs a separate bug bounty program may refer to it in the policy, but no amounts are given, and the directive does not require bug bounties.
Sources: office/cisa-bod-20-01-vdp-template.docx: paragraphs 66 and 83; cisa/bod-20-01.pdf: page 3 (bug bounty paragraph) and page 5 (Required Action 3(b))