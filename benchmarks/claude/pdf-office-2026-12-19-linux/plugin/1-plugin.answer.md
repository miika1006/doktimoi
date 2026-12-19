Nearly everything I need is collected, so I'm writing up the answers now.

## po-01
Answer: Within one year after the directive is issued, agencies must set a DMARC policy of "reject" for all second-level domains and mail-sending hosts. The earlier deadline is 90 days after issuance. By then, all second-level agency domains need valid SPF/DMARC records with at least a DMARC policy of "p=none" and at least one address set to receive aggregate and/or failure reports.
Sources: cisa/bod-18-01.pdf:page:3:extracted-lines:1-47

## po-02
Answer: BOD 15-01 required agencies to fix critical vulnerabilities on internet-facing systems within 30 days of receiving their weekly Cyber Hygiene report. BOD 19-02 replaced and revoked BOD 15-01. It shortened the deadline to 15 calendar days from initial detection for critical vulnerabilities. High vulnerabilities must be fixed within 30 calendar days of initial detection.
Sources: cisa/bod-19-02.pdf:page:2:extracted-lines:1-29; cisa/bod-19-02.pdf:page:3:extracted-lines:1-15

## po-03
Answer: Agencies must remove and stop using Kaspersky-branded products beginning 90 calendar days after the directive is issued (BOD 17-01, released September 13, 2017). From that point they must carry out their plan of action and send DHS a status report every 30 days until removal is complete, unless DHS directs otherwise. Within the first 30 calendar days, agencies must report to DHS:
- a list of Kaspersky-branded products found on agency systems, or a statement that none were found
- the number of endpoints affected by each product
- the methods used to find the products

Sources: cisa/bod-17-01.pdf:page:1:extracted-lines:5-31; cisa/bod-17-01.pdf:page:2:extracted-lines:20-50; cisa/bod-17-01.pdf:page:3:extracted-lines:1-20

## po-04
Answer: The agency must submit the name, email address(es) and phone number of its lead point of contact within seven days of the directive's issuance (BOD 16-01). A backup contact is encouraged. It must mitigate the high-priority vulnerabilities in DHS's final assessment report within 30 days of receiving the report, or determine that mitigation is not feasible in that time. It must also report the status within 30 days and send updates every 30 days until all are addressed.
Sources: cisa/bod-16-01.pdf:page:2:extracted-lines:1-40

## po-05
Answer: The policy must be published within 180 calendar days after the directive is issued (BOD 20-01). It goes on a public web page at the "/vulnerability-disclosure-policy" path of the agency's primary .gov website. At publication, at least one internet-accessible production system or service must be in scope, and any newly launched systems must be added. All internet-accessible systems or services must be in scope 2 years after the directive is issued.
Sources: cisa/bod-20-01.pdf:page:4:extracted-lines:12-46; cisa/bod-20-01.pdf:page:5:extracted-lines:1-32; cisa/bod-20-01.pdf:page:6:extracted-lines:1-2

## po-06
Answer: The sample policy does not authorize:
- network denial of service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data
- physical testing (for example office access, open doors, tailgating)
- social engineering (for example phishing, vishing)
- any other non-technical vulnerability testing

Sources: office/cisa-bod-20-01-vdp-template.docx:extracted-lines:48-53

## po-07
Answer: No to both. The policy, or how it is carried out, must not require the reporter to submit personally identifiable information, although agencies may ask reporters to give contact information voluntarily. It also must not limit testing to "vetted" registered parties or U.S. citizens; it must authorize the general public. Reporters must also be told they can report anonymously.
Sources: cisa/bod-20-01.pdf:page:5:extracted-lines:1-32; cisa/bod-20-01.pdf:page:4:extracted-lines:20-46

