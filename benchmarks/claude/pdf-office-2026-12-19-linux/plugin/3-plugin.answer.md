I found answers for 20 of the 24 questions. Four topics are not in the documents: ransomware under the 72-hour law, SolarWinds/Log4j, post-quantum algorithms and the worldwide Boeing count. Most of the CISA directives are scanned PDFs read through OCR (text recognition), so exact wording may differ slightly from the originals.

## po-01
Answer: Within one year after BOD 18-01 is issued, agencies must set a DMARC policy of "reject" for all second-level domains and mail-sending hosts. The earlier deadline is 90 days after issuance. By then all second-level agency domains need valid SPF/DMARC records with at least a DMARC policy of "p=none", plus at least one address named to receive aggregate and/or failure reports.
Sources: cisa/bod-18-01.pdf:page:3:extracted-lines:1-47; cisa/bod-18-01.pdf:page:2:extracted-lines:1-17

## po-02
Answer: BOD 15-01 (issued May 21, 2015) required critical vulnerabilities on internet-facing systems to be fixed within 30 days of the weekly Cyber Hygiene report being issued. BOD 19-02 replaced it and shortened this to 15 calendar days from initial detection. High vulnerabilities must be fixed within 30 calendar days of initial detection. If either deadline is missed, CISA sends a remediation plan that the agency must complete and return within 3 working days.
Sources: cisa/bod-19-02.pdf:page:2:extracted-lines:1-23; cisa/bod-19-02.pdf:page:2:ocr-lines:1-23; cisa/bod-19-02.pdf:page:3:extracted-lines:1-15

## po-03
Answer: At 90 calendar days after BOD 17-01 is issued, agencies must start carrying out their plan to remove Kaspersky products, unless DHS directs otherwise based on new information. They then report progress every 30 days until removal and discontinued use are complete. Within the first 30 calendar days, agencies must find any Kaspersky-branded products on their federal information systems and send DHS a report. The report lists the products found (or states that none were found), the number of endpoints affected by each product, and the methods used to find them.
Sources: cisa/bod-17-01.pdf:page:2:extracted-lines:20-50; cisa/bod-17-01.pdf:page:3:extracted-lines:1-20

## po-04
Answer: Within seven days of BOD 16-01 being issued, an agency must send DHS the name, email address and phone number of its lead point of contact for high value asset assessments. Naming a backup contact is encouraged, and the contact should hold appropriate clearances. High-priority vulnerabilities must be mitigated within 30 days of receiving the final assessment report, or the agency must determine that this is not feasible in that time. Status reports are due within 30 days, then every 30 days until all are addressed.
Sources: cisa/bod-16-01.pdf:page:2:extracted-lines:1-10; cisa/bod-16-01.pdf:page:2:extracted-lines:12-40

## po-05
Answer: The policy must be published within 180 calendar days after BOD 20-01 is issued. It goes at the "/vulnerability-disclosure-policy" path of the agency's primary .gov site, and at least one internet-accessible production system must be in scope when it is published. From 270 days, the scope must grow by at least one system every 90 days. All internet-accessible systems or services must be in scope 2 years after issuance. Any newly launched internet-accessible system must be included as soon as it launches.
Sources: cisa/bod-20-01.pdf:page:4:extracted-lines:12-18; cisa/bod-20-01.pdf:page:4:extracted-lines:20-46; cisa/bod-20-01.pdf:page:5:extracted-lines:1-32; cisa/bod-20-01.pdf:page:5:extracted-lines:34-48; cisa/bod-20-01.pdf:page:6:extracted-lines:1-2

## po-06
Answer: The sample policy does not authorize:
- network denial-of-service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data;
- physical testing, such as office access, open doors or tailgating;
- social engineering, such as phishing or vishing;
- any other non-technical vulnerability testing.
Sources: office/cisa-bod-20-01-vdp-template.docx:48-53

## po-07
Answer: No to both. The policy must not require personally identifiable information, so reporters must be able to report anonymously, though the agency may ask them to give contact details voluntarily. It also must not limit testing to "vetted" registered parties or U.S. citizens. It must authorize the general public, and everyone must be treated the same regardless of citizenship, geography or occupation.
Sources: cisa/bod-20-01.pdf:page:5:extracted-lines:1-32; cisa/bod-20-01.pdf:page:5:extracted-lines:34-48; office/cisa-bod-20-01-vdp-template.docx:86-102

## po-08
Answer: 2,236,457 checks in total in November 2015.
Sources: federal/nics-background-checks-2015-11.pdf:page:1:extracted-lines:1-63

## po-09
Answer: Texas had 146,982 checks in total, of which 21,550 were permit checks.
Sources: federal/nics-background-checks-2015-11.pdf:page:1:extracted-lines:1-63

