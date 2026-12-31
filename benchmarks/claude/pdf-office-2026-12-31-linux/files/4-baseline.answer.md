## po-01
Answer: Agencies must set a DMARC policy of "reject" on all second-level domains and mail-sending hosts within one year after the directive was issued (issued October 16, 2017). By the earlier deadline, within 90 days of issuance, a minimum policy of "p=none" is enough. That applies to all second-level agency domains, which must also have valid SPF/DMARC records and at least one address defined to receive aggregate and/or failure reports. An agency that expects to miss a deadline should explain why, and how it will overcome the delay, in its 30-day Plan of Action.
Sources: cisa/bod-18-01.pdf: p. 1 (issue date), p. 2 ("reject" is the strongest protection), p. 3 (II.1.a.i, II.1.a.iv, II.2)

## po-02
Answer: The deadline for critical vulnerabilities was halved, from 30 days to 15 calendar days.
- **BOD 15-01 (2015):** critical vulnerabilities had to be mitigated within 30 days of the weekly Cyber Hygiene report that first reported them.
- **BOD 19-02 (2019), which supersedes and revokes it:** critical vulnerabilities must be remediated within 15 calendar days of initial detection.
- **High vulnerabilities (BOD 19-02):** within 30 calendar days of initial detection.
- **If a BOD 19-02 deadline is missed:** CISA sends a partially populated remediation plan, which the agency must complete and return within three working days.

Sources: cisa/bod-15-01.pdf: pp. 2-3; cisa/bod-19-02.pdf: p. 2 (Background, Revocation), p. 3 (action 2)

## po-03
Answer: Removal and discontinued use of Kaspersky-branded products begins 90 calendar days after the directive was issued (issued September 13, 2017), unless DHS directs otherwise based on new information. Status reports then follow every 30 calendar days until removal is complete.

Within the first 30 calendar days, agencies must identify any use or presence of the products on all federal information systems and report to DHS:
- a list of the products found, or a statement that none were found
- the number of endpoints impacted by each product
- the methodologies used to identify them

A detailed removal plan is due within 60 days. The directive does not cover National Security Systems, certain Defense Department and Intelligence Community systems, Kaspersky code embedded in other companies' products, or the Kaspersky Threat Intelligence and Security Training services.
Sources: cisa/bod-17-01.pdf: pp. 1-3 (Definitions; Required Actions 1-3)

## po-04
Answer: The contact must be submitted within 7 days of the directive's issuance, and the findings must be dealt with within 30 days of receiving the assessment report.
- **Current directive (BOD 18-02):**
  - The agency submits a lead contact and at least one backup, both federal employees.
  - It must remediate all "major or critical weaknesses" within 30 days of receiving the RVA and/or SAR report.
  - If the Senior Accountable Official for Risk Management determines that is not possible, a signed remediation plan is due within the same 30 days. Its timeline may not exceed one year, and status reports are due every 30 days.
- **Earlier directive (BOD 16-01, now revoked):**
  - It set the same 7 days for a lead contact, with a backup only encouraged.
  - It gave 30 days from receipt of the final report to mitigate "high-priority vulnerabilities", or to determine that this was not feasible. Status updates were due every 30 days.
  - Findings still open under it are treated as major or critical weaknesses under BOD 18-02.

Sources: cisa/bod-18-02.pdf: p. 2 (Revocation, Action One), pp. 3-4 (Action Four, footnote 8); cisa/bod-16-01.pdf: p. 2 (Actions One and Two)

## po-05
Answer: The policy must be published within 180 calendar days after the directive was issued (issued September 2, 2020), with at least one internet-accessible production system or service in scope. All internet-accessible systems or services must be in scope at 2 years after issuance. In between:
- newly launched systems must be included in scope once the policy is published
- by 270 calendar days, and within every 90 days after that, the scope must grow by at least one system or service

