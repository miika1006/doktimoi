I read the PDFs page by page and extracted the Office files' text. For `nist-1500-101-election-event-logging.pdf` I read only PDF pages 1-16. Calendar dates marked "calculated" are my own arithmetic from the issue dates.

## po-01
Answer: Agencies must set a DMARC policy of "reject" within one year after the directive was issued (issued October 16, 2017, so by October 16, 2018, calculated). This covers all second-level domains and mail-sending hosts. By the earlier deadline, 90 days after issuance (about January 14, 2018, calculated), a minimum policy of "p=none" is enough. That applies to all second-level agency domains, which need valid SPF/DMARC records and at least one address defined to receive aggregate and/or failure reports. An agency that expects to miss a deadline should explain the challenges, and how it plans to overcome them, in its 30-day Plan of Action.
Sources: cisa/bod-18-01.pdf, p. 1 (issue date), p. 2 ("reject" is the strongest protection), p. 3 (Required Actions 1(a)(i), 1(a)(iv), 2)

## po-02
Answer: The deadline for critical vulnerabilities was halved, from 30 days to 15 calendar days.
- **BOD 15-01 (2015):** critical vulnerabilities had to be mitigated within 30 days of the weekly Cyber Hygiene report that first reported them.
- **BOD 19-02 (2019, supersedes and revokes 15-01):** critical vulnerabilities must be remediated within 15 calendar days of initial detection.
- **High vulnerabilities (BOD 19-02):** they must be remediated within 30 calendar days of initial detection.
- **If a BOD 19-02 deadline is missed:** CISA sends a partially populated remediation plan, which the agency must complete and return within three working days of receipt.

Sources: cisa/bod-15-01.pdf, pp. 2-3 (Required Actions, Progress Tracking); cisa/bod-19-02.pdf, p. 2 (Background, Revocation), p. 3 (Required Action 2)

## po-03
Answer: Removal and discontinuance of Kaspersky-branded products begins 90 calendar days after issuance (issued September 13, 2017, so about December 12, 2017, calculated), unless DHS directs otherwise based on new information. Agencies then report status every 30 calendar days until removal is complete.

Within the first 30 calendar days, agencies must identify any use or presence of the products on all federal information systems and send DHS a report with:
- a list of the Kaspersky-branded products found, or a statement that none were found
- the number of endpoints impacted by each product
- the methodologies used to identify the products

A detailed removal plan is due within 60 days. The directive does not cover Kaspersky code embedded in other companies' products, Kaspersky Threat Intelligence, Kaspersky Security Training or National Security Systems.
Sources: cisa/bod-17-01.pdf, p. 1 (release date, scope), p. 2 (Definitions, Required Actions 1-2), p. 3 (Required Action 3)

## po-04
Answer: The contact must be submitted within 7 days of the directive's issuance, and the findings must be dealt with within 30 days of receiving the assessment report. Both periods are the same in the original and the current directive.
- **BOD 18-02 (current):** submit a lead and at least one backup federal employee contact within 7 days. Remediate all major or critical weaknesses within 30 days of receiving the RVA and/or SAR report. If the Senior Accountable Official for Risk Management determines that is not possible, submit a signed remediation plan within the same 30 days, with a timeline of no more than one year, and report status every 30 days.
- **BOD 16-01 (revoked):** submit a lead contact within seven days (a backup was only encouraged). Mitigate high-priority vulnerabilities within 30 days of receiving the final assessment report, or determine that this is not feasible, explain the constraints and give updates every 30 days.

Unremediated high-priority findings from BOD 16-01 count as "major or critical weaknesses" under BOD 18-02.
Sources: cisa/bod-18-02.pdf, p. 2 (Revocation, Action One), p. 3 (Action Four, footnote 8), p. 4; cisa/bod-16-01.pdf, p. 2 (Actions One and Two)

## po-05
Answer: The policy must be published within 180 calendar days after the directive was issued (issued September 2, 2020, so about March 1, 2021, calculated). It must be a public web page at the "/vulnerability-disclosure-policy" path of the agency's primary .gov website, with at least one internet-accessible production system or service in scope. All internet-accessible systems or services must be in scope at 2 years after issuance (September 2, 2022, calculated). In between, the scope must grow by at least one system or service by 270 days and within every 90 days after that. Systems launched after publication must be included in scope.
Sources: cisa/bod-20-01.pdf, p. 1 (release date), p. 4 (action 3), p. 5 (actions 4-5), p. 6 (action 6); office/cisa-bod-20-01-vdp-template.docx, "Scope" section, Note

