I have the evidence for all 24 questions. Here are the answers.

## po-01
Answer: Agencies must set a DMARC policy of "reject" for all second-level domains and mail-sending hosts within one year after the directive (BOD 18-01) is issued. The earlier deadline, within 90 days, only requires valid SPF/DMARC records with at minimum a DMARC policy of "p=none", plus at least one address set to receive aggregate and/or failure reports.
Sources: cisa/bod-18-01.pdf:page:3:extracted-lines:1-47; cisa/bod-18-01.pdf:page:2:extracted-lines:12-17

## po-02
Answer: BOD 15-01 required critical vulnerabilities on internet-facing systems to be mitigated within 30 days of the weekly Cyber Hygiene report. A vulnerability that couldn't be mitigated in time needed a detailed justification sent to DHS. BOD 19-02 replaced it and shortened the deadline to 15 calendar days from initial detection for critical vulnerabilities. High vulnerabilities must be fixed within 30 calendar days of initial detection. If fixes are overdue, CISA sends a partly filled remediation plan, and the agency must return it completed within three working days.
Sources: cisa/bod-15-01.pdf:page:2:extracted-lines:37-47; cisa/bod-15-01.pdf:page:3:extracted-lines:7-28; cisa/bod-19-02.pdf:page:2:extracted-lines:1-23; cisa/bod-19-02.pdf:page:3:extracted-lines:1-15

## po-03
Answer: Removal and discontinued use of all Kaspersky-branded products starts 90 calendar days after the directive (BOD 17-01) is issued. Agencies then begin carrying out their plan, unless DHS directs otherwise, and send a status report every 30 days until removal is complete. Within the first 30 calendar days, agencies must report to DHS: (a) a list of the Kaspersky-branded products found, or a statement that none were found; (b) the number of endpoints affected by each product; and (c) the methods used to find them. A detailed plan of action is due within 60 days.
Sources: cisa/bod-17-01.pdf:page:2:extracted-lines:22-50; cisa/bod-17-01.pdf:page:3:extracted-lines:1-20

## po-04
Answer: Both high value asset directives give the same timelines.
- **BOD 16-01:** submit the lead point of contact's name, email and phone within seven days of issuance (a backup contact is encouraged). Mitigate the high-priority vulnerabilities in the final assessment report within 30 days of receiving it, or determine that this isn't feasible. Report status within 30 days, then every 30 days until all are addressed.
- **BOD 18-02, which replaced it:** submit the lead and backup points of contact within 7 days. Remediate major or critical weaknesses within 30 days of receiving the report. If that isn't possible, submit a remediation plan signed by the Senior Accountable Official for Risk Management (SAORM), with a timeline of no more than one year.
Sources: cisa/bod-16-01.pdf:page:2:extracted-lines:1-40; cisa/bod-18-02.pdf:page:2:extracted-lines:15-35; cisa/bod-18-02.pdf:page:3:extracted-lines:12-28

## po-05
Answer: Agencies must publish the vulnerability disclosure policy within 180 calendar days after BOD 20-01 is issued, at the "/vulnerability-disclosure-policy" path of the agency's primary .gov website. At least one internet-accessible production system must be in scope when it's published. From 270 days, and every 90 days after that, the scope must grow by at least one system. All internet-accessible systems or services must be in scope 2 years after issuance.
Sources: cisa/bod-20-01.pdf:page:4:extracted-lines:20-46; cisa/bod-20-01.pdf:page:5:extracted-lines:34-48; cisa/bod-20-01.pdf:page:6:extracted-lines:1-2

## po-06
Answer: The sample policy does not authorize:
- network denial-of-service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data;
- physical testing (for example office access, open doors, tailgating);
- social engineering (for example phishing, vishing);
- any other non-technical vulnerability testing.
Sources: office/cisa-bod-20-01-vdp-template.docx:extracted-lines:50-53

## po-07
Answer: No to both. The policy must not require reporters to submit personally identifiable information, though agencies may ask them to provide contact details voluntarily. It also must not limit testing to "vetted" registered parties or U.S. citizens; it must authorize the general public. Everyone must be treated the same regardless of citizenship, geography or occupation.
Sources: cisa/bod-20-01.pdf:page:5:extracted-lines:13-21; cisa/bod-20-01.pdf:page:5:extracted-lines:34-48

## po-08
Answer: 2,236,457 NICS firearm background checks in total for November 2015.
Sources: federal/nics-background-checks-2015-11.pdf:page:1:extracted-lines:62-63

## po-09
Answer: Texas had 146,982 checks in total in November 2015, of which 21,550 were permit checks.
Sources: federal/nics-background-checks-2015-11.pdf:page:1:extracted-lines:1-63

## po-10
Answer: The FAA must receive comments by September 21, 2020.
Sources: federal/federal-register-2020-17221.pdf:page:6:extracted-lines:134-137

## po-11
Answer: 73 airplanes of U.S. registry.
Sources: federal/federal-register-2020-17221.pdf:page:5:extracted-lines:195-207