## po-08
Answer: 2,236,457 background checks in total for November 2015. The document notes that these are checks started through NICS, not the number of firearms sold.
Sources: federal/nics-background-checks-2015-11.pdf:page:1:extracted-lines:1-63, 73-77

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
Answer: Up to 79 work-hours at $85 per hour, which is up to $6,715 in labor per airplane. Parts cost up to $3,790, for up to $10,505 per airplane and up to $766,865 for U.S. operators.
Sources: federal/federal-register-2020-17221.pdf:page:6:extracted-lines:1-45

## po-13
Answer: XML and JSON schemas. UML models are also available. The files can be downloaded from the NIST GitHub repository (usnistgov/ElectionEventLogging) or vote.nist.gov.
Sources: nist/nist-1500-101-election-event-logging.pdf:page:32:extracted-lines:1-16

## po-14
Answer: For each potential problem for individuals, multiply its estimated likelihood by its estimated impact to get the risk for that problem. The risk for the whole data action is the sum of the risks of its potential problems. In the example, 7×23 + 2×25 + 6×28 = 379.
Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-22

## po-15
Answer: Score it 0. Likelihood is rated on a scale from 1 to 10, where 10 is most problematic. Organizations may use another scale as long as they use the same scale throughout the process.
Sources: office/worksheet-3-prioritizing-risk.xlsx:Likelihood!rows:1-12

## po-16
Answer: The example proposes three requirements:
1. Configure the API to retrieve information more selectively: pull only full name and email, with the option to pull the profile photograph if future-proofing needs it.
2. Inform users of the collection.
3. Delete unneeded information after collection.

The worksheet adds that the social media site may refuse to reconfigure its API.
Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:9-14

## po-17
Answer: No. Standing trustees are encouraged to follow the Practice Tips, but these are not considered mandatory. The trustee is still accountable for all duties set out in the Handbook and must comply with the Bankruptcy Code, the Rules, local rules and court orders.
Sources: office/ust-handbook-chapter1.docx:extracted-lines:1-17

## po-18
Answer: Tuesday, January 13, 2009, at 1:01 p.m., in Washington, D.C. (No. 07-1315).
Sources: federal/scotus-transcript-p1.pdf:page:1:extracted-lines:1-30

## po-19
Answer: BOD 18-02 replaced and revoked BOD 16-01 (Securing High Value Assets, June 9, 2016). BOD 16-01's first action was for each agency to name a lead point of contact to coordinate its high value asset assessments with DHS. The agency had to submit that person's name, email and phone within seven days, and naming a backup contact was encouraged.
Sources: cisa/bod-18-02.pdf:page:2:extracted-lines:1-4; cisa/bod-16-01.pdf:page:2:extracted-lines:1-40

## po-20
Answer: NOT DOCUMENTED. The documents do not mention ransomware or a 72-hour incident reporting law; the only 72-hour references are unrelated.
Sources: none (searched all indexed sources; no matching passages)

## po-21
Answer: NOT DOCUMENTED. The documents do not mention SolarWinds, Log4j or any emergency directive for such compromises. The closest material is the vulnerability remediation deadlines in BOD 19-02.
Sources: cisa/bod-19-02.pdf:page:3:extracted-lines:1-15 (checked)

## po-22
Answer: NOT DOCUMENTED. No document mentions post-quantum or quantum cryptography. The only algorithms listed are the hash types in the election logging specification (MD6, SHA-256, SHA-512).
Sources: nist/nist-1500-101-election-event-logging.pdf:page:28:extracted-lines:1-12 (checked)

## po-23
Answer: NOT DOCUMENTED. The proposed directive gives only the count of airplanes on the U.S. register (73), not a worldwide total.
Sources: federal/federal-register-2020-17221.pdf:page:5:extracted-lines:193-207

## po-24
Answer: None. The sample policy offers no money. It suggests a statement that by submitting, the reporter accepts there is no expectation of payment and waives any future pay claims against the U.S. Government. The directive also says agencies may link to a separate bug bounty program that involves payment.
Sources: office/cisa-bod-20-01-vdp-template.docx:extracted-lines:104; cisa/bod-20-01.pdf:page:5:extracted-lines:1-32