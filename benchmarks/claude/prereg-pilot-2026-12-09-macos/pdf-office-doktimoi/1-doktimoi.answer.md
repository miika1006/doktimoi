I found answers for 20 of the 24 questions. Four aren't covered by the documents: po-20 (ransomware and 72-hour reporting), po-21 (SolarWinds/Log4j), po-22 (post-quantum algorithms) and po-23 (worldwide Boeing fleet).

## po-01
Answer: Agencies must set a DMARC policy of "reject" for all second-level domains and mail-sending hosts within one year after BOD 18-01 is issued. By the earlier deadline, 90 days after issuance, all second-level agency domains need valid SPF/DMARC records with at least a DMARC policy of "p=none" and at least one address defined to receive aggregate and/or failure reports. All internet-facing mail servers must also offer STARTTLS by that 90-day deadline.
Sources: cisa/bod-18-01.pdf:page:3:extracted-lines:1-47; cisa/bod-18-01.pdf:page:2:extracted-lines:1-17

## po-02
Answer: Under BOD 15-01, agencies had to remediate critical vulnerabilities on internet-facing systems within 30 days of their weekly Cyber Hygiene report being issued. Its successor, BOD 19-02, shortens this to 15 calendar days from initial detection. High vulnerabilities must be remediated within 30 calendar days of initial detection. If the deadlines are missed, CISA sends a remediation plan, and the agency must return it completed within three working days.
Sources: cisa/bod-19-02.pdf:page:2:extracted-lines:1-23; cisa/bod-19-02.pdf:page:3:extracted-lines:1-15

## po-03
Answer: BOD 17-01 was released September 13, 2017. Agencies must remove and stop using all Kaspersky-branded products beginning 90 calendar days after issuance, unless DHS directs otherwise based on new information. From then on, they report progress every 30 days until removal is complete. Within the first 30 calendar days, agencies must report to DHS:
- a list of Kaspersky-branded products found, or a statement that none were found;
- the number of endpoints affected by each product;
- the methods used to find them.

The detailed removal plan is due within 60 days.
Sources: cisa/bod-17-01.pdf:page:1:extracted-lines:5-31; cisa/bod-17-01.pdf:page:2:extracted-lines:20-50; cisa/bod-17-01.pdf:page:3:extracted-lines:1-20

## po-04
Answer: Under BOD 16-01, an agency must submit the name, email and phone number of its lead point of contact within seven days of the directive being issued; naming a backup is encouraged. It must mitigate the high-priority vulnerabilities in the final assessment report within 30 days of receiving it, or determine that this isn't feasible in that time. It reports status within 30 days and then every 30 days. The successor, BOD 18-02, keeps both limits: the POCs (a lead and at least one backup) within 7 days, and major or critical weaknesses remediated within 30 days. If that isn't possible, a remediation plan signed by the SAORM is due, with a timeline of no more than one year.
Sources: cisa/bod-16-01.pdf:page:2:extracted-lines:1-10; cisa/bod-16-01.pdf:page:2:extracted-lines:12-40; cisa/bod-18-02.pdf:page:2:extracted-lines:13-35; cisa/bod-18-02.pdf:page:3:extracted-lines:12-28

## po-05
Answer: The policy must be published within 180 calendar days after BOD 20-01 is issued, at the "/vulnerability-disclosure-policy" path of the agency's primary .gov website. At least one internet-accessible production system must be in scope when it is published. From 270 days, the scope must grow by at least one system every 90 days. All internet-accessible systems or services must be in scope 2 years after issuance. Newly launched systems must be included as soon as the policy is published.
Sources: cisa/bod-20-01.pdf:page:4:extracted-lines:12-18; cisa/bod-20-01.pdf:page:4:extracted-lines:20-46; cisa/bod-20-01.pdf:page:5:extracted-lines:34-48; cisa/bod-20-01.pdf:page:6:extracted-lines:1-2

## po-06
Answer: Two kinds of testing are not authorized:
- network denial-of-service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data;
- physical testing (e.g., office access, open doors, tailgating), social engineering (e.g., phishing, vishing), or any other non-technical vulnerability testing.
Sources: office/cisa-bod-20-01-vdp-template.docx:extracted-lines:48-53

## po-07
Answer: No to both. The policy must not require personally identifiable information, though it may ask the reporter to give contact information voluntarily, and it must state that reports can be anonymous. It also must not limit testing to "vetted" registered parties or U.S. citizens. It must authorize the general public, and everyone must be treated the same regardless of citizenship.
Sources: cisa/bod-20-01.pdf:page:5:extracted-lines:1-32; cisa/bod-20-01.pdf:page:5:extracted-lines:34-48; office/cisa-bod-20-01-vdp-template.docx:extracted-lines:86-102

