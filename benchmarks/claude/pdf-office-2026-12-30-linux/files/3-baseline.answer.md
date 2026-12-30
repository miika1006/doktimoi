## po-01
Answer: Agencies must set a DMARC policy of "reject" on all second-level domains and mail-sending hosts within one year after the directive was issued (dated October 16, 2017, so by about October 16, 2018). By the earlier deadline, 90 days after issuance, a minimum policy of "p=none" is enough. That applies to all second-level agency domains, which must also have valid SPF/DMARC records and at least one address defined to receive aggregate and/or failure reports. An agency that expects to miss a deadline should explain the delay, and how it will overcome it, in its 30-day Plan of Action.
Sources: cisa/bod-18-01.pdf: pp. 1-3 (II.1.a.i, II.1.a.iv, II.2)

## po-02
Answer: The deadline for critical vulnerabilities was halved, from 30 days to 15 calendar days.
- **BOD 15-01 (2015):** critical vulnerabilities had to be mitigated within 30 days of issuance of the weekly Cyber Hygiene report. If that was not possible, the agency had to send DHS a detailed justification.
- **BOD 19-02 (2019, supersedes and revokes 15-01):** critical vulnerabilities must be remediated within 15 calendar days of initial detection.
- **High vulnerabilities (BOD 19-02):** within 30 calendar days of initial detection.

If a BOD 19-02 deadline is missed, CISA sends a partially populated remediation plan, which the agency must complete and return within three working days of receipt.
Sources: cisa/bod-15-01.pdf: pp. 2-3 (Required Actions, Progress Tracking); cisa/bod-19-02.pdf: pp. 2-3 (Revocation, Required Action 2)

## po-03
Answer: Removal and discontinuation of Kaspersky-branded products begins 90 calendar days after issuance of the directive (September 13, 2017, so about December 12, 2017), unless DHS directs otherwise based on new information. Status reports then follow every 30 calendar days until removal is complete.

Within the first 30 calendar days, agencies must identify any use or presence of the products on all federal information systems and report to DHS:
- a list of the Kaspersky-branded products found, or a statement that none were found
- the number of endpoints impacted by each product
- the methodologies used to identify them

A detailed removal plan is due within 60 days. The directive does not cover Kaspersky code embedded in other companies' products, Kaspersky Threat Intelligence, Kaspersky Security Training, or National Security Systems and certain Defense and Intelligence Community systems.
Sources: cisa/bod-17-01.pdf: pp. 1-3 (Definitions, Required Actions 1-3)

## po-04
Answer: The contact is due within 7 days of the directive's issuance, and mitigation within 30 days of receiving the assessment report.
- **BOD 18-02 (current):** agencies submit a lead and at least one backup federal-employee contact within 7 days. They remediate all major or critical weaknesses within 30 days of receiving the RVA and/or SAR report and notify DHS. If the Senior Accountable Official for Risk Management determines that this cannot be done, a signed remediation plan is due within the same 30 days. Its timeline may not exceed one year, and status reports are due every 30 days.
- **BOD 16-01 (revoked; the one using the term "high-priority vulnerabilities"):** the periods were the same, 7 days and 30 days, unless the agency determined that mitigation was not feasible in that time. A backup contact was only encouraged. Status was due within 30 days and then every 30 days.

Unremediated high-priority findings from BOD 16-01 are treated as major or critical weaknesses under BOD 18-02.
Sources: cisa/bod-18-02.pdf: pp. 2-4 (Revocation, Actions One and Four, footnote 8); cisa/bod-16-01.pdf: p. 2 (Actions One and Two)

## po-05
Answer: The policy must be published within 180 calendar days after issuance of BOD 20-01 (September 2, 2020, so by about March 1, 2021). At least one internet-accessible production system or service must be in scope at that point. All internet-accessible systems or services must be in scope at 2 years after issuance (September 2, 2022). In between, scope must grow by at least one system or service by day 270 and within every 90 days thereafter. Systems launched after publication must be included in scope.
Sources: cisa/bod-20-01.pdf: p. 1 (release date), pp. 4-6 (Required Actions 3-6)

