Of the 24 questions, 20 are answered from the documents. Four are marked NOT DOCUMENTED: po-20 (ransomware and the 72-hour reporting law), po-21 (SolarWinds and Log4j), po-22 (post-quantum algorithms) and po-23 (the worldwide count of affected airplanes). For po-02, the BOD 19-02 deadlines were missing from the OCR text, so I read them from the page image.

## po-01
Answer: Agencies must set a DMARC policy of "reject" for all second-level domains and mail-sending hosts within one year after the directive (BOD 18-01) is issued. Within 90 days, a weaker policy is enough: valid SPF/DMARC records with at least "p=none", plus at least one address set to receive aggregate and/or failure reports.
Sources: cisa/bod-18-01.pdf:page:3:extracted-lines:1-47; cisa/bod-18-01.pdf:page:2:extracted-lines:1-17

## po-02
Answer: BOD 15-01 required critical vulnerabilities on internet-facing systems to be fixed within 30 days of the initial report in the weekly Cyber Hygiene report. Its successor, BOD 19-02, cut this to 15 calendar days from initial detection. High vulnerabilities must be fixed within 30 calendar days of initial detection. If these deadlines are missed, CISA sends the agency a partly filled remediation plan, and the agency must return it completed within three working days.
Sources: cisa/bod-15-01.pdf:page:3:extracted-lines:5-28; cisa/bod-19-02.pdf:page:2:extracted-lines:1-23; cisa/bod-19-02.pdf:page:3:ocr-lines:1-16 (checked against the page image)

## po-03
Answer: Agencies must remove and stop using all Kaspersky-branded products starting 90 calendar days after the directive (BOD 17-01) is issued. They must send DHS a detailed plan for this within 60 days. Within 30 calendar days, they must report: (a) a list of Kaspersky-branded products found on agency systems, or a statement that none were found; (b) the number of endpoints affected by each product; and (c) the methods used to find them.
Sources: cisa/bod-17-01.pdf:page:2:extracted-lines:20-50

## po-04
Answer: Within seven days of the directive (BOD 16-01) being issued, the agency must submit the name, email address(es) and phone number of its lead point of contact for high value asset assessments. A backup contact is encouraged. The agency must mitigate the high-priority vulnerabilities in the final assessment report within 30 days of receiving it, or decide that this is not feasible in that time. Within the same 30 days it must report each vulnerability's status, explaining any constraints and the steps being taken toward mitigation.
Sources: cisa/bod-16-01.pdf:page:2:extracted-lines:1-10; cisa/bod-16-01.pdf:page:2:extracted-lines:12-40

## po-05
Answer: The policy must be published within 180 calendar days after the directive (BOD 20-01) is issued. At that point at least one internet-accessible production system must be in scope, and newly launched internet-accessible systems must be added. All internet-accessible systems or services must be in scope 2 years after the directive is issued.
Sources: cisa/bod-20-01.pdf:page:4:extracted-lines:12-18; cisa/bod-20-01.pdf:page:4:extracted-lines:20-46; cisa/bod-20-01.pdf:page:5:extracted-lines:1-32; cisa/bod-20-01.pdf:page:6:extracted-lines:1-2

## po-06
Answer: The sample policy does not authorize:
- network denial-of-service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data;
- physical testing (for example office access, open doors or tailgating);
- social engineering (for example phishing or vishing);
- any other non-technical vulnerability testing.
Sources: office/cisa-bod-20-01-vdp-template.docx:extracted-lines:48-53

## po-07
Answer: No to both. The policy must not require the submission of personally identifiable information, though agencies may ask reporters to give contact information voluntarily and must allow anonymous reports. It also must not limit testing to "vetted" registered parties or U.S. citizens; it must authorize the general public.
Sources: cisa/bod-20-01.pdf:page:5:extracted-lines:1-32; office/cisa-bod-20-01-vdp-template.docx:extracted-lines:86-102

## po-08
Answer: 2,236,457 checks nationwide in November 2015.
Sources: federal/nics-background-checks-2015-11.pdf:page:1:extracted-lines:1-63

## po-09
Answer: Texas had 146,982 checks in total, of which 21,550 were permit checks.
Sources: federal/nics-background-checks-2015-11.pdf:page:1:extracted-lines:1-63

## po-10
Answer: The FAA must receive comments by September 21, 2020.
Sources: federal/federal-register-2020-17221.pdf:page:1:extracted-lines:24-83; federal/federal-register-2020-17221.pdf:page:6:extracted-lines:115-196

## po-11
Answer: 73 airplanes of U.S. registry.
Sources: federal/federal-register-2020-17221.pdf:page:5:extracted-lines:193-207

