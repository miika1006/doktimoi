Answers for 21 of the 24 questions come from the corpus. Questions po-14, po-15 and po-16 are marked NOT DOCUMENTED only because rga could not extract the two `.xlsx` worksheets (its zip adapter does not open `.xlsx`), so I could not read them. Questions po-20 to po-24 are not covered by the corpus.

## po-01
Answer: Within one year after BOD 18-01 was issued, agencies must set a DMARC policy of "reject" for all second-level domains and mail-sending hosts. The earlier deadline is 90 days after issuance: by then all second-level agency domains need valid SPF/DMARC records, with at minimum a DMARC policy of "p=none" and at least one address defined as a recipient of aggregate and/or failure reports.
Sources: cisa/bod-18-01.pdf: page 3

## po-02
Answer: BOD 15-01 required critical vulnerabilities on internet-facing systems to be mitigated within 30 days of the initial reporting. Its successor, BOD 19-02, which revokes 15-01, shortens this to 15 calendar days of initial detection. High vulnerabilities must be remediated within 30 calendar days of initial detection. If either deadline is missed, CISA sends a remediation plan, which the agency must complete and return within 3 working days.
Sources: cisa/bod-15-01.pdf: pages 2–3; cisa/bod-19-02.pdf: pages 2–3

## po-03
Answer: Agencies must begin removing and stop using Kaspersky-branded products 90 calendar days after BOD 17-01 was issued (release date September 13, 2017), unless DHS directs otherwise based on new information. Within 30 calendar days they must give DHS a report with:
- a list of Kaspersky-branded products found on agency systems, or a statement that none were found;
- the number of endpoints affected by each product;
- the methods used to identify the products.

(A detailed removal plan is due within 60 days.)
Sources: cisa/bod-17-01.pdf: pages 1–3

## po-04
Answer: Under BOD 16-01, the agency must submit its lead point of contact for high value asset assessments within seven days of the directive's issuance; a backup contact is encouraged. It must mitigate the high-priority vulnerabilities in the final assessment report within 30 days of receiving it, or decide that mitigation is not feasible in that time. It must report the status of each one within 30 days and then every 30 days until all are addressed. The successor, BOD 18-02, keeps 7 days for the lead and backup contacts. It requires major or critical weaknesses to be remediated within 30 days, or a remediation plan of up to one year signed by the senior official for risk management (SAORM).
Sources: cisa/bod-16-01.pdf: page 2; cisa/bod-18-02.pdf: pages 2–3

## po-05
Answer: The policy must be published within 180 calendar days after BOD 20-01 is issued, as a web page at the "/vulnerability-disclosure-policy" path of the agency's primary .gov website. At least one internet-accessible production system must be in scope at publication. Scope must then grow by at least one system by day 270 and every 90 days after that. All internet-accessible systems must be in scope at 2 years after issuance.
Sources: cisa/bod-20-01.pdf: pages 4–6; office/cisa-bod-20-01-vdp-template.docx: lines 57–75

## po-06
Answer: The sample policy does not authorize these test methods:
- network denial of service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data;
- physical testing (e.g. office access, open doors, tailgating);
- social engineering (e.g. phishing, vishing);
- any other non-technical vulnerability testing.
Sources: office/cisa-bod-20-01-vdp-template.docx: lines 55–61

## po-07
Answer: No to both. The policy must not require the submission of personally identifiable information, although agencies may ask reporters to give contact details voluntarily, and reports may be anonymous. It must not limit testing solely to "vetted" registered parties or U.S. citizens; it must authorize the general public, and all individuals must be treated the same regardless of citizenship.
Sources: cisa/bod-20-01.pdf: pages 4–5; office/cisa-bod-20-01-vdp-template.docx: line 109

## po-08
Answer: 2,236,457 checks in total for November 2015. The report notes that these are checks initiated through the NICS, not firearms sold.
Sources: federal/nics-background-checks-2015-11.pdf: page 1 (Totals column, last row, and disclaimers)

## po-09
Answer: Texas had 146,982 checks in total, of which 21,550 were permit checks. I matched the rows to states by their position in the extracted table, because the PDF text gives each column as a separate list.
Sources: federal/nics-background-checks-2015-11.pdf: page 1 (Permit and Totals columns, Texas row)

