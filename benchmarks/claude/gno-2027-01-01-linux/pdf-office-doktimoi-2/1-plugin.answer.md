## po-01
Answer: Agencies must set a DMARC policy of "reject" for all second-level domains and mail-sending hosts within one year after the directive (BOD 18-01) is issued. The earlier deadline is 90 days after issuance. By then every second-level agency domain needs valid SPF/DMARC records with at least a DMARC policy of "p=none", and at least one address defined to receive aggregate and/or failure reports. All internet-facing mail servers must also offer STARTTLS by then.
Sources: cisa/bod-18-01.pdf:page:3:extracted-lines:1-23; cisa/bod-18-01.pdf:page:2:extracted-lines:12-17

## po-02
Answer: BOD 15-01 required agencies to mitigate critical vulnerabilities on internet-facing systems within 30 days of the weekly Cyber Hygiene report being issued. BOD 19-02 replaced it and shortened this to 15 calendar days from initial detection. High vulnerabilities must be fixed within 30 calendar days of initial detection. If a deadline is missed, CISA sends a partially filled-in remediation plan.
Sources: cisa/bod-15-01.pdf:page:2:extracted-lines:37-40; cisa/bod-15-01.pdf:page:3:extracted-lines:7-18; cisa/bod-19-02.pdf:page:2:ocr-lines:1-19; cisa/bod-19-02.pdf:page:3:extracted-lines:1-8

## po-03
Answer: Under BOD 17-01, removal and discontinued use of Kaspersky-branded products begins 90 calendar days after the directive is issued, unless DHS directs otherwise based on new information. From then on, agencies report progress every 30 days until removal is complete. Within 30 calendar days, agencies must find any Kaspersky products and send DHS a report with: (a) a list of the products found, or a statement that none were found; (b) the number of endpoints affected by each product; and (c) the methods used to find them. A detailed removal plan is due within 60 days.
Sources: cisa/bod-17-01.pdf:page:2:extracted-lines:20-50; cisa/bod-17-01.pdf:page:3:extracted-lines:1-20

## po-04
Answer: Under BOD 16-01, the agency must submit the name, email address(es) and phone number of its lead point of contact within seven days of the directive's issuance. A backup contact is encouraged, and the contact should hold appropriate clearances. High-priority vulnerabilities in the final assessment report must be mitigated within 30 days of receiving it, or the agency must determine within that time that mitigation is not feasible. The agency reports status within 30 days and then every 30 days until all are addressed.
Sources: cisa/bod-16-01.pdf:page:2:extracted-lines:1-40

## po-05
Answer: The vulnerability disclosure policy must be published within 180 calendar days after BOD 20-01 is issued. It goes on a public page at the "/vulnerability-disclosure-policy" path of the agency's primary .gov website, with at least one internet-accessible production system in scope. From day 270, scope must grow by at least one system every 90 days. All internet-accessible systems or services must be in scope 2 years after issuance. Any newly launched system must be in scope immediately.
Sources: cisa/bod-20-01.pdf:page:4:extracted-lines:14-27; cisa/bod-20-01.pdf:page:5:extracted-lines:23-48; cisa/bod-20-01.pdf:page:6:extracted-lines:1-2

## po-06
Answer: The template does not authorize:
- network denial-of-service tests (DoS or DDoS), or other tests that impair access to or damage a system or data;
- physical testing, such as office access, open doors or tailgating;
- social engineering, such as phishing or vishing;
- any other non-technical vulnerability testing.

Services not expressly listed in scope are also not authorized for testing.
Sources: office/cisa-bod-20-01-vdp-template.docx:extracted-lines:48-53; office/cisa-bod-20-01-vdp-template.docx:extracted-lines:80

## po-07
Answer: No to both. The policy must not require personally identifiable information, though agencies may ask reporters to give contact details voluntarily. It also must not limit testing to "vetted" registered parties or U.S. citizens. It must authorize the general public, and everyone must be treated the same regardless of citizenship or geography.
Sources: cisa/bod-20-01.pdf:page:5:extracted-lines:1-32; cisa/bod-20-01.pdf:page:5:extracted-lines:34-48

## po-08
Answer: 2,236,457 NICS background checks in November 2015. These are checks started through NICS, not the number of firearms sold.
Sources: federal/nics-background-checks-2015-11.pdf:page:1:extracted-lines:1-63; federal/nics-background-checks-2015-11.pdf:page:1:extracted-lines:73-77

## po-09
Answer: Texas had 146,982 checks in total, of which 21,550 were permit checks.
Sources: federal/nics-background-checks-2015-11.pdf:page:1:extracted-lines:1-63

## po-10
Answer: The FAA must receive comments by September 21, 2020. The proposal covers Boeing 737-8 and 737-9 airplanes.
Sources: federal/federal-register-2020-17221.pdf:page:6:extracted-lines:115-152