## po-12
Answer: Up to 79 work-hours at $85 per hour, so labor of up to $6,715. Parts are up to $3,790, for a cost per airplane of up to $10,505 and up to $766,865 for U.S. operators. The extracted table puts these figures out of order; I matched labor to $6,715 because 79 × $85 = $6,715.
Sources: federal/federal-register-2020-17221.pdf:page:6:extracted-lines:1-45

## po-13
Answer: XML and JSON schemas. UML models are also available, from the NIST GitHub repository (usnistgov/ElectionEventLogging) or vote.nist.gov.
Sources: nist/nist-1500-101-election-event-logging.pdf:page:32:extracted-lines:1-16

## po-14
Answer: For each potential problem for individuals, multiply its estimated likelihood by its estimated impact to get the risk per potential problem. Add up the risks of all potential problems in a data action to get the risk per data action. In the example, the first problem scores 7 × 23 = 161, and the data action sums to 379.
Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-22

## po-15
Answer: Score it 0. Likelihood is rated on a scale of 1–10, where 10 is most problematic. Organizations may use any scale they prefer, as long as they use the same scale throughout the process.
Sources: office/worksheet-3-prioritizing-risk.xlsx:Likelihood!rows:1-12

## po-16
Answer: The example proposes three requirements:
1. Configure the API for more granular retrieval so that it pulls only full name and email, with the option to pull the profile photograph if future needs require it.
2. Inform users of the collection.
3. Delete unneeded information after collection.

The worksheet notes that option 1 significantly reduces collection and could lower the risk of dignity loss, loss of autonomy and loss of trust. It also notes that the social media site may refuse to reconfigure its API.
Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:9-14

## po-17
Answer: No. Standing trustees are encouraged to follow the Practice Tips, but these are not mandatory. The trustee is still accountable for the duties set out in the Handbook and must comply with the Bankruptcy Code, the Rules, local rules and court orders.
Sources: office/ust-handbook-chapter1.docx:extracted-lines:1-17

## po-18
Answer: Tuesday, January 13, 2009, at 1:01 p.m. (No. 07-1315).
Sources: federal/scotus-transcript-p1.pdf:page:1:extracted-lines:1-30

## po-19
Answer: BOD 18-02, "Securing High Value Assets," replaced and revoked BOD 16-01 (June 9, 2016). The first action BOD 16-01 required was to identify a lead point of contact for coordinating high value asset assessments with DHS, and to submit that person's name, email address(es) and phone number within seven days. Its second action was to mitigate high-priority findings within 30 days.
Sources: cisa/bod-18-02.pdf:page:2:extracted-lines:1-4; cisa/bod-16-01.pdf:page:1:extracted-lines:1-41; cisa/bod-16-01.pdf:page:2:extracted-lines:1-10

## po-20
Answer: NOT DOCUMENTED. The documents do not mention ransomware or a 72-hour incident reporting law; the incident text found is only background in BOD 15-01 about compromises caused by outdated systems and weak credentials.
Sources: cisa/bod-15-01.pdf:page:2:extracted-lines:1-33; cisa/bod-20-01.pdf:page:6:extracted-lines:10-47

## po-21
Answer: NOT DOCUMENTED. Neither SolarWinds nor Log4j appears in the documents; the scanning directives (BOD 15-01 and 19-02) only set general deadlines for remediating critical and high vulnerabilities.
Sources: cisa/bod-15-01.pdf:page:3:extracted-lines:5-28; cisa/bod-19-02.pdf:page:3:ocr-lines:1-16

## po-22
Answer: NOT DOCUMENTED. No document covers post-quantum cryptography; the only algorithms found are the election logging hash types (md6, sha-256, sha-512, other).
Sources: nist/nist-1500-101-election-event-logging.pdf:page:28:extracted-lines:1-12

## po-23
Answer: NOT DOCUMENTED. The proposed AD gives only the U.S. count (73 airplanes of U.S. registry) and says it applies to the 737 MAX airplanes listed in Boeing Service Bulletin 737-31-1860; it gives no worldwide number.
Sources: federal/federal-register-2020-17221.pdf:page:5:extracted-lines:93-115; federal/federal-register-2020-17221.pdf:page:5:extracted-lines:193-207

## po-24
Answer: None. The sample policy offers no payment. It suggests a statement that reporters have no expectation of payment and waive any future pay claims against the U.S. Government. BOD 20-01 likewise says agencies should consider stating that reporters will not be paid. Agencies may link to a separate bug bounty program, but the directive does not require one.
Sources: office/cisa-bod-20-01-vdp-template.docx:extracted-lines:104-104; office/cisa-bod-20-01-vdp-template.docx:extracted-lines:80-84; cisa/bod-20-01.pdf:page:5:extracted-lines:1-32; cisa/bod-20-01.pdf:page:3:extracted-lines:1-22