## po-12
Answer: The stabilizer wiring change is estimated at up to 79 work-hours × $85 per hour, which is up to $6,715 in labor. Parts cost up to $3,790, so the cost per airplane is up to $10,505, and up to $766,865 across U.S. operators.
Sources: federal/federal-register-2020-17221.pdf:page:6:extracted-lines:5-19; federal/federal-register-2020-17221.pdf:page:2:extracted-lines:211-215

## po-13
Answer: XML and JSON schemas, both generated from the election event logging UML model.
Sources: nist/nist-1500-101-election-event-logging.pdf:page:9:extracted-lines:3-8; nist/nist-1500-101-election-event-logging.pdf:page:6:extracted-lines:6-11

## po-14
Answer: For each potential problem, the estimated likelihood is multiplied by its estimated impact to give the risk for that problem. The risk for the whole data action is the sum of the risks of all its potential problems. In the example, 7×23 + 2×25 + 6×28 = 379. Impact for a problem is the sum of its 1–10 scores on the organizational impact factors.
Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-22; office/worksheet-3-prioritizing-risk.xlsx:Impact!rows:1-18

## po-15
Answer: A summary issue that reduces concerns about adverse effects, rather than raising them, should be scored 0. The likelihood scale is in the worksheet's Likelihood tab guidance (rows 1–12), but my searches returned only the zero-score rule from those rows, not the scale itself. Only the Impact tab's scale (1–10) was confirmed, so I can't confirm the likelihood scale from what I read.
Sources: office/worksheet-3-prioritizing-risk.xlsx:Likelihood!rows:1-12; office/worksheet-3-prioritizing-risk.xlsx:Impact!rows:1-18

## po-16
Answer: For "Collection from the Social Media Site", the example proposes three system requirements:
1. Configure the API to retrieve information more selectively: pull only full name and email, with the option to pull the profile photo if future needs require it.
2. Inform users of the collection.
3. Delete unneeded information after collection.

Its considerations note that the first option most reduces collection, but the social media site may refuse to reconfigure the API.
Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:9-14

## po-17
Answer: No. Standing trustees are encouraged to follow the Practice Tips, but they are not mandatory.
Sources: office/ust-handbook-chapter1.docx:extracted-lines:9-9

## po-18
Answer: Tuesday, January 13, 2009, at 1:01 p.m., in Washington, D.C. (No. 07-1315).
Sources: federal/scotus-transcript-p1.pdf:page:1:extracted-lines:1-30

## po-19
Answer: BOD 18-02 ("Securing High Value Assets") replaced and revoked BOD 16-01. BOD 16-01's first action was to identify a lead point of contact to coordinate the agency's high value asset assessments with DHS. The contact's name, email and phone were due within seven days, and a backup contact was encouraged.
Sources: cisa/bod-18-02.pdf:page:2:extracted-lines:1-4; cisa/bod-16-01.pdf:page:2:extracted-lines:1-10

## po-20
Answer: NOT DOCUMENTED. The documents never mention ransomware or a 72-hour incident reporting law. The closest text is BOD 20-01, which says any impact from reported vulnerabilities should be assessed and treated as an incident or breach as applicable.
Sources: cisa/bod-20-01.pdf:page:6:extracted-lines:18-23; cisa/bod-15-01.pdf:page:2:extracted-lines:20-33

## po-21
Answer: NOT DOCUMENTED. Neither SolarWinds nor Log4j appears in the documents. The directives present only cover patching vulnerabilities on internet-facing systems (BOD 15-01 and 19-02), high value assets, Kaspersky products, email and web security, and vulnerability disclosure.
Sources: cisa/bod-19-02.pdf:page:3:extracted-lines:1-15; cisa/bod-15-01.pdf:page:2:extracted-lines:20-33

## po-22
Answer: NOT DOCUMENTED. The documents don't cover post-quantum cryptography. The only algorithms listed are hash types in the election logging spec (MD6, SHA-256, SHA-512).
Sources: nist/nist-1500-101-election-event-logging.pdf:page:28:extracted-lines:1-12

## po-23
Answer: NOT DOCUMENTED. The proposed directive gives only the U.S. figure: 73 airplanes of U.S. registry, covering Boeing Model 737-8 and 737-9 airplanes listed in Service Bulletin 737-31-1860. It gives no worldwide count.
Sources: federal/federal-register-2020-17221.pdf:page:5:extracted-lines:195-207; federal/federal-register-2020-17221.pdf:page:6:extracted-lines:148-152

## po-24
Answer: NOT DOCUMENTED as a payment amount, because the sample policy offers no money. It suggests a statement that reporters have no expectation of payment and give up any future pay claims. BOD 20-01 likewise says agencies should consider stating that reporters won't be paid, and they may link to a separate bug bounty program.
Sources: office/cisa-bod-20-01-vdp-template.docx:extracted-lines:104-104; cisa/bod-20-01.pdf:page:5:extracted-lines:9-13