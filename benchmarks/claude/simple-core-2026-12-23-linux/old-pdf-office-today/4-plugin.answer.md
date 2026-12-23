I've gathered all the evidence I need; the answers are below.

## po-01
Answer: Agencies must set a DMARC policy of "reject" for all second-level domains and mail-sending hosts within one year after the directive (BOD 18-01) is issued. The earlier deadline is 90 days after issuance. By then, every second-level agency domain needs valid SPF/DMARC records with at least a DMARC policy of "p=none", plus at least one address set to receive aggregate and/or failure reports.
Sources: cisa/bod-18-01.pdf:page:3:extracted-lines:1-24

## po-02
Answer: BOD 15-01 required critical vulnerabilities on Internet-facing systems to be fixed within 30 days of the weekly Cyber Hygiene report being issued. BOD 19-02, which replaces BOD 15-01, shortens this to 15 calendar days from initial detection. High vulnerabilities must be fixed within 30 calendar days of initial detection. If a deadline is missed, CISA sends a remediation plan, and the agency must return it completed within three working days.
Sources: cisa/bod-19-02.pdf:page:2:ocr-lines:1-23; cisa/bod-19-02.pdf:page:3:extracted-lines:1-15

## po-03
Answer: Removing and ending use of all Kaspersky-branded products begins 90 calendar days after the directive (BOD 17-01) is issued, unless DHS directs otherwise. After that, agencies send DHS a status report every 30 days until removal is complete. Within the first 30 calendar days, agencies must identify Kaspersky products on all federal information systems and send DHS a report with:
1. A list of the Kaspersky products found, or a statement that none were found.
2. The number of endpoints affected by each product.
3. The methods used to find them.

A detailed plan of action is due within 60 days.
Sources: cisa/bod-17-01.pdf:page:2:extracted-lines:20-50; cisa/bod-17-01.pdf:page:3:extracted-lines:1-20

## po-04
Answer: Within seven days of the directive (BOD 16-01) being issued, the agency must send the name, email address(es) and phone number of its lead point of contact for high value asset assessments. Naming at least one backup contact is encouraged, and the contact should hold appropriate clearances. High-priority vulnerabilities in the final assessment report must be mitigated within 30 days of receiving it, or the agency must determine within that time that mitigation is not feasible. A status report is also due within 30 days, with updates every 30 days after that.
Sources: cisa/bod-16-01.pdf:page:2:extracted-lines:1-40

## po-05
Answer: The policy must be published within 180 calendar days after BOD 20-01 is issued. All internet-accessible systems or services must be in scope 2 years after issuance. After publication, any newly launched internet-accessible system or service must also be included in scope.
Sources: cisa/bod-20-01.pdf:page:4:extracted-lines:14-18; cisa/bod-20-01.pdf:page:6:extracted-lines:1-2; cisa/bod-20-01.pdf:page:5:extracted-lines:23-27

## po-06
Answer: The sample policy does not authorize:
- Network denial-of-service tests (DoS or DDoS), or any other test that impairs access to or damages a system or data.
- Physical testing (for example office access, open doors, tailgating).
- Social engineering (for example phishing, vishing), or any other non-technical vulnerability testing.
Sources: office/cisa-bod-20-01-vdp-template.docx:48-53

## po-07
Answer: No to both. The policy must not require reporters to submit personally identifiable information, so anonymous reports must be allowed, although the agency may ask for contact information on a voluntary basis. It also must not limit testing to "vetted" registered parties or U.S. citizens; the policy must authorize the general public.
Sources: cisa/bod-20-01.pdf:page:5:extracted-lines:1-32; office/cisa-bod-20-01-vdp-template.docx:92

## po-08
Answer: 2,236,457 checks in total in November 2015.
Sources: federal/nics-background-checks-2015-11.pdf:page:1:extracted-lines:1-71 (Totals row)

## po-09
Answer: Texas had 146,982 checks in total, of which 21,550 were permit checks.
Sources: federal/nics-background-checks-2015-11.pdf:page:1:extracted-lines:1-63 (Texas row)

## po-10
Answer: The FAA must receive comments by September 21, 2020.
Sources: federal/federal-register-2020-17221.pdf:page:6:extracted-lines:134-137

## po-11
Answer: 73 airplanes of U.S. registry (Boeing Model 737-8 and 737-9).
Sources: federal/federal-register-2020-17221.pdf:page:5:extracted-lines:195-207; federal/federal-register-2020-17221.pdf:page:6:extracted-lines:148-152

