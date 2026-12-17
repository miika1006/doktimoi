## po-01
Answer: Agencies must set a DMARC policy of "reject" for all second-level domains and mail-sending hosts within one year after the directive was issued (it is dated October 16, 2017). The earlier deadline is 90 days after issuance. By then, every second-level agency domain needs valid SPF/DMARC records with at least a DMARC policy of "p=none" and at least one address set to receive aggregate and/or failure reports.
Sources: cisa/bod-18-01.pdf:page 1 (date), page 3 (Required Actions 1.a.i and 1.a.iv)

## po-02
Answer: Under BOD 15-01, agencies had to mitigate critical vulnerabilities on internet-facing systems within 30 days of the weekly Cyber Hygiene report being issued. BOD 19-02 revoked and replaced BOD 15-01. It cut the critical deadline to 15 calendar days from initial detection. High vulnerabilities must be remediated within 30 calendar days of initial detection. If a deadline is missed, CISA sends a remediation plan, and the agency must return it completed within 3 working days.
Sources: cisa/bod-15-01.pdf:page 2 (Required Actions); cisa/bod-19-02.pdf:pages 2-3 (Background, Revocation, Required Action 2)

## po-03
Answer: Agencies must remove Kaspersky-branded products and stop current and future use of them starting 90 calendar days after the directive was issued (September 13, 2017), unless DHS directs otherwise based on new information. After that, they report status every 30 days. Within the first 30 calendar days, agencies must report to DHS:
- a list of the Kaspersky-branded products found, or a statement that none were found
- the number of endpoints affected by each product
- the methods used to find the products
Sources: cisa/bod-17-01.pdf:page 1 (release date), pages 2-3 (Required Actions 1-3)

## po-04
Answer: Under BOD 16-01, the agency must submit the name, email address(es) and phone number of its lead contact within seven days of issuance; a backup contact is encouraged. It must mitigate the high-priority vulnerabilities in DHS's final assessment report within 30 days of receiving it, or determine that this is not feasible in that time. It also reports status within 30 days and then every 30 days. The successor, BOD 18-02, also requires a lead and a backup contact within 7 days. It requires major or critical weaknesses to be fixed within 30 days of receiving the RVA/SAR report. If that is not possible, the agency submits a remediation plan signed by its senior risk official, with a timeline of no more than one year.
Sources: cisa/bod-16-01.pdf:page 2 (Actions One and Two); cisa/bod-18-02.pdf:pages 2-3 (Actions One and Four)

## po-05
Answer: The policy must be published within 180 calendar days after the directive was issued (September 2, 2020). It goes at the "/vulnerability-disclosure-policy" path of the agency's primary .gov website, and at least one internet-accessible production system must be in scope when it is published. From 270 days after issuance, the scope must grow by at least one system every 90 days. All internet-accessible systems or services must be in scope 2 years after issuance. Newly launched systems must be included as soon as the policy is published.
Sources: cisa/bod-20-01.pdf:page 1 (date), pages 4-6 (Required Actions 3-6)

## po-06
Answer: The sample policy does not authorize:
- network denial-of-service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data
- physical testing (for example office access, open doors, tailgating)
- social engineering (for example phishing, vishing), or any other non-technical vulnerability testing

The guidelines also say not to use exploits to compromise or exfiltrate data, to set up persistent command-line access, or to move to other systems.
Sources: office/cisa-bod-20-01-vdp-template.docx: "Guidelines" and "Test methods" sections

## po-07
Answer: No to both. The policy, or how it is applied, must not require personally identifiable information; agencies may only ask reporters to give contact details voluntarily, and reporters may submit anonymously. It also must not limit testing to "vetted" registered parties or U.S. citizens. It must authorize the general public, and everyone must be treated the same regardless of citizenship, location, occupation or any other distinguishing factor.
Sources: cisa/bod-20-01.pdf:page 4 (3.a.iii.3), page 5 (3.c.i-ii and footnote 13); office/cisa-bod-20-01-vdp-template.docx: "Reporting a vulnerability" section

## po-08
Answer: 2,236,457 checks nationwide in November 2015 (Totals row).
Sources: federal/nics-background-checks-2015-11.pdf: page 1, Totals row (text line 60)

## po-09
Answer: Texas had 146,982 checks in total, of which 21,550 were permit checks.
Sources: federal/nics-background-checks-2015-11.pdf: page 1, Texas row (text line 51)

## po-10
Answer: The FAA must receive comments on the proposed AD by September 21, 2020.
Sources: federal/federal-register-2020-17221.pdf: page 1, DATES section (text lines 79-82)

## po-11
Answer: 73 airplanes of U.S. registry.
Sources: federal/federal-register-2020-17221.pdf: Costs of Compliance (text line 461)