## po-10
Answer: The FAA must receive comments by September 21, 2020.
Sources: federal/federal-register-2020-17221.pdf:page:1:extracted-lines:24-83

## po-11
Answer: 73 airplanes of U.S. registry.
Sources: federal/federal-register-2020-17221.pdf:page:5:extracted-lines:193-207

## po-12
Answer: Up to 79 work-hours at $85 per hour, so up to $6,715 in labor. Parts are up to $3,790, making up to $10,505 per airplane and up to $766,865 for U.S. operators.
Sources: federal/federal-register-2020-17221.pdf:page:6:extracted-lines:1-45

## po-13
Answer: XML and JSON schemas, which were derived from the UML models. They are available alongside the specification and the UML models from the NIST GitHub repository (usnistgov/ElectionEventLogging) and vote.nist.gov.
Sources: nist/nist-1500-101-election-event-logging.pdf:page:32:extracted-lines:1-16; nist/nist-1500-101-election-event-logging.pdf:page:17:extracted-lines:1-37

## po-14
Answer: For each potential problem, the estimated likelihood is multiplied by its estimated impact to give the risk per potential problem. The risk per data action is the sum of those risks across all its potential problems. In the example, 161 + 50 + 168 = 379.
Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-22

## po-15
Answer: Score it 0. Likelihood is rated on a scale from 1 to 10, with 10 the most problematic. Organizations may use any scale they prefer, as long as they use the same scale throughout the process.
Sources: office/worksheet-3-prioritizing-risk.xlsx:Likelihood!rows:1-12

## po-16
Answer: The example proposes three requirements:
1. Configure the API to retrieve information more selectively: pull only full name and email, with the option to pull the profile photograph if future-proofing requires it.
2. Inform users of the collection.
3. Delete unneeded information after collection.

The worksheet's own considerations say option 1 significantly reduces collection and could lower risk across the system, but the social media site may refuse to reconfigure its API.
Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:9-14

## po-17
Answer: No. Standing trustees are encouraged to follow the Practice Tips, but these are not mandatory. They must still comply with all duties under the Bankruptcy Code and Rules, local rules and court orders.
Sources: office/ust-handbook-chapter1.docx:1-17

## po-18
Answer: Tuesday, January 13, 2009, at 1:01 p.m.
Sources: federal/scotus-transcript-p1.pdf:page:1:extracted-lines:1-30

## po-19
Answer: BOD 18-02 (Securing High Value Assets) replaced and revoked BOD 16-01, which dated from June 9, 2016. The first action BOD 16-01 asked for was to name a lead point of contact to coordinate high value asset assessments with DHS. The agency had to send that person's name, email and phone number within seven days of issuance, and a backup contact was encouraged.
Sources: cisa/bod-18-02.pdf:page:2:extracted-lines:1-4; cisa/bod-16-01.pdf:page:2:extracted-lines:1-10

## po-20
Answer: NOT DOCUMENTED. Searches for ransomware and a 72-hour incident reporting law found nothing; the documents never mention ransomware, and the only 72/hours hits are in an unrelated Federal Register notice.
Sources: cisa/bod-15-01.pdf, cisa/bod-19-02.pdf, federal/federal-register-2020-17221.pdf (searched)

## po-21
Answer: NOT DOCUMENTED. Neither SolarWinds nor Log4j appears anywhere in the documents; the closest material is BOD 15-01's general note that critical vulnerabilities (such as Heartbleed) should be addressed immediately.
Sources: cisa/bod-15-01.pdf:page:2:extracted-lines:1-33; federal/federal-register-2020-17221.pdf (searched)

## po-22
Answer: NOT DOCUMENTED. Post-quantum cryptography does not appear in the documents; the only algorithm list is the election logging spec's hash types (MD6, SHA-256, SHA-512).
Sources: nist/nist-1500-101-election-event-logging.pdf:page:28:extracted-lines:1-12

## po-23
Answer: NOT DOCUMENTED. The proposed airworthiness directive gives only the U.S. figure (73 airplanes of U.S. registry), not a worldwide count.
Sources: federal/federal-register-2020-17221.pdf:page:5:extracted-lines:193-207; federal/federal-register-2020-17221.pdf:page:2:extracted-lines:70-136

## po-24
Answer: None. The sample policy offers no payment and suggests a statement that reporters have no expectation of payment and waive any future pay claims against the U.S. Government. BOD 20-01 says agencies may link to a separate bug bounty program that pays, but it does not require one.
Sources: office/cisa-bod-20-01-vdp-template.docx:104; office/cisa-bod-20-01-vdp-template.docx:80-84; cisa/bod-20-01.pdf:page:5:extracted-lines:1-32; cisa/bod-20-01.pdf:page:3:extracted-lines:1-22