Sources: cisa/bod-20-01.pdf: p. 1 (issue date), p. 4 (action 3), p. 5 (actions 4-5), p. 6 (action 6)

## po-06
Answer: The template lists these test methods as not authorized:
- network denial of service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data
- physical testing (e.g. office access, open doors, tailgating), social engineering (e.g. phishing, vishing), or any other non-technical vulnerability testing

Services not expressly listed in the policy's scope are also not authorized for testing.
Sources: office/cisa-bod-20-01-vdp-template.docx: sections "Test methods" and "Scope"

## po-07
Answer: No to both.
- **Personal details:** the policy must not require personally identifiable information, and it must state that reports may be submitted anonymously. The agency may ask reporters to provide contact information voluntarily.
- **Who may test:** the policy must not limit testing solely to "vetted" registered parties or U.S. citizens. It must authorize the general public, and all individuals must be treated the same regardless of citizenship, geography or occupation.

Sources: cisa/bod-20-01.pdf: p. 4 (3.a.iii.3), p. 5 (3.c.i-ii, footnote 13); office/cisa-bod-20-01-vdp-template.docx: section "Reporting a vulnerability"

## po-08
Answer: 2,236,457. This is the number of checks initiated through NICS (states and territories combined), not the number of firearms sold.
Sources: federal/nics-background-checks-2015-11.pdf: p. 1 ("Totals" row, "Totals" column; Disclaimers)

## po-09
Answer: Texas had 146,982 background checks in total in November 2015, of which 21,550 were permit checks.
Sources: federal/nics-background-checks-2015-11.pdf: p. 1 (Texas row, "Totals" and "Permit" columns)

## po-10
Answer: September 21, 2020. The FAA must receive comments by that date. It will consider later comments only if it can do so without incurring expense or delay.
Sources: federal/federal-register-2020-17221.pdf: p. 1 (47698, "Dates" and "Comments Invited"), p. 6 (47703, paragraph (a))

## po-11
Answer: 73 airplanes of U.S. registry (FAA estimate).
Sources: federal/federal-register-2020-17221.pdf: p. 5 (47702, "Costs of Compliance")

## po-12
Answer: Up to 79 work-hours per airplane at $85 per hour, i.e. up to $6,715 in labor. With parts of up to $3,790, the total is up to $10,505 per airplane. Some or all of the costs may be covered under warranty, according to the manufacturer.
Sources: federal/federal-register-2020-17221.pdf: p. 6 (47703, "Estimated Costs—Continued", "Stabilizer wiring change")

## po-13
Answer: XML and JSON schemas, both generated from the UML model.
Sources: nist/nist-1500-101-election-event-logging.pdf: printed p. 4 (Executive Summary), p. 7 (section 1), p. 15 (section 3), p. 30 (Appendix D)

## po-14
Answer: Risk per potential problem = estimated likelihood × estimated impact. The impact figure is the sum of the values assigned to the organizational impact factors (noncompliance, direct business, reputational, internal culture and other costs). Risk per data action = the sum of the risks of all its potential problems.
Sources: office/worksheet-3-prioritizing-risk.xlsx: sheet "Risk" A4, E10:F12; sheet "Impact" A5, A9:A13, J19:J21

## po-15
Answer: Score it 0. Likelihood is rated on a scale from 1 to 10, with 10 being most problematic. Organizations can use any scale they prefer, as long as they use the same one throughout the process.
Sources: office/worksheet-3-prioritizing-risk.xlsx: sheet "Likelihood" A5, A7

## po-16
Answer: The example lists three potential system requirements:
1. Configure the API for more granular retrieval so that it pulls full name and email only, and enable the capability to pull the profile photograph if future proofing requires it.
2. Inform users of the collection.
3. Delete unneeded information after collection.

The worksheet notes that the social media site may refuse to reconfigure the API.
Sources: office/worksheet-4-selecting-controls.xlsx: sheet "Define System Requirements" A9:D9

