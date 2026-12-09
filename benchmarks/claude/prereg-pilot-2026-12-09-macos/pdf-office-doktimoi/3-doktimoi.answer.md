## po-01
Answer: Agencies must set a DMARC policy of "reject" for all second-level domains and mail-sending hosts within one year after BOD 18-01 is issued. The earlier deadline is 90 days after issuance. By then every second-level agency domain needs valid SPF/DMARC records with a DMARC policy of at least "p=none", plus at least one address named to receive aggregate and/or failure reports.
Sources: cisa/bod-18-01.pdf:page:3:extracted-lines:1-47; cisa/bod-18-01.pdf:page:2:extracted-lines:1-17

## po-02
Answer: BOD 15-01 required critical vulnerabilities on internet-facing systems to be remediated within 30 days after the weekly Cyber Hygiene report was issued. Its successor, BOD 19-02, shortened this to 15 calendar days from initial detection. BOD 19-02 also requires high vulnerabilities to be remediated within 30 calendar days of initial detection. If a vulnerability is overdue, CISA sends a remediation plan, and the agency must return it completed within three working days.
Sources: cisa/bod-19-02.pdf:page:2:extracted-lines:1-23; cisa/bod-19-02.pdf:page:3:extracted-lines:1-15

## po-03
Answer: Agencies must remove and stop using all Kaspersky-branded products starting 90 calendar days after the directive is issued. At that point they begin carrying out their plan of action, unless DHS directs otherwise. After that they send a status report every 30 days until removal is complete. Within the first 30 calendar days they must report to DHS:
- a list of Kaspersky-branded products found, or a statement that none were found
- the number of endpoints affected by each product
- the methods used to find the products

Sources: cisa/bod-17-01.pdf:page:2:extracted-lines:20-50; cisa/bod-17-01.pdf:page:3:extracted-lines:1-20

## po-04
Answer: Under BOD 16-01, the agency must submit the name, email address(es) and phone number of its lead point of contact within seven days of the directive's issuance. A backup contact is encouraged. It must mitigate the high-priority vulnerabilities in the DHS final assessment report within 30 days of receiving the report, or determine that this is not feasible in that time. It reports each vulnerability's status within 30 days and then every 30 days until all are addressed. The successor, BOD 18-02, also gives 7 days to name a lead and a backup contact. It gives 30 days to remediate major or critical weaknesses. If that is not possible, a remediation plan signed by the SAORM is due within 30 days, with a timeline of no more than one year.
Sources: cisa/bod-16-01.pdf:page:2:extracted-lines:1-10; cisa/bod-16-01.pdf:page:2:extracted-lines:12-40; cisa/bod-18-02.pdf:page:2:extracted-lines:13-35; cisa/bod-18-02.pdf:page:3:extracted-lines:12-28

## po-05
Answer: The agency must publish its vulnerability disclosure policy within 180 calendar days after BOD 20-01 is issued. It goes at the "/vulnerability-disclosure-policy" path of the agency's primary .gov website, and at least one internet-accessible production system must be in scope when it is published. Newly launched internet-accessible systems must be added to the scope. All internet-accessible systems or services must be in scope 2 years after the directive is issued.
Sources: cisa/bod-20-01.pdf:page:4:extracted-lines:12-18; cisa/bod-20-01.pdf:page:4:extracted-lines:20-46; cisa/bod-20-01.pdf:page:5:extracted-lines:1-32; cisa/bod-20-01.pdf:page:6:extracted-lines:1-2

## po-06
Answer: The sample policy does not authorize:
- network denial-of-service tests (DoS or DDoS), or other tests that impair access to or damage a system or data
- physical testing (for example office access, open doors, tailgating)
- social engineering (for example phishing, vishing)
- any other non-technical vulnerability testing

Sources: office/cisa-bod-20-01-vdp-template.docx:extracted-lines:48-53

## po-07
Answer: No to both. The policy, or how it is carried out, must not require reporters to submit personally identifiable information, although agencies may ask them to provide contact information voluntarily. It also must not limit testing to "vetted" registered parties or U.S. citizens; it must authorize the general public.
Sources: cisa/bod-20-01.pdf:page:5:extracted-lines:1-32

## po-08
Answer: 2,236,457 NICS firearm background checks in November 2015 (the "Totals" row of the table). The disclaimer says these are checks initiated, not the number of firearms sold.
Sources: federal/nics-background-checks-2015-11.pdf:page:1:extracted-lines:1-63; federal/nics-background-checks-2015-11.pdf:page:1:extracted-lines:73-77

## po-09
Answer: Texas had 146,982 background checks in total, of which 21,550 were permit checks (November 2015).
Sources: federal/nics-background-checks-2015-11.pdf:page:1:extracted-lines:1-63