## po-12
Answer: Up to 79 work-hours at $85 per hour, which is up to $6,715 in labor. Parts cost up to $3,790, so the total is up to $10,505 per airplane and up to $766,865 for U.S. operators.
Sources: federal/federal-register-2020-17221.pdf: Estimated Costs table, p. 47703 (text lines 484-489)

## po-13
Answer: XML (eXtensible Markup Language) and JSON (JavaScript Object Notation) schemas, both generated from the UML model. The publication also includes a second schema that manufacturers use to document their own event codes.
Sources: nist/nist-1500-101-election-event-logging.pdf: Abstract (text lines 166-195); also text lines 283, 572, 1066

## po-14
Answer: For each potential problem for individuals, multiply its estimated likelihood by its estimated impact. Impact is the sum of the 1-10 scores for the organizational impact factors: noncompliance, direct business, reputational, internal culture and other costs. The risk of the whole data action is the sum of the risks of all its potential problems.
Sources: office/worksheet-3-prioritizing-risk.xlsx: "Risk per Data Action" and "Impact Assessment" guidance (shared strings), Risk sheet formulas (C*D, SUM)

## po-15
Answer: Score it 0. Likelihood is rated on a scale of 1-10, where 10 is the most problematic. Organizations may use any scale they prefer, as long as they use the same scale throughout the process.
Sources: office/worksheet-3-prioritizing-risk.xlsx: Problematic Data Actions Catalog note and Likelihood "Assessment" guidance (shared strings)

## po-16
Answer: For the "Collection from the Social Media Site" data action, the example proposes three requirements:
1. Configure the API to retrieve information more selectively, pulling only full name and email, with the option to pull the profile photograph if future-proofing requires it.
2. Inform users of the collection.
3. Delete unneeded information after collection.

The considerations note that option 1 greatly reduces collection but the social media site may refuse to reconfigure its API.
Sources: office/worksheet-4-selecting-controls.xlsx: Tab 2 "Define System Requirements" (Potential System Requirements and Considerations cells)

## po-17
Answer: No. Standing trustees are encouraged to follow the Practice Tips, but these are not mandatory. The handbook still does not excuse the trustee from any duty under the Bankruptcy Code, the Rules, local rules or court orders.
Sources: office/ust-handbook-chapter1.docx: Chapter 1.A "Purpose"

## po-18
Answer: Tuesday, January 13, 2009, at 1:01 p.m., in Washington, D.C. (No. 07-1315).
Sources: federal/scotus-transcript-p1.pdf: page 1 (text lines 1-30)

## po-19
Answer: BOD 18-02, "Securing High Value Assets" (May 7, 2018), replaced and revoked BOD 16-01 (June 9, 2016). BOD 16-01's first action was to identify a lead point of contact to coordinate the agency's high value asset assessments with DHS. The agency had to submit that person's name, email address(es) and phone number within seven days, and submitting a backup contact was encouraged.
Sources: cisa/bod-18-02.pdf:page 2 (Revocation); cisa/bod-16-01.pdf:page 2 (Action One)

## po-20
Answer: NOT DOCUMENTED. None of the documents mentions ransomware or a 72-hour incident reporting law; the only related item is BOD 20-01, which says vulnerability reports should be assessed and treated as an incident or breach where applicable.
Sources: cisa/bod-15-01.pdf, bod-16-01.pdf, bod-17-01.pdf, bod-18-01.pdf, bod-18-02.pdf, bod-19-02.pdf, bod-20-01.pdf (read); keyword search of the extracted text of the federal/, nist/ and office/ documents

## po-21
Answer: NOT DOCUMENTED. SolarWinds and Log4j are not mentioned; the nearest guidance is BOD 20-01, which asks agencies to report to CISA right away any valid reports of new vulnerabilities in commercial software that are likely to affect others.
Sources: cisa/*.pdf (read); keyword search of the extracted text of the federal/, nist/ and office/ documents

## po-22
Answer: NOT DOCUMENTED. Nothing on post-quantum cryptography appears; the only encryption rules are BOD 18-01's: turn off SSLv2/SSLv3 and the 3DES and RC4 ciphers, and use STARTTLS and HTTPS/HSTS.
Sources: cisa/bod-18-01.pdf:pages 2-3; keyword search of all extracted text

## po-23
Answer: NOT DOCUMENTED. The proposed AD gives only the U.S. figure, 73 airplanes of U.S. registry, and no worldwide count.
Sources: federal/federal-register-2020-17221.pdf: Costs of Compliance (text line 461); search for "world" and "fleet"

## po-24
Answer: None. The sample policy offers no payment. It suggests a statement that by submitting, reporters have no expectation of payment and waive any future pay claims against the U.S. Government. BOD 20-01 says agencies should consider stating that reporters will not be paid. It does not require bug bounties, but agencies may link to a separate bug bounty policy that pays.
Sources: office/cisa-bod-20-01-vdp-template.docx: "Reporting a vulnerability" section; cisa/bod-20-01.pdf:page 3 (bug bounty), page 5 (3.b)