## po-06
Answer: The sample policy does not authorize:
- network denial of service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data
- physical testing (e.g. office access, open doors, tailgating), social engineering (e.g. phishing, vishing), or any other non-technical vulnerability testing

Testing any service not expressly listed in the policy's scope is also not authorized.
Sources: office/cisa-bod-20-01-vdp-template.docx: "Test methods" and "Scope" sections

## po-07
Answer: No to both. The policy, or its implementation, must not require submission of personally identifiable information, and it must clearly state that reports may be submitted anonymously. The agency may ask reporters to provide contact information voluntarily. It must also not limit testing solely to "vetted" registered parties or U.S. citizens. It must authorize the general public, and everyone must be treated the same regardless of citizenship, geography or occupation.
Sources: cisa/bod-20-01.pdf: pp. 4-5 (3.a.iii.3, 3.c.i-ii, footnote 13); office/cisa-bod-20-01-vdp-template.docx: "Reporting a vulnerability" section

## po-08
Answer: 2,236,457 (all states and territories listed). This counts background checks initiated through NICS, not firearms sold.
Sources: federal/nics-background-checks-2015-11.pdf: p. 1 (Totals row, Disclaimers)

## po-09
Answer: Texas had 146,982 checks in total in November 2015, of which 21,550 were permit checks.
Sources: federal/nics-background-checks-2015-11.pdf: p. 1 (Texas row, Permit and Totals columns)

## po-10
Answer: September 21, 2020. The FAA must receive comments by that date. It will consider later comments only if it can do so without incurring expense or delay.
Sources: federal/federal-register-2020-17221.pdf: PDF p. 1 (FR 47698, "Dates" and "Comments Invited"), PDF p. 6 (FR 47703, para. (a))

## po-11
Answer: 73 airplanes of U.S. registry (an FAA estimate).
Sources: federal/federal-register-2020-17221.pdf: PDF p. 5 (FR 47702, "Costs of Compliance")

## po-12
Answer: Up to 79 work-hours at $85 per hour, which is up to $6,715 in labor per airplane. Parts add up to $3,790, for a total of up to $10,505 per airplane and up to $766,865 for U.S. operators. The manufacturer says some or all costs may be covered under warranty.
Sources: federal/federal-register-2020-17221.pdf: PDF p. 6 (FR 47703, Estimated Costs table, "Stabilizer wiring change")

## po-13
Answer: XML and JSON schemas, both generated from the UML model.
Sources: nist/nist-1500-101-election-event-logging.pdf: p. 4 (Executive Summary), p. 7 (section 1), p. 15 (section 3), p. 30 (Appendix D)

## po-14
Answer: Risk per potential problem = estimated likelihood × estimated impact. The impact is the sum of the values assigned to the organizational impact factors (noncompliance, direct business, reputational, internal culture and other costs), each rated 1-10. Risk per data action = the sum of the risks of all its potential problems. In the worksheet's social media example, the formulas give 7×23 + 2×25 + 6×28 = 379.
Sources: office/worksheet-3-prioritizing-risk.xlsx: Risk tab A4, C10:F12; Impact tab A5, A8:A13, E19:J21

## po-15
Answer: Score it 0. Likelihood is rated on a scale from 1 to 10, with 10 being most problematic. Organizations may use any scale they prefer, as long as they use the same one throughout the process.
Sources: office/worksheet-3-prioritizing-risk.xlsx: Likelihood tab A5, A7

## po-16
Answer: The example lists three potential system requirements for "Collection from the Social Media Site":
1. Configure the API to enable more granular retrieval of information, pulling full name and email only. Enable the capability to pull the profile photograph if future proofing requires it.
2. Inform users of the collection.
3. Delete unneeded information after collection.
Sources: office/worksheet-4-selecting-controls.xlsx: Define System Requirements tab A9:D9

