## po-01
Answer: Agencies must set DMARC to "reject" for all second-level domains and mail-sending hosts within one year after the directive was issued. By the earlier deadline, within 90 days of issuance, a minimum policy of "p=none" is enough. It needs valid SPF/DMARC records on all second-level domains and at least one address defined to receive aggregate and/or failure reports. The directive is dated October 16, 2017, so by my calculation the deadlines are about October 16, 2018 and January 14, 2018.
Sources: cisa/bod-18-01.pdf:page:3:extracted-lines:1-47; cisa/bod-18-01.pdf:page:2:extracted-lines:12-17; cisa/bod-18-01.pdf:page:1:extracted-lines:5-37

## po-02
Answer: The deadline for critical vulnerabilities was halved, from 30 days to 15.
- **First directive (BOD 15-01):** mitigate within 30 days of issuance of the weekly Cyber Hygiene report. If that was not possible, the agency had to give DHS a detailed justification.
- **Successor (BOD 19-02):** remediate within 15 calendar days of initial detection.
- **High vulnerabilities (BOD 19-02):** remediate within 30 calendar days of initial detection.

Sources: cisa/bod-15-01.pdf:page:2:extracted-lines:35-47; cisa/bod-19-02.pdf:page:3:extracted-lines:1-8; cisa/bod-19-02.pdf:page:2:extracted-lines:25-29

## po-03
Answer: Removal and discontinuation of Kaspersky-branded products begins 90 calendar days after the directive was issued, unless DHS directs otherwise based on new information. It was issued September 13, 2017, so by my calculation that is about December 12, 2017. Within the first 30 calendar days, agencies must identify the products on all federal information systems and report to DHS:
- a list of the products found, or a statement that none were found
- the number of endpoints impacted by each product
- the methodologies used to identify them

Sources: cisa/bod-17-01.pdf:page:2:extracted-lines:20-50; cisa/bod-17-01.pdf:page:3:extracted-lines:1-20; cisa/bod-17-01.pdf:page:1:extracted-lines:5-31

## po-04
Answer: The agency must submit its lead contact and at least one backup within 7 days of the directive's issuance. It must fix major or critical weaknesses within 30 days of receiving the assessment (RVA and/or SAR) report, and notify DHS.
- **Exception:** if full remediation cannot be done in 30 days, the agency must submit a signed remediation plan within those 30 days. The plan's timeline may not exceed one year, and status reports are due every 30 days.
- **Earlier directive:** this is the current BOD 18-02. The revoked BOD 16-01 also set 7 days for the contact (a backup was only encouraged) and 30 days for "high-priority vulnerabilities", or a determination that mitigation was not feasible in that time. Unremediated high-priority findings from BOD 16-01 now count as major or critical weaknesses under BOD 18-02.

Sources: cisa/bod-18-02.pdf:page:2:extracted-lines:1-35; cisa/bod-18-02.pdf:page:3:extracted-lines:12-43; cisa/bod-18-02.pdf:page:4:extracted-lines:1-7; cisa/bod-16-01.pdf:page:2:extracted-lines:1-29

## po-05
Answer: The policy must be published within 180 calendar days after the directive's issuance, with at least one internet-accessible production system or service in scope. All internet-accessible systems or services must be in scope at 2 years after issuance. In between, newly launched systems must be included, and from 270 days the scope must grow by at least one system or service every 90 days.
Sources: cisa/bod-20-01.pdf:page:4:extracted-lines:20-46; cisa/bod-20-01.pdf:page:5:extracted-lines:22-37; cisa/bod-20-01.pdf:page:6:extracted-lines:1-2

## po-06
Answer: The template does not authorize:
- network denial of service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data
- physical testing (e.g. office access, open doors, tailgating), social engineering (e.g. phishing, vishing), or any other non-technical vulnerability testing

Services not expressly listed in the policy's scope are also not authorized for testing.
Sources: office/cisa-bod-20-01-vdp-template.docx:extracted-lines:48-53; office/cisa-bod-20-01-vdp-template.docx:extracted-lines:80-80

## po-07
Answer: No to both. The policy must not require personally identifiable information, though agencies may ask reporters to provide contact information voluntarily, and it must state that reports may be submitted anonymously. It must not limit testing solely to "vetted" registered parties or U.S. citizens; it must authorize the general public.
Sources: cisa/bod-20-01.pdf:page:5:extracted-lines:13-17; cisa/bod-20-01.pdf:page:5:extracted-lines:41-42; cisa/bod-20-01.pdf:page:4:extracted-lines:20-46

## po-08
Answer: 2,236,457. This counts background checks initiated through NICS, not firearms sold.
Sources: federal/nics-background-checks-2015-11.pdf:page:1:extracted-lines:62-63; federal/nics-background-checks-2015-11.pdf:page:1:extracted-lines:73-77

## po-09
Answer: Texas had 146,982 background checks in November 2015, of which 21,550 were permit checks.
Sources: federal/nics-background-checks-2015-11.pdf:page:1:extracted-lines:1-63