## po-06
Answer: The template lists these test methods as not authorized:
- network denial of service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data
- physical testing (e.g. office access, open doors, tailgating), social engineering (e.g. phishing, vishing), or any other non-technical vulnerability testing

Testing any service not expressly listed in the policy's scope is also not authorized.
Sources: office/cisa-bod-20-01-vdp-template.docx, "Test methods" and "Scope" sections

## po-07
Answer: No to both.
- **Personal details:** the policy must not require personally identifiable information, and it must state clearly that reports may be submitted anonymously. The agency may ask reporters to provide contact information voluntarily.
- **U.S. citizens:** the policy must not limit testing solely to "vetted" registered parties or U.S. citizens. It must authorize the general public, and all individuals must be treated the same regardless of citizenship, geography, occupation or other discriminating factor.

Sources: cisa/bod-20-01.pdf, p. 4 (3.a.iii.3), p. 5 (3.c.i-ii, footnote 13); office/cisa-bod-20-01-vdp-template.docx, "Reporting a vulnerability" section

## po-08
Answer: 2,236,457. This is the number of background checks initiated through NICS across all listed states and territories, not the number of firearms sold.
Sources: federal/nics-background-checks-2015-11.pdf, p. 1 ("Totals" row, "Totals" column; Disclaimers)

## po-09
Answer: Texas had 146,982 background checks in total in November 2015, of which 21,550 were permit checks.
Sources: federal/nics-background-checks-2015-11.pdf, p. 1 (Texas row, "Totals" and "Permit" columns)

## po-10
Answer: September 21, 2020. The FAA must receive comments by that date. It will consider later comments only if it can do so without incurring expense or delay.
Sources: federal/federal-register-2020-17221.pdf, PDF p. 1 (FR p. 47698, DATES and Comments Invited), PDF p. 6 (FR p. 47703, para. (a))

## po-11
Answer: The FAA estimates 73 airplanes of U.S. registry.
Sources: federal/federal-register-2020-17221.pdf, PDF p. 5 (FR p. 47702, Costs of Compliance)

## po-12
Answer: Up to 79 work-hours per airplane at $85 per hour, which is up to $6,715 in labor. Parts add up to $3,790, for a total of up to $10,505 per airplane and up to $766,865 for U.S. operators. The manufacturer says some or all of the proposed directive's costs may be covered under warranty.
Sources: federal/federal-register-2020-17221.pdf, PDF p. 6 (FR p. 47703, Estimated Costs—Continued, "Stabilizer wiring change")

## po-13
Answer: XML and JSON schemas, both generated from the UML model.
Sources: nist/nist-1500-101-election-event-logging.pdf, PDF p. 6 (printed p. 4, Executive Summary), PDF p. 9 (printed p. 7, sections 1 and 1.1)

## po-14
Answer: The risk of one potential problem is its estimated likelihood multiplied by its estimated impact. Impact is the sum of the scores given to the organizational impact factors (noncompliance, direct business, reputational, internal culture and other costs). The risk of the whole data action is the sum of the risks of all its potential problems. In the worksheet's example, collection from the social media site is 7×23 + 2×25 + 6×28 = 161 + 50 + 168 = 379.
Sources: office/worksheet-3-prioritizing-risk.xlsx, sheet "Risk" (A4, A8:F12), sheet "Impact" (A5, E17:J21)

## po-15
Answer: Score it 0. Likelihood is rated on a scale from 1 to 10, with 10 being most problematic. An organization may use any scale it prefers, as long as it uses the same one throughout the process.
Sources: office/worksheet-3-prioritizing-risk.xlsx, sheet "Likelihood" (A5, A7)

## po-16
Answer: The example lists three potential system requirements for this data action:
1. Configure the API to retrieve information more granularly, pulling full name and email only. Enable the capability to pull the profile photograph if future proofing requires it.
2. Inform users of the collection.
3. Delete unneeded information after collection.

