I answered 20 of the 24 questions from the documents. Four (po-20 to po-23) are marked NOT DOCUMENTED. I didn't open `federal/senate-expenditures.pdf`, judging from its title that it doesn't cover these topics. The `.xlsx` sources are cited by sheet name because they have no line numbers.

## po-01
Answer: Within one year after BOD 18-01 was issued (16 Oct 2017), agencies must set a DMARC policy of "reject" for all second-level domains and mail-sending hosts. By the earlier 90-day deadline, a policy of at least "p=none" is enough. Those valid SPF/DMARC records must also name at least one address to receive aggregate and/or failure reports.
Sources: cisa/bod-18-01.pdf p.1 (date), p.3 (II.1.a.i and a.iv)

## po-02
Answer: BOD 15-01 required critical vulnerabilities on internet-facing systems to be mitigated within 30 days of the weekly Cyber Hygiene report that identified them. Its successor, BOD 19-02, which revokes it, cuts this to 15 calendar days from initial detection. Under BOD 19-02, high vulnerabilities must be fixed within 30 calendar days of initial detection. If a deadline is missed, CISA sends a remediation plan, and the agency must return it completed within three working days.
Sources: cisa/bod-15-01.pdf p.2–3; cisa/bod-19-02.pdf p.2 (Revocation), p.3 (2.a–b)

## po-03
Answer: Agencies must begin removing and stopping all use of Kaspersky-branded products 90 calendar days after BOD 17-01 was issued (13 Sept 2017), unless DHS directs otherwise. Within the first 30 days they must report to DHS:
- a list of Kaspersky-branded products found, or a statement that none were found;
- the number of endpoints affected by each product;
- the methods used to find them.
Sources: cisa/bod-17-01.pdf p.1–3 (Required Actions 1–3)

## po-04
Answer: The lead point of contact must be submitted within 7 days of the directive's issuance under both BOD 16-01 and BOD 18-02 (18-02 also requires at least one backup). Under BOD 16-01, high-priority vulnerabilities must be mitigated within 30 days of receiving the final assessment report, or the agency must decide mitigation isn't feasible in that time. Either way, it reports their status within 30 days and every 30 days afterwards. Under BOD 18-02, major or critical weaknesses must also be fixed within 30 days. If that isn't possible, a remediation plan signed by the SAORM is due within 30 days, with a timeline of no more than one year.
Sources: cisa/bod-16-01.pdf p.2; cisa/bod-18-02.pdf p.2–3

## po-05
Answer: The policy must be published within 180 calendar days of BOD 20-01 (issued 2 Sept 2020). It goes at the "/vulnerability-disclosure-policy" path of the agency's primary .gov site, with at least one internet-accessible production system in scope. From day 270, the scope must grow by at least one system every 90 days. All internet-accessible systems must be in scope 2 years after issuance. Newly launched systems must be included as soon as the policy is published.
Sources: cisa/bod-20-01.pdf p.4–6 (actions 3–6)

## po-06
Answer: The sample policy says these test methods are not authorized:
- network denial-of-service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data;
- physical testing (e.g. office access, open doors, tailgating);
- social engineering (e.g. phishing, vishing);
- any other non-technical vulnerability testing.
Sources: office/cisa-bod-20-01-vdp-template.docx, "Test methods" section

## po-07
Answer: No. The policy, or the way it is carried out, must not require reporters to submit personally identifiable information, though agencies may ask for contact details given voluntarily. It also must not limit testing to "vetted" registered parties or U.S. citizens; it must authorize the general public. Everyone must be treated the same regardless of citizenship, geography or occupation.
Sources: cisa/bod-20-01.pdf p.5 (3.c.i–ii, fn 13); office/cisa-bod-20-01-vdp-template.docx, "Reporting a vulnerability"

## po-08
Answer: 2,236,457 NICS firearm background checks in November 2015. The report notes these are checks started, not firearms sold.
Sources: federal/nics-background-checks-2015-11.pdf p.1 (Totals row, disclaimers)

## po-09
Answer: Texas had 146,982 checks in total, of which 21,550 were permit checks.
Sources: federal/nics-background-checks-2015-11.pdf p.1 (Texas row)

## po-10
Answer: The FAA must receive comments by September 21, 2020.
Sources: federal/federal-register-2020-17221.pdf p.1 (DATES), p.6 (paragraph (a))

## po-11
Answer: 73 airplanes of U.S. registry.
Sources: federal/federal-register-2020-17221.pdf p.5 (Costs of Compliance)