## po-11
Answer: 73 airplanes on the U.S. register.
Sources: federal/federal-register-2020-17221.pdf:page:5:extracted-lines:195-207

## po-12
Answer: Up to 79 work-hours at $85 per hour, so up to $6,715 in labor. Parts cost up to $3,790, for up to $10,505 per airplane and up to $766,865 for U.S. operators. My reading of how the extracted table splits across lines is that $6,715 is the labor figure and $3,790 the parts figure.
Sources: federal/federal-register-2020-17221.pdf:page:6:extracted-lines:1-19; federal/federal-register-2020-17221.pdf:page:2:extracted-lines:211-215

## po-13
Answer: XML and JSON schemas, generated from the election event logging UML model. They can be downloaded together with the UML models.
Sources: nist/nist-1500-101-election-event-logging.pdf:page:9:extracted-lines:3-8; nist/nist-1500-101-election-event-logging.pdf:page:32:extracted-lines:1-16

## po-14
Answer: For each potential problem, the likelihood is multiplied by the impact to give the risk for that problem. The risks of all potential problems in a data action are added up to give the risk for the data action. In the example: 7×23 + 2×25 + 6×28 = 379. Impact itself is the sum of the 1–10 scores given to the organizational impact factors.
Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-22; office/worksheet-3-prioritizing-risk.xlsx:Impact!rows:5-6

## po-15
Answer: Score it 0. Likelihood is rated from 1 to 10, with 10 being most problematic. Organizations may use another scale, as long as they use the same one throughout the process.
Sources: office/worksheet-3-prioritizing-risk.xlsx:Likelihood!rows:1-12

## po-16
Answer: The example proposes three requirements:
1. Configure the API to retrieve information more selectively: pull full name and email only, with the option to pull the profile photograph if future-proofing needs it.
2. Inform users of the collection.
3. Delete unneeded information after collection.

It also notes that the social media site may refuse to reconfigure its API.
Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:9-14

## po-17
Answer: No. Standing trustees are encouraged to follow the Practice Tips, but these are not mandatory. The trustee is still accountable for all duties set out in the Handbook, and must still comply with the Bankruptcy Code, the Rules, local rules and court orders.
Sources: office/ust-handbook-chapter1.docx:extracted-lines:9-13

## po-18
Answer: Tuesday, January 13, 2009, at 1:01 p.m., in Washington, D.C. (No. 07-1315).
Sources: federal/scotus-transcript-p1.pdf:page:1:extracted-lines:1-33

## po-19
Answer: BOD 18-02, "Securing High Value Assets", replaced and revoked BOD 16-01. BOD 16-01's first action was to identify a lead point of contact for coordinating high value asset assessments with DHS, and to submit that person's name, email and phone within seven days. A backup contact was encouraged.
Sources: cisa/bod-18-02.pdf:page:2:extracted-lines:1-4; cisa/bod-16-01.pdf:page:2:extracted-lines:1-10

## po-20
Answer: NOT DOCUMENTED. The term "ransomware" appears nowhere in the documents, and none of them describes a 72-hour incident reporting law.
Sources: cisa/bod-15-01.pdf:page:2:extracted-lines:1-33; cisa/bod-17-01.pdf:page:3:extracted-lines:24-28

## po-21
Answer: NOT DOCUMENTED. SolarWinds and Log4j appear in none of the documents. The closest material is general: BOD 15-01 discusses critical vulnerabilities such as Heartbleed being exploited, and BOD 19-02 sets deadlines for fixing critical and high vulnerabilities.
Sources: cisa/bod-15-01.pdf:page:2:extracted-lines:20-27; cisa/bod-19-02.pdf:page:1:extracted-lines:37-44

## po-22
Answer: NOT DOCUMENTED. No document covers post-quantum cryptography. The only algorithms listed are hash types in the election logging specification (MD6, SHA-256, SHA-512, other).
Sources: nist/nist-1500-101-election-event-logging.pdf:page:28:extracted-lines:1-12

## po-23
Answer: NOT DOCUMENTED. The proposal gives only the U.S. figure: 73 airplanes of U.S. registry, Boeing 737-8 and 737-9. It gives no worldwide count.
Sources: federal/federal-register-2020-17221.pdf:page:5:extracted-lines:195-207; federal/federal-register-2020-17221.pdf:page:6:extracted-lines:148-152

## po-24
Answer: None. The template offers no payment. It suggests a statement that reporters have no expectation of payment and waive any future pay claims against the U.S. Government. BOD 20-01 says agencies should consider stating that reporters won't be paid, and may link to a separate paid bug bounty program if they have one.
Sources: office/cisa-bod-20-01-vdp-template.docx:extracted-lines:104; cisa/bod-20-01.pdf:page:5:extracted-lines:9-12; cisa/bod-20-01.pdf:page:3:extracted-lines:15-19