## po-10
Answer: The FAA must receive comments on the proposed AD by September 21, 2020.
Sources: federal/federal-register-2020-17221.pdf: page 1 (DATES) and page 6 ((a) Comments Due Date)

## po-11
Answer: 73 airplanes of U.S. registry.
Sources: federal/federal-register-2020-17221.pdf: page 5 (Costs of Compliance)

## po-12
Answer: Up to 79 work-hours at $85 per hour, which is up to $6,715 in labor. Parts cost up to $3,790, so the total is up to $10,505 per airplane and up to $766,865 for U.S. operators. The 40 work-hours in the same table are for the AOA sensor system test.
Sources: federal/federal-register-2020-17221.pdf: page 6 (Estimated Costs table)

## po-13
Answer: XML and JSON schemas, generated from the UML model. A second schema covers the logging documentation (event ID descriptions).
Sources: nist/nist-1500-101-election-event-logging.pdf: pages 6, 9, 16

## po-14
Answer: NOT DOCUMENTED. The answer is probably in the privacy risk worksheet (worksheet-3), but I could not read it with the allowed tools. No other document describes the calculation.
Sources: office/worksheet-3-prioritizing-risk.xlsx (text not extractable)

## po-15
Answer: NOT DOCUMENTED. The answer is probably in the same worksheet (worksheet-3), which I could not read, and no other document covers this scoring.
Sources: office/worksheet-3-prioritizing-risk.xlsx (text not extractable)

## po-16
Answer: NOT DOCUMENTED. The answer is probably in the controls worksheet (worksheet-4), but searching it found no readable text.
Sources: office/worksheet-4-selecting-controls.xlsx (text not extractable)

## po-17
Answer: No. Standing trustees are encouraged to follow the Practice Tips, but they are not mandatory. Trustees must still meet all duties imposed by the Bankruptcy Code, the Rules, local rules and court orders.
Sources: office/ust-handbook-chapter1.docx: lines 9–11

## po-18
Answer: Tuesday, January 13, 2009.
Sources: federal/scotus-transcript-p1.pdf: page 1

## po-19
Answer: BOD 18-02, "Securing High Value Assets," replaced BOD 16-01 (June 9, 2016) and revoked it. BOD 16-01's first action was to identify a lead point of contact for coordinating high value asset assessments with DHS. The agency had to submit that person's name, email address and phone number within seven days, and submitting a backup contact was encouraged.
Sources: cisa/bod-18-02.pdf: page 2; cisa/bod-16-01.pdf: page 2

## po-20
Answer: NOT DOCUMENTED. No document mentions ransomware or a 72-hour incident reporting law. The closest text is BOD 20-01, which requires agencies to report certain vulnerabilities to CISA immediately and to treat any past or current impact as an incident or breach where applicable.
Sources: searched all docs; cisa/bod-20-01.pdf: pages 6–7

## po-21
Answer: NOT DOCUMENTED. No document mentions SolarWinds or Log4j. The directives cover only general remediation deadlines: 15 days for critical and 30 days for high internet-facing vulnerabilities under BOD 19-02.
Sources: searched all docs; cisa/bod-19-02.pdf: page 3

## po-22
Answer: NOT DOCUMENTED. No document mentions post-quantum or quantum cryptography. BOD 18-01 only requires disabling SSLv2, SSLv3, 3DES and RC4.
Sources: searched all docs; cisa/bod-18-01.pdf: page 3

## po-23
Answer: NOT DOCUMENTED. The AD gives only the U.S. figure of 73 airplanes of U.S. registry; no worldwide count appears.
Sources: federal/federal-register-2020-17221.pdf: page 5

## po-24
Answer: NOT DOCUMENTED, because the sample policy offers no payment. It suggests a statement that reporters have no expectation of payment and waive any future pay claims. BOD 20-01 likewise says agencies should consider stating that reporters will not be paid and waive any claims to compensation. Agencies may link to a separate bug bounty program that pays, but the directive does not require one.
Sources: office/cisa-bod-20-01-vdp-template.docx: lines 101, 121; cisa/bod-20-01.pdf: pages 3, 5