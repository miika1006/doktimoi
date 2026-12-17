I found answers for 20 of the 24 questions. Four are not covered by the documents: po-20 (ransomware and the 72-hour law), po-21 (SolarWinds or Log4j), po-22 (post-quantum algorithms) and po-23 (the worldwide count of affected Boeing airplanes). A few documents are scanned PDFs where the text was read by OCR, so their line references may be slightly off.

## po-01
Answer: Agencies must set a DMARC policy of "reject" for all second-level domains and mail-sending hosts within one year after the directive (BOD 18-01) is issued. The earlier deadline is 90 days after issuance. By then, all second-level domains need valid SPF/DMARC records with at least a DMARC policy of "p=none", and at least one address must be set to receive aggregate and/or failure reports. Mail servers facing the internet must also offer STARTTLS by then.
Sources: cisa/bod-18-01.pdf:page:3:extracted-lines:1-47; cisa/bod-18-01.pdf:page:2:extracted-lines:1-17

## po-02
Answer: Under BOD 15-01, agencies had to fix critical vulnerabilities on internet-facing systems within 30 days of their weekly Cyber Hygiene report being issued. BOD 19-02 replaced it and cut this to 15 calendar days from initial detection. High vulnerabilities must be fixed within 30 calendar days of initial detection. If a deadline is missed, CISA sends a remediation plan, and the agency must return it completed within three working days.
Sources: cisa/bod-19-02.pdf:page:2:ocr-lines:1-23; cisa/bod-19-02.pdf:page:3:extracted-lines:1-15

## po-03
Answer: At 90 calendar days after the directive (BOD 17-01) is issued, agencies must begin carrying out their plan to remove Kaspersky products, unless DHS directs otherwise based on new information. They must then send DHS a status report every 30 days until the products are fully removed and no longer used. Within the first 30 calendar days, agencies must find any Kaspersky-branded products on federal information systems and report:
- a list of the products found, or a statement that none were found;
- the number of endpoints affected by each product;
- the methods used to find them.
Sources: cisa/bod-17-01.pdf:page:2:extracted-lines:20-50; cisa/bod-17-01.pdf:page:3:extracted-lines:1-20

## po-04
Answer: The agency must send the name, email address(es) and phone number of its lead point of contact within seven days of the directive (BOD 16-01) being issued. Naming at least one backup contact is encouraged. High-priority vulnerabilities in the final assessment report must be fixed within 30 days of receiving it, unless the agency determines that fixing them is not feasible in that time. Within those same 30 days, the agency must report the status of each one: either mitigated, or what prevents mitigation and the steps it is taking.
Sources: cisa/bod-16-01.pdf:page:2:extracted-lines:1-10; cisa/bod-16-01.pdf:page:2:extracted-lines:12-40

## po-05
Answer: The policy must be published within 180 calendar days after the directive (BOD 20-01) is issued, at the "/vulnerability-disclosure-policy" path of the agency's main .gov website. At publication, at least one internet-accessible production system or service must be in scope. Any new internet-accessible system launched after publication must be added. All internet-accessible systems or services must be in scope 2 years after the directive is issued.
Sources: cisa/bod-20-01.pdf:page:4:extracted-lines:12-18; cisa/bod-20-01.pdf:page:4:extracted-lines:20-46; cisa/bod-20-01.pdf:page:5:extracted-lines:1-32; cisa/bod-20-01.pdf:page:6:extracted-lines:1-2

## po-06
Answer: The sample policy does not authorize:
- network denial-of-service tests (DoS or DDoS), or any other test that impairs access to or damages a system or data;
- physical testing, such as office access, open doors or tailgating;
- social engineering, such as phishing or vishing;
- any other non-technical vulnerability testing.
Sources: office/cisa-bod-20-01-vdp-template.docx:extracted-lines:48-53

## po-07
Answer: No to both. The policy, and the way it is applied, must not require reporters to submit personally identifiable information, though agencies may ask them to give contact details voluntarily. It also must not limit testing to "vetted" registered parties or U.S. citizens; it must authorize the general public.
Sources: cisa/bod-20-01.pdf:page:5:extracted-lines:1-32

## po-08
Answer: 2,236,457 checks in total. The report notes that these are background checks started through NICS, not the number of firearms sold.
Sources: federal/nics-background-checks-2015-11.pdf:page:1:extracted-lines:1-63; federal/nics-background-checks-2015-11.pdf:page:1:extracted-lines:73-77

## po-09
Answer: Texas had 146,982 checks in total, of which 21,550 were permit checks.
Sources: federal/nics-background-checks-2015-11.pdf:page:1:extracted-lines:1-63

