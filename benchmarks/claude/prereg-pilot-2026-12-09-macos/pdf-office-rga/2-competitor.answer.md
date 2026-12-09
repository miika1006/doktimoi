I found answers for 18 of the 24 questions. Four topics aren't covered anywhere in the corpus (po-20 to po-23). Three questions (po-14 to po-16) depend on two .xlsx worksheets that rga could not extract text from, so I couldn't read them. The Texas figures in po-09 come from matching up table columns in the extracted PDF text.

## po-01
Answer: Agencies must set a DMARC policy of "reject" for all second-level domains and mail-sending hosts within one year after the directive is issued. By the earlier 90-day deadline, a DMARC policy of at least "p=none", with at least one address defined to receive reports, is enough.
Sources: cisa/bod-18-01.pdf: page 3

## po-02
Answer: BOD 15-01 required critical vulnerabilities on internet-facing systems to be mitigated within 30 days of the initial report. BOD 19-02, which supersedes BOD 15-01, shortened this to 15 calendar days from initial detection. High vulnerabilities must be remediated within 30 calendar days of initial detection.
Sources: cisa/bod-15-01.pdf: pages 2-3; cisa/bod-19-02.pdf: pages 2-3

## po-03
Answer: Agencies must remove and stop using Kaspersky-branded products beginning 90 calendar days after the directive is issued, unless DHS directs otherwise. Within 30 calendar days, each agency must report to DHS: (a) a list of Kaspersky-branded products found on its systems, or a statement that none were found; (b) the number of endpoints affected by each product; and (c) the methods used to find them. A detailed removal plan is due within 60 days. From day 90, status reports are due every 30 days until removal is complete.
Sources: cisa/bod-17-01.pdf: pages 2-3

## po-04
Answer: Within seven days of the directive's issuance, an agency must submit the name, email address(es) and phone number of its lead point of contact; a backup contact is encouraged. It must mitigate the high-priority vulnerabilities in the final assessment report within 30 days of receiving the report, or determine that mitigation isn't feasible in that time. It must also report each vulnerability's status within 30 days and update DHS every 30 days afterwards.
Sources: cisa/bod-16-01.pdf: page 2

## po-05
Answer: The policy must be published within 180 calendar days after the directive is issued, with at least one internet-accessible production system or service in scope. Starting 270 days after issuance, the scope must grow by at least one system every 90 days, and newly launched systems must be included. All internet-accessible systems or services must be in scope 2 years after issuance.
Sources: cisa/bod-20-01.pdf: pages 4-6; office/cisa-bod-20-01-vdp-template.docx: lines 73-75

## po-06
Answer: Two kinds of testing are not authorized: (1) network denial-of-service tests (DoS or DDoS) or other tests that impair access to or damage a system or data; (2) physical testing (e.g., office access, open doors, tailgating), social engineering (e.g., phishing, vishing), or any other non-technical vulnerability testing.
Sources: office/cisa-bod-20-01-vdp-template.docx: lines 55-61

## po-07
Answer: No to both. The policy must not require personally identifiable information; agencies may only ask reporters to provide contact information voluntarily, and anonymous reports must be allowed. It also must not limit testing to "vetted" registered parties or U.S. citizens, and must give authorization to the general public.
Sources: cisa/bod-20-01.pdf: page 5; office/cisa-bod-20-01-vdp-template.docx: line 109

## po-08
Answer: 2,236,457 background checks in total for November 2015. The report notes these are checks initiated through NICS, not the number of firearms sold.
Sources: federal/nics-background-checks-2015-11.pdf: page 1

## po-09
Answer: Texas had 146,982 checks in total, of which 21,550 were permit checks. These come from matching rows to columns in the extracted table text.
Sources: federal/nics-background-checks-2015-11.pdf: page 1

## po-10
Answer: September 21, 2020.
Sources: federal/federal-register-2020-17221.pdf: pages 1, 15

## po-11
Answer: 73 airplanes on the U.S. register.
Sources: federal/federal-register-2020-17221.pdf: page 5

## po-12
Answer: Up to 79 work-hours at $85 per hour, which is up to $6,715 in labor. Parts are up to $3,790, so the total per airplane is up to $10,505, and up to $766,865 across U.S. operators.
Sources: federal/federal-register-2020-17221.pdf: page 6

## po-13
Answer: XML and JSON schemas, generated from the UML model. There is also a second schema for documentation.
Sources: nist/nist-1500-101-election-event-logging.pdf: pages 6, 9, 32

## po-14
Answer: NOT DOCUMENTED (could not be read). The answer would be in the privacy risk worksheet, but rga has no adapter for .xlsx files and returned no text from it, so I couldn't check the formula.
Sources: office/worksheet-3-prioritizing-risk.xlsx (could not be extracted)

## po-15
Answer: NOT DOCUMENTED (could not be read). The same .xlsx worksheet would be the source, and rga could not extract any text from it.
Sources: office/worksheet-3-prioritizing-risk.xlsx (could not be extracted)

## po-16
Answer: NOT DOCUMENTED (could not be read). The answer would be in the controls worksheet, but rga could not extract any text from that .xlsx file either.
Sources: office/worksheet-4-selecting-controls.xlsx (could not be extracted)

## po-17
Answer: No. Standing trustees are encouraged to follow the Practice Tips, but they are not mandatory.
Sources: office/ust-handbook-chapter1.docx: line 9

## po-18
Answer: Tuesday, January 13, 2009, in Washington, D.C.
Sources: federal/scotus-transcript-p1.pdf: page 1

## po-19
Answer: BOD 18-02 replaced the first directive, BOD 16-01 (Securing High Value Assets, June 9, 2016). The first action in BOD 16-01 was to identify a lead point of contact to coordinate high value asset assessments with DHS, and submit that person's name, email and phone number within seven days.
Sources: cisa/bod-18-02.pdf: page 2; cisa/bod-16-01.pdf: page 2

## po-20
Answer: NOT DOCUMENTED. The corpus doesn't mention ransomware or a 72-hour incident reporting law; the directives only refer to incidents in general.
Sources: searched all of docs/ (CISA BODs 15-01 to 20-01, VDP template, federal and NIST documents)

## po-21
Answer: NOT DOCUMENTED. SolarWinds and Log4j don't appear anywhere in the corpus. The directives only cover remediating vulnerabilities found by scanning (BOD 19-02) and removing Kaspersky products (BOD 17-01).
Sources: searched all of docs/; cisa/bod-19-02.pdf; cisa/bod-17-01.pdf

## po-22
Answer: NOT DOCUMENTED. Post-quantum algorithms aren't mentioned. BOD 18-01 only touches on encryption: it requires STARTTLS and removing known-weak cryptographic protocols.
Sources: searched all of docs/; cisa/bod-18-01.pdf: page 2

## po-23
Answer: NOT DOCUMENTED. The proposed directive gives only the U.S. figure (73 airplanes on the U.S. register) and no worldwide count.
Sources: federal/federal-register-2020-17221.pdf: page 5

## po-24
Answer: None. The template offers no money: it suggests a statement that reporters have "no expectation of payment" and waive any future pay claims. BOD 20-01 says agencies should consider stating that reporters won't be paid, may link to a separate bug bounty program, and are not required to set one up.
Sources: office/cisa-bod-20-01-vdp-template.docx: lines 101, 121; cisa/bod-20-01.pdf: pages 3, 5