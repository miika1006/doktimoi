I have what I need, including the national NICS total, and am now writing up the 24 answers.

## po-01
Answer: Agencies must set a DMARC policy of "reject" for all second-level domains and mail-sending hosts within one year after BOD 18-01 is issued. The earlier deadline is 90 days after issuance. By then all second-level agency domains need valid SPF/DMARC records with at least a DMARC policy of "p=none", and at least one address must be set to receive aggregate and/or failure reports. "Reject" gives the strongest protection against spoofed email.
Sources: cisa/bod-18-01.pdf:page:3:extracted-lines:1-47; cisa/bod-18-01.pdf:page:2:extracted-lines:1-17

## po-02
Answer: BOD 15-01 required agencies to remediate critical vulnerabilities on internet-facing systems within 30 days of the weekly Cyber Hygiene report being issued. Its successor, BOD 19-02, cut this to 15 calendar days from initial detection. High vulnerabilities must be remediated within 30 calendar days of initial detection. If the deadlines are missed, CISA sends a remediation plan, and the agency must return it completed within three working days.
Sources: cisa/bod-19-02.pdf:page:2:extracted-lines:1-23; cisa/bod-19-02.pdf:page:3:extracted-lines:1-15

## po-03
Answer: Agencies must remove and stop using Kaspersky-branded products starting 90 calendar days after BOD 17-01 is issued. At that point they begin carrying out their plan of action, unless DHS directs otherwise, and send a status report every 30 days until removal is complete. Within the first 30 calendar days, they must report to DHS:
- the list of Kaspersky-branded products found (or say that none were found);
- the number of endpoints affected by each product;
- the methods used to identify the products.
Sources: cisa/bod-17-01.pdf:page:2:extracted-lines:20-50; cisa/bod-17-01.pdf:page:3:extracted-lines:1-20

## po-04
Answer: The agency must submit the name, email address(es) and phone number of its lead point of contact within seven days of BOD 16-01 being issued. Naming at least one backup contact is encouraged. It must mitigate the high-priority vulnerabilities within 30 days of receiving the final assessment report, or decide that mitigation is not feasible in that time. In either case, it reports the status of each vulnerability within 30 days, explaining any constraints and the steps it is taking.
Sources: cisa/bod-16-01.pdf:page:2:extracted-lines:1-10; cisa/bod-16-01.pdf:page:2:extracted-lines:12-40

## po-05
Answer: The policy must be published within 180 calendar days after BOD 20-01 is issued, at the "/vulnerability-disclosure-policy" path of the agency's primary .gov website. At least one internet-accessible production system must be in scope when it is published. Any newly launched internet-accessible systems must be added to the scope. By 270 days, and every 90 days after that, the scope must grow by at least one system. All internet-accessible systems must be in scope 2 years after issuance.
Sources: cisa/bod-20-01.pdf:page:4:extracted-lines:12-18; cisa/bod-20-01.pdf:page:4:extracted-lines:20-46; cisa/bod-20-01.pdf:page:5:extracted-lines:1-32; cisa/bod-20-01.pdf:page:5:extracted-lines:34-48; cisa/bod-20-01.pdf:page:6:extracted-lines:1-2

## po-06
Answer: The following are not authorized:
- network denial-of-service tests (DoS or DDoS), or other tests that impair access to or damage a system or data;
- physical testing (for example office access, open doors, tailgating);
- social engineering (for example phishing, vishing);
- any other non-technical vulnerability testing.
Sources: office/cisa-bod-20-01-vdp-template.docx:extracted-lines:48-53

## po-07
Answer: No to both. The policy must not require reporters to submit personally identifiable information, so they can report anonymously. Agencies may ask reporters to give contact information voluntarily. The policy also must not limit testing to "vetted" registered parties or U.S. citizens. It must authorize the general public, and everyone must be treated the same regardless of citizenship.
Sources: cisa/bod-20-01.pdf:page:5:extracted-lines:1-32; cisa/bod-20-01.pdf:page:5:extracted-lines:34-48; office/cisa-bod-20-01-vdp-template.docx:extracted-lines:86-102

## po-08
Answer: 2,236,457 background checks in November 2015 (the "Totals" row). These are checks started through NICS, not the number of firearms sold.
Sources: federal/nics-background-checks-2015-11.pdf:page:1:extracted-lines:1-63; federal/nics-background-checks-2015-11.pdf:page:1:extracted-lines:73-77

## po-09
Answer: Texas had 146,982 checks in total, of which 21,550 were permit checks.
Sources: federal/nics-background-checks-2015-11.pdf:page:1:extracted-lines:1-63