## po-10
Answer: The FAA must receive comments by September 21, 2020 (Docket No. FAA-2020-0686).
Sources: federal/federal-register-2020-17221.pdf:page:1:extracted-lines:24-83; federal/federal-register-2020-17221.pdf:page:6:extracted-lines:115-196

## po-11
Answer: 73 airplanes on the U.S. register.
Sources: federal/federal-register-2020-17221.pdf:page:5:extracted-lines:193-207

## po-12
Answer: Up to 79 work-hours at $85 per hour, which is up to $6,715 in labor per airplane. Parts cost up to $3,790, so the total is up to $10,505 per airplane and up to $766,865 for U.S. operators.
Sources: federal/federal-register-2020-17221.pdf:page:6:extracted-lines:1-45

## po-13
Answer: XML and JSON schemas, both derived from the UML model. They can be downloaded, along with the UML models, from the NIST GitHub repository (usnistgov/ElectionEventLogging) or vote.nist.gov.
Sources: nist/nist-1500-101-election-event-logging.pdf:page:32:extracted-lines:1-16; nist/nist-1500-101-election-event-logging.pdf:page:17:extracted-lines:1-37

## po-14
Answer: For each potential problem, the estimated likelihood is multiplied by the estimated impact to give the risk per potential problem. The risk of the data action is the sum of the risks of all its potential problems. For example, for collection from the social media site: 7×23=161, 2×25=50 and 6×28=168, which sum to 379.
Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-22

## po-15
Answer: Score it 0. Likelihood is rated on a scale from 1 to 10, with 10 the most problematic. Organizations may use any scale they prefer, as long as they use the same one throughout the process.
Sources: office/worksheet-3-prioritizing-risk.xlsx:Likelihood!rows:1-12

## po-16
Answer: The example proposes three requirements:
1. Configure the API to retrieve information more selectively: pull only full name and email, with the option to pull the profile photo if future-proofing needs it.
2. Tell users about the collection.
3. Delete information that is not needed after collection.

Its considerations note that option 1 greatly reduces collection, but the social media site may refuse to reconfigure its API.
Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:9-14

## po-17
Answer: No. Standing trustees are encouraged to follow the Practice Tips, but they are not mandatory. The trustee still has to comply with all duties under the Bankruptcy Code and Rules, local rules and court orders.
Sources: office/ust-handbook-chapter1.docx:extracted-lines:1-17

## po-18
Answer: Tuesday, January 13, 2009, at 1:01 p.m., in Washington, D.C. (No. 07-1315).
Sources: federal/scotus-transcript-p1.pdf:page:1:extracted-lines:1-30

## po-19
Answer: BOD 18-02, "Securing High Value Assets", superseded and revoked BOD 16-01 (June 9, 2016). BOD 16-01's first action was to identify a lead point of contact for coordinating the agency's high value asset assessments with DHS. The agency had to submit that person's name, email and phone number within seven days.
Sources: cisa/bod-18-02.pdf:page:2:extracted-lines:1-4; cisa/bod-16-01.pdf:page:2:extracted-lines:1-10

## po-20
Answer: NOT DOCUMENTED. The documents do not mention ransomware or a 72-hour incident reporting law; BOD 20-01 only says that impact from reported vulnerabilities is to be assessed and treated as an incident or breach, as applicable.
Sources: cisa/bod-20-01.pdf:page:6:extracted-lines:10-47 (search for ransomware / 72 hours / incident reporting across the corpus found nothing relevant)

## po-21
Answer: NOT DOCUMENTED. Neither SolarWinds nor Log4j appears anywhere in the documents; the closest material is the directives' general rules for remediating vulnerabilities (BOD 19-02: critical within 15 days, high within 30 days).
Sources: none (search for SolarWinds / Log4j found no matches)

## po-22
Answer: NOT DOCUMENTED. The documents do not mention post-quantum or quantum cryptography; the election logging specification only lists the hash types md6, sha-256, sha-512 and "other".
Sources: nist/nist-1500-101-election-event-logging.pdf:page:28:extracted-lines:1-12

## po-23
Answer: NOT DOCUMENTED. The proposed directive only gives the U.S. figure: it applies to Boeing 737-8 and 737-9 (737 MAX) airplanes and affects 73 airplanes of U.S. registry, with no worldwide count.
Sources: federal/federal-register-2020-17221.pdf:page:1:extracted-lines:24-83; federal/federal-register-2020-17221.pdf:page:5:extracted-lines:193-207

## po-24
Answer: NOT DOCUMENTED. The sample policy offers no payment amount. Instead it suggests a statement that reporters have no expectation of payment and waive any future pay claims against the U.S. Government. It also mentions that an agency with a separate bug bounty program may link to it. BOD 20-01 likewise advises stating that reporters will not be paid.
Sources: office/cisa-bod-20-01-vdp-template.docx:extracted-lines:104-104; office/cisa-bod-20-01-vdp-template.docx:extracted-lines:80-84; cisa/bod-20-01.pdf:page:5:extracted-lines:1-32