The considerations column says option 1 significantly reduces the information collected and would potentially lower the risk of all three listed problems. It also warns that the social media site may refuse to reconfigure the API.
Sources: office/worksheet-4-selecting-controls.xlsx, sheet "Define System Requirements" (A9:D11)

## po-17
Answer: No. Standing trustees are encouraged to follow the Practice Tips, but these are not considered mandatory. The trustee remains accountable for all duties set forth in the Handbook, and must still comply with the Bankruptcy Code and Rules, local rules and court orders.
Sources: office/ust-handbook-chapter1.docx, Chapter 1, section A "Purpose" (first and second paragraphs)

## po-18
Answer: Tuesday, January 13, 2009 (at 1:01 p.m.; No. 07-1315).
Sources: federal/scotus-transcript-p1.pdf, p. 1, lines 3-14

## po-19
Answer: BOD 18-02, "Securing High Value Assets" (May 7, 2018), superseded and revoked BOD 16-01 (June 9, 2016). The first action in BOD 16-01 was to identify a lead point of contact to coordinate the agency's high value asset assessments with DHS. The agency had to submit that person's name, email address(es) and phone number within seven days of issuance. Submitting a backup contact was encouraged.
Sources: cisa/bod-18-02.pdf, p. 1 (release date), p. 2 (Revocation); cisa/bod-16-01.pdf, p. 2 (Action One)

## po-20
Answer: NOT DOCUMENTED. The documents do not mention ransomware or a 72-hour incident reporting law; the nearest content is BOD 20-01's requirement to report certain vulnerabilities to CISA immediately and to assess any impact of reported vulnerabilities as an incident/breach, as applicable.
Sources: cisa/bod-20-01.pdf, pp. 6-7; also checked cisa/bod-15-01.pdf, cisa/bod-16-01.pdf, cisa/bod-17-01.pdf, cisa/bod-18-01.pdf, cisa/bod-18-02.pdf, cisa/bod-19-02.pdf, office/cisa-bod-20-01-vdp-template.docx

## po-21
Answer: NOT DOCUMENTED. The documents do not mention SolarWinds or Log4j; they give only general rules, such as remediating critical vulnerabilities found by scanning internet-accessible systems within 15 calendar days and high ones within 30 (BOD 19-02), and immediately reporting to CISA newly discovered vulnerabilities in commercial software that are likely to affect others (BOD 20-01).
Sources: cisa/bod-19-02.pdf, p. 3; cisa/bod-20-01.pdf, p. 7; also checked cisa/bod-15-01.pdf, cisa/bod-16-01.pdf, cisa/bod-17-01.pdf, cisa/bod-18-01.pdf, cisa/bod-18-02.pdf

## po-22
Answer: NOT DOCUMENTED. The documents say nothing about post-quantum algorithms; the closest encryption rules are in BOD 18-01, which requires disabling SSLv2, SSLv3, 3DES and RC4 on mail and web servers and using STARTTLS and HTTPS with HSTS.
Sources: cisa/bod-18-01.pdf, pp. 2-3; also checked cisa/bod-15-01.pdf, cisa/bod-16-01.pdf, cisa/bod-17-01.pdf, cisa/bod-18-02.pdf, cisa/bod-19-02.pdf, cisa/bod-20-01.pdf

## po-23
Answer: NOT DOCUMENTED. The proposal gives only a U.S. figure (an estimated 73 airplanes of U.S. registry) and defines the affected 737-8 and 737-9 airplanes by reference to Boeing Special Attention Service Bulletin 737-31-1860, without a worldwide count.
Sources: federal/federal-register-2020-17221.pdf, PDF p. 5 (FR p. 47702, Explanation of Change to the Applicability, Costs of Compliance), PDF p. 6 (FR p. 47703, para. (c))

## po-24
Answer: None. The sample policy offers no payment and states no amount. It suggests an optional statement that reporters have no expectation of payment and expressly waive any future pay claims against the U.S. Government related to the submission. An agency that runs a separate bug bounty program may refer to it in the policy, but the directive does not require one.
Sources: office/cisa-bod-20-01-vdp-template.docx, "Scope" section (bug bounty note) and "Reporting a vulnerability" section (optional payment statement); cisa/bod-20-01.pdf, p. 3 (bug bounty paragraph), p. 5 (3.b)