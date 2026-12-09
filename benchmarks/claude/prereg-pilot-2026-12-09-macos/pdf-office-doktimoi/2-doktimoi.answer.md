I found answers to 19 of the 24 questions. Five are not in the documents: po-08's state total is there but no national total, and po-20 to po-23 have no answer. The NICS figures are read from a PDF table, so I matched columns by their headers.

## po-01
Answer: Agencies must set a DMARC policy of "reject" for all second-level domains and mail-sending hosts within one year after BOD 18-01 is issued. The earlier deadline is 90 days after issuance. By then, all second-level agency domains need valid SPF/DMARC records with at least a DMARC policy of "p=none", and at least one address set to receive aggregate and/or failure reports.
Sources: cisa/bod-18-01.pdf:page:3:extracted-lines:1-47; cisa/bod-18-01.pdf:page:2:extracted-lines:1-17

## po-02
Answer: BOD 15-01 (May 21, 2015) required critical vulnerabilities to be mitigated within 30 days of first being reported in the weekly Cyber Hygiene report. Its successor, BOD 19-02, shortened this to 15 calendar days from initial detection. BOD 19-02 requires high vulnerabilities to be remediated within 30 calendar days of initial detection. If a deadline is missed, CISA sends a remediation plan, and the agency must return it completed within three working days.
Sources: cisa/bod-15-01.pdf:page:3:extracted-lines:5-28; cisa/bod-15-01.pdf:page:2:extracted-lines:35-47; cisa/bod-19-02.pdf:page:2:extracted-lines:1-23; cisa/bod-19-02.pdf:page:3:extracted-lines:1-15

## po-03
Answer: Under BOD 17-01 (September 13, 2017), agencies begin removing and stopping use of Kaspersky-branded products 90 calendar days after issuance, unless DHS directs otherwise. After that, they send a status report every 30 days until removal is complete. Within the first 30 calendar days, each agency must report to DHS:
- a list of Kaspersky-branded products found, or a statement that none were found;
- the number of endpoints affected by each product;
- the methods used to find them.
Within 60 days, each agency must also send a detailed removal plan.
Sources: cisa/bod-17-01.pdf:page:2:extracted-lines:20-50; cisa/bod-17-01.pdf:page:3:extracted-lines:1-20; cisa/bod-17-01.pdf:page:1:extracted-lines:5-31

## po-04
Answer: Under BOD 16-01, the agency must submit its lead point of contact's name, email address and phone number within seven days of the directive's issuance. Naming at least one backup is encouraged. The agency must mitigate high-priority vulnerabilities within 30 days of receiving the final high value asset assessment report, or determine that this isn't feasible in that time. It must report the status of each one within 30 days, then send updates every 30 days until all are addressed.
Sources: cisa/bod-16-01.pdf:page:2:extracted-lines:1-10; cisa/bod-16-01.pdf:page:2:extracted-lines:12-40

## po-05
Answer: Under BOD 20-01 (released September 2, 2020), the vulnerability disclosure policy must be published within 180 calendar days of issuance. It goes at the "/vulnerability-disclosure-policy" path of the agency's primary .gov website, and at least one internet-accessible production system must be in scope when it is published. Newly launched systems must be added to the scope. From 270 days, the scope must grow by at least one system every 90 days. All internet-accessible systems or services must be in scope 2 years after issuance.
Sources: cisa/bod-20-01.pdf:page:4:extracted-lines:12-18; cisa/bod-20-01.pdf:page:4:extracted-lines:20-46; cisa/bod-20-01.pdf:page:5:extracted-lines:1-48; cisa/bod-20-01.pdf:page:6:extracted-lines:1-2; cisa/bod-20-01.pdf:page:1:ocr-lines:1-2

## po-06
Answer: The sample policy does not authorize:
- network denial of service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data;
- physical testing (for example office access, open doors, tailgating);
- social engineering (for example phishing, vishing);
- any other non-technical vulnerability testing.
Sources: office/cisa-bod-20-01-vdp-template.docx:extracted-lines:48-53

## po-07
Answer: No to both. The policy must not require personally identifiable information, though agencies may ask reporters to give contact details voluntarily. It must not limit testing to "vetted" registered parties or U.S. citizens. It must authorize the general public, and everyone must be treated the same regardless of citizenship, geography or occupation.
Sources: cisa/bod-20-01.pdf:page:5:extracted-lines:1-32; cisa/bod-20-01.pdf:page:5:extracted-lines:34-48

## po-08
Answer: NOT DOCUMENTED. The November 2015 NICS table gives a Totals row of 2,236,457 for its state/territory list, but it doesn't call this a nationwide total.
Sources: federal/nics-background-checks-2015-11.pdf:page:1:extracted-lines:1-63