## po-12
Answer: Up to 79 work-hours at $85 per hour, which is up to $6,715 in labor. With parts (up to $3,790), the cost is up to $10,505 per airplane and up to $766,865 for U.S. operators.
Sources: federal/federal-register-2020-17221.pdf:page:6:extracted-lines:7-13; federal/federal-register-2020-17221.pdf:page:2:extracted-lines:211-215

## po-13
Answer: XML and JSON schemas, both generated from the UML model for election event logging.
Sources: nist/nist-1500-101-election-event-logging.pdf:page:9:extracted-lines:3-16

## po-14
Answer: The risk of each potential problem is its estimated likelihood multiplied by its estimated impact. The risk of the whole data action is the sum of those per-problem risks. In the example, the three problems for "Collection from the Social Media Site" score 161, 50 and 168, for a total of 379.
Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-22

## po-15
Answer: A summary issue that reduces concerns rather than raising them should be scored 0. Likelihood is rated from 1 to 10, with 10 being most problematic. Organizations may use any scale they prefer, as long as they use the same one throughout the process.
Sources: office/worksheet-3-prioritizing-risk.xlsx:Likelihood!rows:1-12

## po-16
Answer: For "Collection from the Social Media Site", the example proposes three requirements:
1. Configure the API to retrieve information more selectively: pull only full name and email, with the option to pull the profile photograph later if future-proofing needs it.
2. Inform users of the collection.
3. Delete unneeded information after collection.

The considerations column says option 1 greatly reduces collection and could lower the risk of dignity loss, loss of autonomy and loss of trust. The catch is that the social media site may refuse to reconfigure its API.
Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:1-14

## po-17
Answer: No. Standing trustees are encouraged to follow the Practice Tips, but these are not mandatory.
Sources: office/ust-handbook-chapter1.docx:9

## po-18
Answer: Tuesday, January 13, 2009, at 1:01 p.m. (No. 07-1315).
Sources: federal/scotus-transcript-p1.pdf:page:1:extracted-lines:1-30

## po-19
Answer: BOD 18-02, "Securing High Value Assets", replaced and revoked BOD 16-01 (June 9, 2016). The first action in BOD 16-01 was to name a lead point of contact to coordinate high value asset assessments with DHS, and to send that person's name, email and phone number within seven days. Naming a backup contact was encouraged.
Sources: cisa/bod-18-02.pdf:page:2:extracted-lines:1-4; cisa/bod-16-01.pdf:page:2:extracted-lines:1-10

## po-20
Answer: NOT DOCUMENTED. Searches found no guidance on ransomware or on a 72-hour incident reporting law; the corpus covers other matters, such as scanning, email/web security and high value asset directives.
Sources: cisa/bod-15-01.pdf, cisa/bod-19-02.pdf, federal/federal-register-2020-17221.pdf (search results checked)

## po-21
Answer: NOT DOCUMENTED. Neither SolarWinds nor Log4j appears in the documents; the closest material is BOD 19-02's general requirement to fix critical vulnerabilities within 15 days and high ones within 30 days.
Sources: cisa/bod-19-02.pdf:page:1:extracted-lines:39-47; cisa/bod-15-01.pdf:page:2

## po-22
Answer: NOT DOCUMENTED. No document covers post-quantum cryptography; the only algorithm list found is the hash types (MD6, SHA-256, SHA-512, other) in the NIST election logging specification.
Sources: nist/nist-1500-101-election-event-logging.pdf:page:28:extracted-lines:1-12

## po-23
Answer: NOT DOCUMENTED. The proposed directive gives only the U.S. figure (73 airplanes of U.S. registry, Model 737-8 and 737-9) and no worldwide count.
Sources: federal/federal-register-2020-17221.pdf:page:5:extracted-lines:195-207; federal/federal-register-2020-17221.pdf:page:6:extracted-lines:148-152

## po-24
Answer: NOT DOCUMENTED (no amount is given). The sample policy offers no payment: it suggests a statement that reporters have no expectation of payment and waive any future pay claims. The directive says agencies should consider stating that reporters will not be paid, and may link to a separate bug bounty program if one exists.
Sources: office/cisa-bod-20-01-vdp-template.docx:80-84,104; cisa/bod-20-01.pdf:page:5:extracted-lines:1-32