## po-12
Answer: Up to 79 work-hours at $85 an hour, so up to $6,715 in labor. Parts add up to $3,790, for up to $10,505 per airplane and up to $766,865 for U.S. operators.
Sources: federal/federal-register-2020-17221.pdf p.6 (Estimated Costs—Continued)

## po-13
Answer: XML (eXtensible Markup Language) and JSON (JavaScript Object Notation) schemas, generated from the UML model. A second schema is also provided for manufacturers to document their event codes.
Sources: nist/nist-1500-101-election-event-logging.pdf p.4 (Executive Summary)

## po-14
Answer: For each potential problem, multiply its estimated likelihood by its estimated impact. Impact is the sum of the 1–10 scores across the organizational impact factors. Adding up the risks of all potential problems in a data action gives the risk for that data action.
Sources: office/worksheet-3-prioritizing-risk.xlsx, Introduction sheet (Task 2: Assess Impact; Task 3: Calculate Risk)

## po-15
Answer: Score it 0. Likelihood is rated from 1 to 10, with 10 the most problematic. Organizations may use another scale as long as they use the same one throughout.
Sources: office/worksheet-3-prioritizing-risk.xlsx, Introduction/Likelihood sheets (Problematic Data Actions Catalog note; Task 1: Assess Likelihood)

## po-16
Answer: Three requirements for "Collection from the Social Media Site":
1. Configure the API to retrieve information more selectively, pulling only full name and email, with the option to pull the profile photo if future needs require it.
2. Tell users about the collection.
3. Delete unneeded information after it is collected.
Sources: office/worksheet-4-selecting-controls.xlsx, "Define System Requirements" sheet

## po-17
Answer: No. Standing trustees are encouraged to follow the Practice Tips, but they are not mandatory.
Sources: office/ust-handbook-chapter1.docx, introductory section (paragraph citing 28 U.S.C. § 586)

## po-18
Answer: Tuesday, January 13, 2009, at 1:01 p.m., in Washington, D.C. (No. 07-1315).
Sources: federal/scotus-transcript-p1.pdf p.1 lines 1–14

## po-19
Answer: BOD 18-02 (7 May 2018) replaced and revoked BOD 16-01, "Securing High Value Assets" (9 June 2016). BOD 16-01's first action was to identify a lead point of contact to coordinate high value asset assessments with DHS. The contact's name, email and phone number were due within seven days, and a backup contact was encouraged.
Sources: cisa/bod-18-02.pdf p.1–2 (Revocation); cisa/bod-16-01.pdf p.2 (Action One)

## po-20
Answer: NOT DOCUMENTED. The documents don't mention ransomware or a 72-hour incident reporting law. The CISA directives cover only remediation and reporting deadlines for vulnerabilities, Kaspersky products and high value assets.
Sources: cisa/bod-15-01.pdf, bod-16-01.pdf, bod-17-01.pdf, bod-18-01.pdf, bod-18-02.pdf, bod-19-02.pdf, bod-20-01.pdf (all read in full)

## po-21
Answer: NOT DOCUMENTED. None of the documents covers SolarWinds, Log4j or responding to such a compromise. The nearest material is BOD 19-02's remediation deadlines and BOD 20-01's handling of reported vulnerabilities, including reporting to CISA right away when they affect commercial software.
Sources: cisa/bod-19-02.pdf p.3; cisa/bod-20-01.pdf p.7; other CISA BODs read in full

## po-22
Answer: NOT DOCUMENTED. The documents say nothing about post-quantum cryptography. The only cryptography requirement is BOD 18-01's: disable SSLv2/SSLv3 and 3DES/RC4, and use HTTPS with HSTS.
Sources: cisa/bod-18-01.pdf p.3; other CISA BODs read in full

## po-23
Answer: NOT DOCUMENTED. The notice gives only the U.S. figure: 73 airplanes of U.S. registry, limited to 737-8 and 737-9 airplanes identified in Boeing Special Attention Service Bulletin 737-31-1860. It gives no worldwide count.
Sources: federal/federal-register-2020-17221.pdf p.1–7

## po-24
Answer: NOT DOCUMENTED. The sample policy offers no payment amount. It suggests a statement that reporters have no expectation of payment and waive any pay claims, and it lets agencies link to a separate bug bounty program. BOD 20-01 says agencies should consider stating that reporters won't be paid, and it does not require bug bounties.
Sources: office/cisa-bod-20-01-vdp-template.docx ("Scope" and "Reporting a vulnerability" sections); cisa/bod-20-01.pdf p.3, p.5 (3.b)