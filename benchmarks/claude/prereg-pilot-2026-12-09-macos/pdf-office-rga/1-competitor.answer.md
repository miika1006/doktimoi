I answered 21 of the 24 questions from the documents. Six of those (po-20 to po-24, plus po-23) are answered as NOT DOCUMENTED because the corpus doesn't cover them. **I could not answer po-14, po-15 and po-16.** They depend on the two privacy-risk worksheets (.xlsx), and rga has no adapter for that format, so I couldn't open them with the permitted tools. The answer may well be in those files.

## po-01
Answer: Agencies must set a DMARC policy of "reject" for all second-level domains and mail-sending hosts within one year after the directive is issued (BOD 18-01). The earlier step is within 90 days of issuance. By then a DMARC policy of at least "p=none" is enough, with at least one address set to receive aggregate and/or failure reports.
Sources: cisa/bod-18-01.pdf: page 3

## po-02
Answer: BOD 15-01 required critical vulnerabilities on Internet-facing systems to be mitigated within 30 days of their first reporting in the weekly Cyber Hygiene report. Agencies that could not meet that had to send DHS a detailed justification. BOD 19-02 supersedes and revokes BOD 15-01 and shortens the deadline: critical vulnerabilities must be remediated within 15 calendar days of initial detection. High vulnerabilities must be remediated within 30 calendar days of initial detection. If deadlines are missed, CISA escalates to agency officials such as the CIO, CISO and SAORM.
Sources: cisa/bod-15-01.pdf: pages 2–3; cisa/bod-19-02.pdf: pages 2–3

## po-03
Answer: Agencies must begin removing and discontinuing Kaspersky-branded products 90 calendar days after the directive is issued (BOD 17-01, original release September 13, 2017), unless DHS directs otherwise based on new information. From then on they report status to DHS every 30 calendar days until removal is complete. Within the first 30 calendar days they must report to DHS:
- a list of Kaspersky-branded products found on agency systems (or tell DHS that none were found);
- the number of endpoints affected by each product;
- the methods used to identify the products.
Sources: cisa/bod-17-01.pdf: page 1 (line 10), pages 2–3 (lines 76–84)

## po-04
Answer: Under BOD 16-01, the agency submits the name, email and phone number of its lead point of contact within seven days of the directive's issuance; a backup contact is encouraged. It must mitigate the high-priority vulnerabilities within 30 days of receiving the final assessment report, or determine that this is not feasible in that time. It then reports status within 30 days and every 30 days after that. BOD 18-02, which replaced it, also requires the lead and backup contact details within 7 days. It requires major or critical weaknesses to be remediated within 30 days of receiving the RVA/SAR reports, or a remediation plan to be submitted.
Sources: cisa/bod-16-01.pdf: page 2; cisa/bod-18-02.pdf: pages 2–3

## po-05
Answer: The VDP must be published within 180 calendar days after the directive (BOD 20-01) is issued. It goes at the "/vulnerability-disclosure-policy" path of the agency's primary .gov website, and at least one internet-accessible production system must be in scope when it is published. From 270 days, and every 90 days after that, the scope must grow by at least one system. All internet-accessible systems or services must be in scope 2 years after issuance.
Sources: cisa/bod-20-01.pdf: pages 4–6

## po-06
Answer: The template says these test methods are not authorized:
- network denial-of-service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data;
- physical testing (for example office access, open doors, tailgating);
- social engineering (for example phishing, vishing);
- any other non-technical vulnerability testing.

Services not expressly listed in scope are also not authorized for testing.
Sources: office/cisa-bod-20-01-vdp-template.docx: lines 55–61, 97

## po-07
Answer: No to both. The policy must not require the submission of personally identifiable information; agencies may only ask reporters to give contact information voluntarily, and must allow anonymous reports. It also must not limit testing to "vetted" registered parties or U.S. citizens; it must authorize the general public. Everyone must be treated the same regardless of citizenship.
Sources: cisa/bod-20-01.pdf: page 5 (lines 231–237, footnote 13); office/cisa-bod-20-01-vdp-template.docx: line 109

## po-08
Answer: 2,236,457 NICS firearm background checks in total for November 2015. The table notes these are checks started, not firearms sold.
Sources: federal/nics-background-checks-2015-11.pdf: page 1 (Totals column, line 1354; disclaimer line 1121)