## po-08
Answer: 2,236,457 checks in November 2015 (the "Totals" row).
Sources: federal/nics-background-checks-2015-11.pdf:page:1:extracted-lines:1-63

## po-09
Answer: Texas had 146,982 checks in total, of which 21,550 were permit checks.
Sources: federal/nics-background-checks-2015-11.pdf:page:1:extracted-lines:1-63

## po-10
Answer: September 21, 2020 (Docket No. FAA-2020-0686). The FAA will consider later comments if it can do so without expense or delay.
Sources: federal/federal-register-2020-17221.pdf:page:1:extracted-lines:24-83; federal/federal-register-2020-17221.pdf:page:1:extracted-lines:133-176

## po-11
Answer: 73 airplanes of U.S. registry.
Sources: federal/federal-register-2020-17221.pdf:page:5:extracted-lines:193-207

## po-12
Answer: Up to 79 work-hours at $85 per hour, so up to $6,715 in labor. Parts add up to $3,790, for up to $10,505 per airplane and up to $766,865 for U.S. operators. The column layout in this table is garbled in the extraction, but the figures add up.
Sources: federal/federal-register-2020-17221.pdf:page:6:extracted-lines:1-45

## po-13
Answer: XML and JSON schemas, both derived from the UML model. They can be downloaded from github.com/usnistgov/ElectionEventLogging or vote.nist.gov.
Sources: nist/nist-1500-101-election-event-logging.pdf:page:32:extracted-lines:1-16; nist/nist-1500-101-election-event-logging.pdf:page:17:extracted-lines:1-37

## po-14
Answer: For each potential problem, the estimated likelihood is multiplied by the estimated impact. The risk of the data action is the sum of those per-problem risks. For example, 7×23=161, and 161+50+168=379.
Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-22

## po-15
Answer: Score it 0. Likelihood is rated on a scale from 1 to 10, with 10 being the most problematic. Organizations may use any scale they prefer, as long as they use the same one throughout the process.
Sources: office/worksheet-3-prioritizing-risk.xlsx:Likelihood!rows:1-12

## po-16
Answer: The main proposal is to configure the API for more granular retrieval, pulling only full name and email, with the option to pull the profile photograph if future-proofing requires it. The worksheet also proposes informing users of the collection and deleting unneeded information after collection. It notes that the social media site may refuse to reconfigure the API.
Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:9-14

## po-17
Answer: No. Standing trustees are encouraged to follow the Practice Tips, but they are not mandatory. Trustees must still comply with the Bankruptcy Code, the Rules, local rules and court orders.
Sources: office/ust-handbook-chapter1.docx:extracted-lines:1-17

## po-18
Answer: Tuesday, January 13, 2009, at 1:01 p.m. (No. 07-1315).
Sources: federal/scotus-transcript-p1.pdf:page:1:extracted-lines:1-30

## po-19
Answer: BOD 18-02 (May 7, 2018) superseded and revoked BOD 16-01. BOD 16-01's first action was to name a lead point of contact to coordinate high value asset assessments with DHS and submit their name, email and phone number within seven days; a backup contact was encouraged.
Sources: cisa/bod-18-02.pdf:page:2:extracted-lines:1-4; cisa/bod-18-02.pdf:page:1:extracted-lines:5-37; cisa/bod-16-01.pdf:page:2:extracted-lines:1-10

## po-20
Answer: NOT DOCUMENTED. The documents don't mention ransomware or a 72-hour reporting law; the closest is BOD 20-01, which says any impact of reported vulnerabilities is to be assessed and treated as an incident or breach, as applicable.
Sources: cisa/bod-20-01.pdf:page:6:extracted-lines:10-47

## po-21
Answer: NOT DOCUMENTED. Neither SolarWinds nor Log4j appears in the corpus; the directives only cover general vulnerability remediation, such as BOD 19-02's 15- and 30-day deadlines.
Sources: cisa/bod-19-02.pdf:page:3:extracted-lines:1-15

## po-22
Answer: NOT DOCUMENTED. The documents contain no mention of quantum or post-quantum cryptography.
Sources: none

## po-23
Answer: NOT DOCUMENTED. The proposed AD gives only the U.S.-registry count (73 airplanes) and says it applies to the 737 MAX airplanes listed in Boeing Service Bulletin 737-31-1860; it gives no worldwide total.
Sources: federal/federal-register-2020-17221.pdf:page:5:extracted-lines:193-207; federal/federal-register-2020-17221.pdf:page:5:extracted-lines:93-115

## po-24
Answer: None. The template suggests a statement that reporters have no expectation of payment and waive any future pay claims against the U.S. Government. BOD 20-01 says agencies should consider stating that reporters won't be paid, and may link to a separate bug bounty program that does pay.
Sources: office/cisa-bod-20-01-vdp-template.docx:extracted-lines:104-104; cisa/bod-20-01.pdf:page:5:extracted-lines:1-32