## po-09
Answer: Texas had 146,982 background checks in November 2015, of which 21,550 were permit checks.
Sources: federal/nics-background-checks-2015-11.pdf:page:1:extracted-lines:1-63

## po-10
Answer: The FAA must receive comments by September 21, 2020 (Docket No. FAA-2020-0686, Boeing 737-8 and 737-9).
Sources: federal/federal-register-2020-17221.pdf:page:6:extracted-lines:115-196

## po-11
Answer: 73 airplanes of U.S. registry.
Sources: federal/federal-register-2020-17221.pdf:page:5:extracted-lines:193-207

## po-12
Answer: Up to 79 work-hours at $85 per hour, which is up to $6,715 in labor. Parts cost up to $3,790, for up to $10,505 per airplane and up to $766,865 for U.S. operators.
Sources: federal/federal-register-2020-17221.pdf:page:6:extracted-lines:1-45

## po-13
Answer: XML and JSON schemas, both generated from the UML model. They can be downloaded from the NIST GitHub repository (usnistgov/ElectionEventLogging) and vote.nist.gov.
Sources: nist/nist-1500-101-election-event-logging.pdf:page:9:extracted-lines:1-37; nist/nist-1500-101-election-event-logging.pdf:page:32:extracted-lines:1-16

## po-14
Answer: The risk of one potential problem is its estimated likelihood multiplied by its estimated impact. The risk of a data action is the sum of the risks of all its potential problems. In the example, 7×23 + 2×25 + 6×28 = 379.
Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-22

## po-15
Answer: A summary issue that reduces concerns rather than raising them should be scored 0. Likelihood is rated from 1 to 10, with 10 the most problematic. Organizations may use any scale they prefer, as long as they use the same one throughout the process.
Sources: office/worksheet-3-prioritizing-risk.xlsx:Likelihood!rows:1-12

## po-16
Answer: The example lists three requirements:
1. Configure the API to retrieve information more selectively: pull only full name and email, with the option to pull the profile photo if future needs require it.
2. Inform users of the collection.
3. Delete unneeded information after collection.

The worksheet notes that the social media site may refuse to reconfigure its API.
Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:9-14

## po-17
Answer: No. Standing trustees are encouraged to follow the Practice Tips, but they are not mandatory. The trustee is still accountable for all duties set out in the Handbook.
Sources: office/ust-handbook-chapter1.docx:extracted-lines:1-17

## po-18
Answer: Tuesday, January 13, 2009, starting at 1:01 p.m. (No. 07-1315).
Sources: federal/scotus-transcript-p1.pdf:page:1:extracted-lines:1-30

## po-19
Answer: BOD 18-02, "Securing High Value Assets" (May 7, 2018), replaced and revoked BOD 16-01 (June 9, 2016). The first action in BOD 16-01 was to name a lead point of contact for coordinating high value asset assessments with DHS, and submit their name, email and phone number within seven days.
Sources: cisa/bod-18-02.pdf:page:2:extracted-lines:1-4; cisa/bod-18-02.pdf:page:1:extracted-lines:5-37; cisa/bod-16-01.pdf:page:2:extracted-lines:1-10

## po-20
Answer: NOT DOCUMENTED. The documents don't mention ransomware or a 72-hour incident reporting law; the CISA directives cover only vulnerability remediation, high value assets, email/web security and disclosure policies.
Sources: searched the whole corpus; nothing relevant found

## po-21
Answer: NOT DOCUMENTED. Neither SolarWinds nor Log4j appears in the documents. The only related case is BOD 17-01, which orders removal of Kaspersky-branded products.
Sources: cisa/bod-17-01.pdf:page:2:extracted-lines:20-50

## po-22
Answer: NOT DOCUMENTED. The documents don't mention post-quantum cryptography; the only algorithms listed are hash types in the NIST election logging spec (MD6, SHA-256, SHA-512).
Sources: nist/nist-1500-101-election-event-logging.pdf:page:28:extracted-lines:1-12

## po-23
Answer: NOT DOCUMENTED. The proposed AD gives only the U.S. count, 73 airplanes of U.S. registry, and says it applies to Boeing 737-8 and 737-9 airplanes identified in Service Bulletin 737-31-1860.
Sources: federal/federal-register-2020-17221.pdf:page:5:extracted-lines:193-207; federal/federal-register-2020-17221.pdf:page:6:extracted-lines:115-196

## po-24
Answer: NOT DOCUMENTED. The documents give no payment amount. BOD 20-01 says agencies should consider stating that reporters will not be paid and give up any claim to compensation by submitting, though they may link to a separate bug bounty program that pays.
Sources: cisa/bod-20-01.pdf:page:5:extracted-lines:1-32; office/cisa-bod-20-01-vdp-template.docx:extracted-lines:48-53