## po-17
Answer: No. Standing trustees are encouraged to follow the Practice Tips, but the tips are not considered mandatory. The trustee remains accountable for all duties set forth in the Handbook and must comply with the Bankruptcy Code and Rules, local rules and court orders.
Sources: office/ust-handbook-chapter1.docx: Chapter 1, section A "Purpose", first and second paragraphs

## po-18
Answer: Tuesday, January 13, 2009 (at 1:01 p.m., No. 07-1315).
Sources: federal/scotus-transcript-p1.pdf: p. 1, lines 3-14

## po-19
Answer: BOD 18-02, "Securing High Value Assets" (May 7, 2018), superseded and revoked BOD 16-01 (June 9, 2016). The first action in BOD 16-01 was to identify a lead point of contact to coordinate the agency's high value asset assessments with DHS. The agency had to submit that person's name, email address(es) and phone number within seven days of issuance. Submitting a backup contact was encouraged.
Sources: cisa/bod-18-02.pdf: pp. 1-2 (Revocation); cisa/bod-16-01.pdf: p. 2 (Action One)

## po-20
Answer: NOT DOCUMENTED
The documents do not mention ransomware or a 72-hour incident reporting law; the closest content is BOD 20-01's requirement to report certain vulnerability information to CISA immediately after the disclosure policy is published.
Sources: cisa/bod-15-01.pdf, cisa/bod-16-01.pdf, cisa/bod-17-01.pdf, cisa/bod-18-01.pdf, cisa/bod-18-02.pdf, cisa/bod-19-02.pdf, cisa/bod-20-01.pdf (p. 7, action 8), office/cisa-bod-20-01-vdp-template.docx

## po-21
Answer: NOT DOCUMENTED
The documents do not mention SolarWinds or Log4j; they give only general rules, such as remediating critical vulnerabilities found by Cyber Hygiene scanning on internet-accessible systems within 15 calendar days and high ones within 30.
Sources: cisa/bod-15-01.pdf, cisa/bod-16-01.pdf, cisa/bod-17-01.pdf, cisa/bod-18-01.pdf, cisa/bod-18-02.pdf, cisa/bod-19-02.pdf (p. 3), cisa/bod-20-01.pdf, office/cisa-bod-20-01-vdp-template.docx

## po-22
Answer: NOT DOCUMENTED
The documents do not mention post-quantum cryptography; on encryption, BOD 18-01 only requires STARTTLS on mail servers, HTTPS with HSTS on websites, and disabling SSLv2, SSLv3, 3DES and RC4.
Sources: cisa/bod-18-01.pdf (p. 3), cisa/bod-15-01.pdf, cisa/bod-16-01.pdf, cisa/bod-17-01.pdf, cisa/bod-18-02.pdf, cisa/bod-19-02.pdf, cisa/bod-20-01.pdf, nist/nist-1500-101-election-event-logging.pdf (printed p. 26)

## po-23
Answer: NOT DOCUMENTED
The proposed rule gives only the U.S. figure (73 airplanes of U.S. registry) and says it applies to the 737-8 and 737-9 airplanes identified in Boeing Special Attention Service Bulletin 737-31-1860, without a worldwide count.
Sources: federal/federal-register-2020-17221.pdf: p. 5 (47702, "Explanation of Change to the Applicability", "Costs of Compliance"), p. 6 (47703, paragraph (c))

## po-24
Answer: None; the template offers no reward amount. It suggests an optional statement that, by submitting, reporters acknowledge they have "no expectation of payment" and waive any future pay claims against the U.S. Government. An agency that runs a separate bug bounty program may reference it in the policy, but the directive does not require one.
Sources: office/cisa-bod-20-01-vdp-template.docx: sections "Reporting a vulnerability" and "Scope" (bug bounty note); cisa/bod-20-01.pdf: p. 3 (bug bounty paragraph), p. 5 (3.b)