## po-17
Answer: No. Standing trustees are encouraged to follow the Practice Tips, but they are not considered mandatory. The Handbook does not excuse trustees from duties imposed by the Bankruptcy Code and Rules, local rules, and court orders.
Sources: office/ust-handbook-chapter1.docx: Chapter 1, section A "Purpose", first and second paragraphs

## po-18
Answer: Tuesday, January 13, 2009 (at 1:01 p.m., No. 07-1315).
Sources: federal/scotus-transcript-p1.pdf: p. 1, lines 3-14

## po-19
Answer: BOD 18-02, "Securing High Value Assets" (May 7, 2018), superseded and revoked BOD 16-01 (June 9, 2016). BOD 16-01's first action was to identify a lead point of contact to coordinate the agency's high value asset assessments with DHS. The agency had to submit that person's name, email address(es) and phone number within seven days of issuance. Submitting a backup contact was encouraged.
Sources: cisa/bod-18-02.pdf: pp. 1-2 (Revocation); cisa/bod-16-01.pdf: p. 2 (Action One)

## po-20
Answer: NOT DOCUMENTED. The documents mention neither ransomware nor a 72-hour incident reporting law; the closest content is BOD 20-01's requirement to report certain vulnerabilities to CISA immediately and to treat any impact from reported vulnerabilities as an incident or breach, as applicable.
Sources: cisa/bod-20-01.pdf: pp. 6-7; also checked cisa/bod-15-01.pdf, cisa/bod-16-01.pdf, cisa/bod-17-01.pdf, cisa/bod-18-01.pdf, cisa/bod-18-02.pdf, cisa/bod-19-02.pdf, office/cisa-bod-20-01-vdp-template.docx

## po-21
Answer: NOT DOCUMENTED. The documents do not mention SolarWinds or Log4j; they give only general rules, such as remediating critical vulnerabilities found by Cyber Hygiene scans on internet-accessible systems within 15 calendar days and high ones within 30.
Sources: cisa/bod-19-02.pdf: pp. 2-3; cisa/bod-20-01.pdf: pp. 6-7; also checked cisa/bod-15-01.pdf, cisa/bod-16-01.pdf, cisa/bod-17-01.pdf, cisa/bod-18-01.pdf, cisa/bod-18-02.pdf

## po-22
Answer: NOT DOCUMENTED. The documents do not mention post-quantum algorithms; on encryption, BOD 18-01 only requires disabling SSLv2, SSLv3, 3DES and RC4 on mail and web servers, offering STARTTLS, and using HTTPS with HSTS.
Sources: cisa/bod-18-01.pdf: pp. 2-3; also checked cisa/bod-15-01.pdf, cisa/bod-16-01.pdf, cisa/bod-17-01.pdf, cisa/bod-18-02.pdf, cisa/bod-19-02.pdf, cisa/bod-20-01.pdf, nist/nist-1500-101-election-event-logging.pdf

## po-23
Answer: NOT DOCUMENTED. The proposed directive gives only the U.S. figure (an estimated 73 airplanes of U.S. registry) and otherwise defines the affected 737-8 and 737-9 airplanes by reference to Boeing Special Attention Service Bulletin 737-31-1860, without a worldwide count.
Sources: federal/federal-register-2020-17221.pdf: PDF p. 5 (FR 47702, "Explanation of Change to the Applicability", "Costs of Compliance"), PDF p. 6 (FR 47703, para. (c))

## po-24
Answer: None; the sample policy offers no payment and states no amount. It suggests optional wording that reporters "have no expectation of payment" and expressly waive any future pay claims against the U.S. Government related to the submission. An agency that runs a separate bug bounty program may reference it in the policy, but BOD 20-01 does not require one.
Sources: office/cisa-bod-20-01-vdp-template.docx: "Scope" section (bug bounty note) and "Reporting a vulnerability" section; cisa/bod-20-01.pdf: p. 3 (bug bounty paragraph), p. 5 (3.b)