I found answers for 19 of the 24 questions. The other five (po-20 to po-24) aren't covered by the documents. Some of the source PDFs were partly OCR'd, but every number I quote below comes from the extracted text, and where both versions exist they agree.

## po-01
Answer: Agencies must set a DMARC policy of "reject" for all second-level domains and mail-sending hosts within one year after the directive (BOD 18-01) is issued. The earlier deadline is 90 days after issuance. By then, all second-level agency domains must have valid SPF/DMARC records with at least a DMARC policy of "p=none", plus at least one address set to receive aggregate and/or failure reports.
Sources: cisa/bod-18-01.pdf:page:3:extracted-lines:1-24; cisa/bod-18-01.pdf:page:2:extracted-lines:12-17

## po-02
Answer: BOD 15-01 required critical vulnerabilities on internet-facing systems to be reviewed and fixed within 30 days of the weekly Cyber Hygiene report being issued. Its successor, BOD 19-02, shortened this to 15 calendar days from initial detection. High vulnerabilities must be fixed within 30 calendar days of initial detection. If a deadline is missed, CISA sends a remediation plan, and the agency must return it completed within three working days.
Sources: cisa/bod-15-01.pdf:page:2:extracted-lines:35-40; cisa/bod-19-02.pdf:page:2:ocr-lines:1-6; cisa/bod-19-02.pdf:page:3:extracted-lines:1-15

## po-03
Answer: Under BOD 17-01 (released September 13, 2017), removal and discontinued use of Kaspersky-branded products begins 90 calendar days after the directive is issued. Agencies must submit a removal plan within 60 days. Within 30 calendar days, they must report to DHS:
- a list of Kaspersky-branded products found on their systems, or tell DHS that none were found;
- the number of endpoints affected by each product;
- the methods used to find the products.
Sources: cisa/bod-17-01.pdf:page:2:extracted-lines:20-50; cisa/bod-17-01.pdf:page:1:extracted-lines:5-21

## po-04
Answer: Under BOD 16-01, the agency must submit the name, email and phone number of its lead point of contact within seven days of the directive being issued. A backup contact is encouraged, and the contact should hold appropriate clearances. High-priority vulnerabilities in the final assessment report must be mitigated within 30 days of receiving the report, or the agency must decide that this isn't feasible in that time. A status report is due within 30 days, then updates every 30 days until all are addressed.
Sources: cisa/bod-16-01.pdf:page:2:extracted-lines:1-40

## po-05
Answer: Under BOD 20-01, the policy must be published within 180 calendar days after the directive is issued. It goes at the "/vulnerability-disclosure-policy" path of the agency's primary .gov website, and at least one internet-accessible production system must be in scope. By 270 days, and every 90 days after that, at least one more system must be added. All internet-accessible systems must be in scope 2 years after issuance. Newly launched systems must be included once the policy is published.
Sources: cisa/bod-20-01.pdf:page:4:extracted-lines:12-27; cisa/bod-20-01.pdf:page:5:extracted-lines:23-37; cisa/bod-20-01.pdf:page:6:extracted-lines:1-2

## po-06
Answer: The sample policy does not authorize:
- network denial-of-service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data;
- physical testing (e.g. office access, open doors, tailgating);
- social engineering (e.g. phishing, vishing);
- any other non-technical vulnerability testing.
Sources: office/cisa-bod-20-01-vdp-template.docx:extracted-lines:48-53

## po-07
Answer: No. The policy must not require personally identifiable information, although agencies may ask reporters to give contact information voluntarily. It must not limit testing to "vetted" registered parties or U.S. citizens; it must authorize the general public, and everyone must be treated the same regardless of citizenship.
Sources: cisa/bod-20-01.pdf:page:5:extracted-lines:10-17, 38-41

## po-08
Answer: 2,236,457 checks nationwide. The document notes these are background checks initiated through NICS, not the number of firearms sold.
Sources: federal/nics-background-checks-2015-11.pdf:page:1:extracted-lines:1-65, 73-77

## po-09
Answer: Texas had 146,982 checks in total, of which 21,550 were permit checks.
Sources: federal/nics-background-checks-2015-11.pdf:page:1:extracted-lines:54-60