## po-10
Answer: The FAA must receive comments on the proposed AD by September 21, 2020.
Sources: federal/federal-register-2020-17221.pdf:page:1:extracted-lines:24-83

## po-11
Answer: 73 airplanes on the U.S. register.
Sources: federal/federal-register-2020-17221.pdf:page:5:extracted-lines:193-207

## po-12
Answer: Up to 79 work-hours at $85 per hour, which is up to $6,715 in labor. Parts cost up to $3,790, so the total per airplane is up to $10,505, and up to $766,865 for U.S. operators.
Sources: federal/federal-register-2020-17221.pdf:page:6:extracted-lines:1-45

## po-13
Answer: An XML schema and a JSON schema, both generated from the UML election event logging model.
Sources: nist/nist-1500-101-election-event-logging.pdf:page:9:extracted-lines:1-37; nist/nist-1500-101-election-event-logging.pdf:page:6:extracted-lines:4-30

## po-14
Answer: For each potential problem for individuals, the estimated likelihood is multiplied by the estimated impact; that gives the risk for that problem. The risks of all the potential problems are then added up to give the risk for the data action. In the example, Collection from the Social Media Site scores 161 + 50 + 168 = 379.
Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-22

## po-15
Answer: A summary issue that reduces concerns rather than raising them should be scored 0. Likelihood is rated on a scale of 1 to 10, where 10 is the most problematic. Organizations may use any scale they prefer, as long as they use the same one throughout the process.
Sources: office/worksheet-3-prioritizing-risk.xlsx:Likelihood!rows:1-12

## po-16
Answer: The example proposes three possible requirements:
1. Configure the API to retrieve information more selectively: pull full name and email only, with the option to pull the profile photograph if future needs require it.
2. Inform users of the collection.
3. Delete unneeded information after collection.

Its considerations note that the first option greatly reduces collection and could lower the risk of dignity loss, loss of autonomy and loss of trust, but the social media site might refuse to change the API.
Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:9-14

## po-17
Answer: No. Standing trustees are encouraged to follow the Practice Tips, but they are not mandatory. The trustee must still comply with the Bankruptcy Code, the Rules, local rules and court orders.
Sources: office/ust-handbook-chapter1.docx:extracted-lines:1-17

## po-18
Answer: Tuesday, January 13, 2009, at 1:01 p.m. (No. 07-1315).
Sources: federal/scotus-transcript-p1.pdf:page:1:extracted-lines:1-30

## po-19
Answer: BOD 18-02 (Securing High Value Assets) replaced and revoked BOD 16-01 of June 9, 2016. The first action BOD 16-01 required was to name a lead point of contact to coordinate the high value asset assessments with DHS. Agencies had to send that person's name, email address(es) and phone number within seven days of issuance.
Sources: cisa/bod-18-02.pdf:page:2:extracted-lines:1-4; cisa/bod-16-01.pdf:page:2:extracted-lines:1-10

## po-20
Answer: NOT DOCUMENTED. The documents do not mention ransomware or a 72-hour incident reporting law; they contain only directive-specific reporting deadlines, such as status reports to DHS.
Sources: cisa/bod-18-01.pdf; cisa/bod-18-02.pdf; cisa/bod-19-02.pdf

## po-21
Answer: NOT DOCUMENTED. SolarWinds and Log4j do not appear in the documents; the nearest guidance is BOD 19-02's general deadlines for fixing critical and high vulnerabilities.
Sources: cisa/bod-19-02.pdf:page:3:extracted-lines:1-15

## po-22
Answer: NOT DOCUMENTED. Post-quantum algorithms do not appear in the documents; BOD 18-01 only requires disabling SSLv2/SSLv3 and the 3DES and RC4 ciphers.
Sources: cisa/bod-18-01.pdf:page:3:extracted-lines:1-47

## po-23
Answer: NOT DOCUMENTED. The document gives only the U.S. figure: 73 airplanes on the U.S. register. Worldwide, it says the AD would apply only to the 737 MAX airplanes listed by line number in Boeing Service Bulletin 737-31-1860, without giving a count.
Sources: federal/federal-register-2020-17221.pdf:page:5:extracted-lines:193-207; federal/federal-register-2020-17221.pdf:page:5:extracted-lines:93-115

## po-24
Answer: None. The sample policy offers no payment. It suggests a statement that reporters have no expectation of payment and waive any future pay claims against the U.S. Government. BOD 20-01 adds that agencies should consider stating that reporters will not be paid. Where applicable, they may link to a separate bug bounty program that does pay.
Sources: office/cisa-bod-20-01-vdp-template.docx:extracted-lines:104-104; cisa/bod-20-01.pdf:page:5:extracted-lines:1-32