## po-10
Answer: September 21, 2020. The FAA will consider later comments only if it can do so without incurring expense or delay.
Sources: federal/federal-register-2020-17221.pdf:page:1:extracted-lines:24-83; federal/federal-register-2020-17221.pdf:page:1:extracted-lines:160-175; federal/federal-register-2020-17221.pdf:page:6:extracted-lines:134-139

## po-11
Answer: 73 airplanes of U.S. registry (FAA estimate).
Sources: federal/federal-register-2020-17221.pdf:page:5:extracted-lines:193-205

## po-12
Answer: Up to 79 work-hours per airplane at $85 per hour, i.e. up to $6,715 in labor. Parts (up to $3,790) are extra, for a total of up to $10,505 per airplane.
Sources: federal/federal-register-2020-17221.pdf:page:6:extracted-lines:1-13

## po-13
Answer: XML and JSON schemas, both generated from the UML model.
Sources: nist/nist-1500-101-election-event-logging.pdf:page:6:extracted-lines:4-11; nist/nist-1500-101-election-event-logging.pdf:page:9:extracted-lines:1-8; nist/nist-1500-101-election-event-logging.pdf:page:32:extracted-lines:1-16

## po-14
Answer: Risk per potential problem = estimated likelihood × estimated impact, where impact is the sum of the scores for the organizational impact factors. Risk per data action = the sum of the risks of all its potential problems. In the worksheet's example, 7×23=161, 2×25=50 and 6×28=168, which add up to 379.
Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-22; office/worksheet-3-prioritizing-risk.xlsx:Impact!rows:5-6

## po-15
Answer: Score it 0. Likelihood is rated on a scale from 1 to 10, with 10 being most problematic. Organizations may use any scale they prefer, as long as they use the same one throughout the process.
Sources: office/worksheet-3-prioritizing-risk.xlsx:Likelihood!rows:1-12

## po-16
Answer: The example lists three potential system requirements:
1. Configure the API to enable more granular retrieval of information and pull full name and email only. Enable the capability to pull the profile photograph if future proofing requires it.
2. Inform users of the collection.
3. Delete unneeded information after collection.

The example's considerations note that the social media site may refuse to reconfigure the API.
Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:9-14

## po-17
Answer: No. Standing trustees are encouraged to follow the Practice Tips identified in the Handbook, but they are not considered mandatory.
Sources: office/ust-handbook-chapter1.docx:extracted-lines:9-9

## po-18
Answer: Tuesday, January 13, 2009 (at 1:01 p.m., No. 07-1315).
Sources: federal/scotus-transcript-p1.pdf:page:1:extracted-lines:1-33

## po-19
Answer: BOD 18-02, "Securing High Value Assets" (May 7, 2018), superseded and revoked BOD 16-01 (June 9, 2016). The first action in BOD 16-01 was to identify a lead point of contact for coordinating high value asset assessments with DHS. Agencies had to submit that person's name, email address(es) and phone number within seven days of issuance; a backup contact was encouraged.
Sources: cisa/bod-18-02.pdf:page:2:extracted-lines:1-4; cisa/bod-18-02.pdf:page:1:extracted-lines:5-37; cisa/bod-16-01.pdf:page:2:extracted-lines:1-10

## po-20
Answer: NOT DOCUMENTED
The documents do not mention ransomware or a 72-hour incident reporting law; the closest text only says that the impact of vulnerabilities reported under a disclosure policy is to be assessed and treated as an incident/breach, as applicable.
Sources: cisa/bod-20-01.pdf:page:6:extracted-lines:20-28

## po-21
Answer: NOT DOCUMENTED
The documents mention neither SolarWinds nor Log4j; they only give general deadlines for remediating critical (15 days) and high (30 days) vulnerabilities found by scanning internet-accessible systems.
Sources: cisa/bod-19-02.pdf:page:3:extracted-lines:1-8; cisa/bod-15-01.pdf:page:2:extracted-lines:20-47

## po-22
Answer: NOT DOCUMENTED
The documents do not mention post-quantum encryption; on cryptography, the email and web directive only requires STARTTLS and HTTPS and the disabling of SSLv2, SSLv3, 3DES and RC4.
Sources: cisa/bod-18-01.pdf:page:3:extracted-lines:1-47

## po-23
Answer: NOT DOCUMENTED
I found no worldwide figure; the proposed rule only estimates 73 affected airplanes of U.S. registry and defines the affected 737-8 and 737-9 airplanes by reference to Boeing Special Attention Service Bulletin 737–31–1860.
Sources: federal/federal-register-2020-17221.pdf:page:5:extracted-lines:193-205; federal/federal-register-2020-17221.pdf:page:5:extracted-lines:93-115; federal/federal-register-2020-17221.pdf:page:6:extracted-lines:141-160

## po-24
Answer: NOT DOCUMENTED
I found no payment amount in the sample policy; the related directive says agencies should consider stating that reporters will not receive payment and waive any claims to compensation, and may link to a separate bug bounty policy if applicable.
Sources: cisa/bod-20-01.pdf:page:5:extracted-lines:9-13; office/cisa-bod-20-01-vdp-template.docx:extracted-lines:1-10; office/cisa-bod-20-01-vdp-template.docx:extracted-lines:96-96