## po-10
Answer: The FAA must receive comments by September 21, 2020.
Sources: federal/federal-register-2020-17221.pdf:page:6:extracted-lines:115-139

## po-11
Answer: 73 airplanes of U.S. registry.
Sources: federal/federal-register-2020-17221.pdf:page:5:extracted-lines:193-203

## po-12
Answer: Up to 79 work-hours at $85 per hour, which is up to $6,715 in labor. Parts cost up to $3,790, so the total is up to $10,505 per airplane and up to $766,865 for U.S. operators.
Sources: federal/federal-register-2020-17221.pdf:page:6:extracted-lines:1-19

## po-13
Answer: XML and JSON schemas, which were generated from the election event logging UML model.
Sources: nist/nist-1500-101-election-event-logging.pdf:page:6:extracted-lines:4-11

## po-14
Answer: For each potential problem, the estimated likelihood is multiplied by the estimated impact to give the risk for that problem. The data action's risk is the sum of the risks of all its potential problems. In the example, 7×23=161, 2×25=50 and 6×28=168, which sum to 379.
Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-6; office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:8-12

## po-15
Answer: A summary issue that reduces concerns should be scored 0. Likelihood is rated from 1 to 10, with 10 the most problematic. Organizations may use any scale they prefer, as long as they use the same scale throughout.
Sources: office/worksheet-3-prioritizing-risk.xlsx:Likelihood!rows:1-12

## po-16
Answer: It proposes three requirements:
1. Configure the API to retrieve information more selectively: pull only full name and email, with the option to pull the profile photo if future-proofing requires it.
2. Inform users of the collection.
3. Delete unneeded information after collection.
Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:9-9

## po-17
Answer: No. Standing trustees are encouraged to follow the Practice Tips, but they are not mandatory.
Sources: office/ust-handbook-chapter1.docx:extracted-lines:9-9

## po-18
Answer: Tuesday, January 13, 2009, at 1:01 p.m. (No. 07-1315).
Sources: federal/scotus-transcript-p1.pdf:page:1:extracted-lines:3-28

## po-19
Answer: BOD 18-02 (Securing High Value Assets) replaced and revoked BOD 16-01 of June 9, 2016. BOD 16-01's first action was to name a lead point of contact for coordinating high value asset assessments with DHS, and to submit that person's name, email and phone number within seven days. A backup contact was encouraged.
Sources: cisa/bod-18-02.pdf:page:2:extracted-lines:1-4; cisa/bod-16-01.pdf:page:2:extracted-lines:1-10

## po-20
Answer: NOT DOCUMENTED. The documents don't mention ransomware or a 72-hour incident reporting law; the closest material is BOD 15-01's general discussion of incidents caused by known vulnerabilities.
Sources: cisa/bod-15-01.pdf:page:2:extracted-lines:20-26; cisa/bod-20-01.pdf

## po-21
Answer: NOT DOCUMENTED. Neither SolarWinds nor Log4j appears in the documents; the directives cover only vulnerability scanning and remediation, high value assets, email and web security, Kaspersky products and disclosure policies.
Sources: cisa/bod-15-01.pdf; cisa/bod-19-02.pdf; cisa/bod-18-01.pdf

## po-22
Answer: NOT DOCUMENTED. The documents have nothing on post-quantum cryptography; the only related item is a definition of a cryptographic hash in the NIST election logging specification.
Sources: nist/nist-1500-101-election-event-logging.pdf:page:30:extracted-lines:13-19

## po-23
Answer: NOT DOCUMENTED. The proposed directive gives only the U.S. count (73 airplanes of U.S. registry), not a worldwide figure.
Sources: federal/federal-register-2020-17221.pdf:page:5:extracted-lines:193-203

## po-24
Answer: NOT DOCUMENTED. The sample policy offers no payment; it suggests a statement that reporters have no expectation of payment and waive any future pay claims. BOD 20-01 says agencies should consider stating that reporters won't be paid, and may link to a separate bug bounty program.
Sources: office/cisa-bod-20-01-vdp-template.docx:extracted-lines:104-104; cisa/bod-20-01.pdf:page:5:extracted-lines:9-12