## po-09
Answer: Texas had 146,982 checks in total, of which 21,550 were permit checks. This comes from reading Texas's position in the extracted table columns.
Sources: federal/nics-background-checks-2015-11.pdf: page 1 (state list line 52; Permit column line 110; Totals column line 1345)

## po-10
Answer: The FAA must receive comments by September 21, 2020.
Sources: federal/federal-register-2020-17221.pdf: page 1 (DATES), page 6 (lines 1314–1316)

## po-11
Answer: 73 airplanes of U.S. registry.
Sources: federal/federal-register-2020-17221.pdf: page 5 (line 1108)

## po-12
Answer: Up to 79 work-hours × $85 per hour, i.e. up to $6,715 in labor per airplane. With up to $3,790 in parts, that is up to $10,505 per airplane and up to $766,865 for U.S. operators.
Sources: federal/federal-register-2020-17221.pdf: page 6 (lines 1180–1191)

## po-13
Answer: XML and JSON schemas generated from the UML model. There is also a second schema that manufacturers use to document their own event codes.
Sources: nist/nist-1500-101-election-event-logging.pdf: page 6 (lines 150–173), page 9 (lines 267–269)

## po-14
Answer: NOT DOCUMENTED in anything I could read. The answer would be in office/worksheet-3-prioritizing-risk.xlsx, but rga has no .xlsx adapter, so I could not extract its text.
Sources: office/worksheet-3-prioritizing-risk.xlsx (not extractable)

## po-15
Answer: NOT DOCUMENTED in anything I could read. The scoring guidance would be in worksheet 3, which I could not extract (no .xlsx adapter in rga).
Sources: office/worksheet-3-prioritizing-risk.xlsx (not extractable)

## po-16
Answer: NOT DOCUMENTED in anything I could read. The example is in worksheet 4, which I could not extract (no .xlsx adapter in rga).
Sources: office/worksheet-4-selecting-controls.xlsx (not extractable)

## po-17
Answer: No. Standing trustees are encouraged to follow the Handbook's Practice Tips, but these are not mandatory.
Sources: office/ust-handbook-chapter1.docx: line 9

## po-18
Answer: Tuesday, January 13, 2009, in Washington, D.C.
Sources: federal/scotus-transcript-p1.pdf: page 1 (lines 36–52)

## po-19
Answer: BOD 18-02, "Securing High Value Assets," supersedes and revokes BOD 16-01 (June 9, 2016). BOD 16-01's first action was to identify a lead point of contact to coordinate the agency's HVA assessments with DHS. The contact's name, email and phone number had to be submitted within seven days, and a backup contact was encouraged.
Sources: cisa/bod-18-02.pdf: page 2; cisa/bod-16-01.pdf: page 2

## po-20
Answer: NOT DOCUMENTED. No document mentions ransomware, a 72-hour reporting rule or CIRCIA.
Sources: corpus-wide rga search (cisa/, federal/, nist/, office/)

## po-21
Answer: NOT DOCUMENTED. No document mentions SolarWinds, Log4j or supply-chain compromise response. The closest material is the vulnerability remediation deadlines in BOD 19-02 and the Kaspersky product removal in BOD 17-01.
Sources: corpus-wide rga search; cisa/bod-19-02.pdf: page 3; cisa/bod-17-01.pdf: page 2

## po-22
Answer: NOT DOCUMENTED. No document mentions post-quantum or quantum-resistant algorithms. The only encryption requirements found are in BOD 18-01, such as disabling SSLv2/SSLv3 and 3DES/RC4 on mail servers.
Sources: corpus-wide rga search; cisa/bod-18-01.pdf: page 3

## po-23
Answer: NOT DOCUMENTED. The proposed AD gives only the U.S. figure (73 airplanes of U.S. registry), not a worldwide count.
Sources: federal/federal-register-2020-17221.pdf: page 5 (line 1108); search for "worldwide" found nothing

## po-24
Answer: NOT DOCUMENTED. The sample policy offers no amount. The template suggests a statement that reporters have "no expectation of payment" and waive future pay claims, and says a separate bug bounty program may be referenced. BOD 20-01 says agencies should consider stating that reporters will not be paid.
Sources: office/cisa-bod-20-01-vdp-template.docx: lines 101, 121; cisa/bod-20-01.pdf: page 5 (lines 227–230)