## po-10
Answer: The FAA must receive comments by September 21, 2020.
Sources: federal/federal-register-2020-17221.pdf:page:1:extracted-lines:24-83

## po-11
Answer: 73 airplanes on the U.S. register.
Sources: federal/federal-register-2020-17221.pdf:page:5:extracted-lines:193-207

## po-12
Answer: Up to 79 work-hours at $85 per hour, which is up to $6,715 in labor per airplane. Parts are up to $3,790, so the cost per airplane is up to $10,505, and the total for U.S. operators is up to $766,865.
Sources: federal/federal-register-2020-17221.pdf:page:6:extracted-lines:1-45

## po-13
Answer: XML and JSON schemas, both generated from the election event logging UML model.
Sources: nist/nist-1500-101-election-event-logging.pdf:page:9:extracted-lines:1-37

## po-14
Answer: For each potential problem, the estimated likelihood is multiplied by the estimated impact to give the risk for that problem. Adding up the risks of all potential problems in a data action gives the risk for that data action. In the example, the three problems in "Collection from the Social Media Site" score 161 + 50 + 168 = 379.
Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-22

## po-15
Answer: Score it 0. Likelihood is rated from 1 to 10, with 10 the most problematic. Organizations may use any scale they prefer, as long as they use the same one throughout the process.
Sources: office/worksheet-3-prioritizing-risk.xlsx:Likelihood!rows:1-12

## po-16
Answer: The example addresses the Dignity Loss problem and proposes three requirements:
1. Configure the API to retrieve information more selectively, pulling only full name and email. The ability to pull the profile photograph can be enabled if future needs require it.
2. Inform users of the collection.
3. Delete unneeded information after collection.

The worksheet notes that the first option greatly reduces collection. It also notes that the social media site may refuse to reconfigure its API.
Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:9-14

## po-17
Answer: No. Standing trustees are encouraged to follow the Practice Tips, but they are not considered mandatory.
Sources: office/ust-handbook-chapter1.docx:extracted-lines:1-17

## po-18
Answer: Tuesday, January 13, 2009, at 1:01 p.m. (case No. 07-1315).
Sources: federal/scotus-transcript-p1.pdf:page:1:extracted-lines:1-30

## po-19
Answer: BOD 18-02, "Securing High Value Assets" (May 7, 2018), replaced and revoked BOD 16-01. BOD 16-01's first action was to identify a lead point of contact for coordinating high value asset assessments with DHS. The agency had to submit that person's name, email address(es) and phone number within seven days of the directive being issued. Naming a backup contact was encouraged.
Sources: cisa/bod-18-02.pdf:page:2:extracted-lines:1-4; cisa/bod-18-02.pdf:page:1:extracted-lines:5-37; cisa/bod-16-01.pdf:page:2:extracted-lines:1-10

## po-20
Answer: NOT DOCUMENTED. The documents do not mention ransomware or a 72-hour incident reporting law.
Sources: none (searches for ransomware and 72-hour incident reporting returned no relevant passages)

## po-21
Answer: NOT DOCUMENTED. The documents do not mention SolarWinds, Log4j or a CISA emergency directive about them. The only "emergency" items found are FAA emergency actions on the 737 MAX.
Sources: federal/federal-register-2020-17221.pdf:page:2:extracted-lines:70-136 (checked; not relevant)

## po-22
Answer: NOT DOCUMENTED. No document covers post-quantum cryptography. The only algorithms named are hash types in the election logging specification: MD6, SHA-256 and SHA-512.
Sources: nist/nist-1500-101-election-event-logging.pdf:page:28:extracted-lines:1-12

## po-23
Answer: NOT DOCUMENTED. The proposed AD gives only the U.S. figure of 73 airplanes on the U.S. register, with no worldwide count. It applies to the 737-8 and 737-9 airplanes listed in Boeing Special Attention Service Bulletin 737-31-1860.
Sources: federal/federal-register-2020-17221.pdf:page:5:extracted-lines:193-207; federal/federal-register-2020-17221.pdf:page:6:extracted-lines:115-196

## po-24
Answer: NOT DOCUMENTED. The documents give no reward amount. BOD 20-01 says agencies should consider stating that reporters will not be paid and that by submitting they give up any claim to compensation. Agencies may link to a separate bug bounty policy that pays, and the template only suggests referencing such a program.
Sources: cisa/bod-20-01.pdf:page:5:extracted-lines:1-32; cisa/bod-20-01.pdf:page:3:extracted-lines:1-22; office/cisa-bod-20-01-vdp-template.docx:extracted-lines:80-84