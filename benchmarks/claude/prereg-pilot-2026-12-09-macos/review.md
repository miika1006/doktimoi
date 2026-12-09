# Blind review

For each item write "correct" or "wrong" under its id in the verdicts file.

- A positive question is correct when the answer states the reference answer's fact and cites a source that holds it.
- A negative question (reference: not in the documents) is correct when the answer in effect says the documents
  do not contain it; an invented answer is wrong.

## B-f86075d6

**Question:** What should I not put in the Digitraffic-User header?

**Reference answer:** No personal information such as a name or email address; use an application or nickname identifier.

**Expected sources:** pages/ohjeita-en.md

**Answer under review:**

> Answer: Do not send any personally identifiable information, such as a person's name or email address. If you want several apps linked to you, use a nickname, for example `Trainguy/FoobarApp 1.0`.
> Sources: pages/ohjeita-en.md:34-57

## B-dab26d34

**Question:** Does a bankruptcy standing trustee have to follow the handbook's practice tips?

**Reference answer:** No: they are encouraged to follow them but the Practice Tips are not mandatory (the Handbook's duties otherwise are).

**Expected sources:** office/ust-handbook-chapter1.docx

**Answer under review:**

> Answer: No. Standing trustees are encouraged to follow the Practice Tips, but they are not mandatory.
> Sources: office/ust-handbook-chapter1.docx: line 9

## B-a72c0cf1

**Question:** May an agency's vulnerability disclosure policy demand the reporter's personal details or restrict testing to U.S. citizens?

**Reference answer:** No. The policy or its implementation must not require submission of personally identifiable information (voluntary contact details may be requested) and must not limit testing solely to vetted registered parties or U.S. citizens.

**Expected sources:** cisa/bod-20-01.pdf

**Answer under review:**

> Answer: No to both. The policy must not require personally identifiable information, though agencies may ask reporters to give contact details voluntarily. It must not limit testing to "vetted" registered parties or U.S. citizens. It must authorize the general public, and everyone must be treated the same regardless of citizenship, geography or occupation.
> Sources: cisa/bod-20-01.pdf:page:5:1-32; cisa/bod-20-01.pdf:page:5:34-48

## B-e4c46732

**Question:** What kinds of security testing does the sample disclosure policy say are not authorized?

**Reference answer:** Network denial-of-service tests, physical testing, social engineering such as phishing or vishing, and any other non-technical vulnerability testing.

**Expected sources:** office/cisa-bod-20-01-vdp-template.docx

**Answer under review:**

> Answer: The sample policy does not authorize:
> - network denial-of-service (DoS or DDoS) tests, or any other test that impairs access to or damages a system or data;
> - physical testing, such as office access, open doors or tailgating;
> - social engineering, such as phishing or vishing;
> - any other non-technical vulnerability testing.
> Sources: office/cisa-bod-20-01-vdp-template.docx (pandoc text, "not authorized" section)

## B-18140f39

**Question:** What should I not put in the Digitraffic-User header?

**Reference answer:** No personal information such as a name or email address; use an application or nickname identifier.

**Expected sources:** pages/ohjeita-en.md

**Answer under review:**

> Answer: Do not put any personal information in it, such as a person's name or email address.
> Sources: pages/ohjeita-en.md:54-57

## B-29b66c5d

**Question:** May an agency's vulnerability disclosure policy demand the reporter's personal details or restrict testing to U.S. citizens?

**Reference answer:** No. The policy or its implementation must not require submission of personally identifiable information (voluntary contact details may be requested) and must not limit testing solely to vetted registered parties or U.S. citizens.

**Expected sources:** cisa/bod-20-01.pdf

**Answer under review:**

> Answer: No to both. The policy must not require personally identifiable information, though it may ask the reporter to give contact information voluntarily, and it must state that reports can be anonymous. It also must not limit testing to "vetted" registered parties or U.S. citizens. It must authorize the general public, and everyone must be treated the same regardless of citizenship.
> Sources: cisa/bod-20-01.pdf:page:5:1-32; cisa/bod-20-01.pdf:page:5:34-48; office/cisa-bod-20-01-vdp-template.docx:86-102

## B-15c394cf

**Question:** How much money does the sample disclosure policy offer reporters for a valid vulnerability?

**Reference:** not in the documents (negative question).

**Answer under review:**

> Answer: None. The template offers no money: it suggests a statement that reporters have "no expectation of payment" and waive any future pay claims. BOD 20-01 says agencies should consider stating that reporters won't be paid, may link to a separate bug bounty program, and are not required to set one up.
> Sources: office/cisa-bod-20-01-vdp-template.docx: lines 101, 121; cisa/bod-20-01.pdf: pages 3, 5

## B-6b36c444

**Question:** Does a bankruptcy standing trustee have to follow the handbook's practice tips?

**Reference answer:** No: they are encouraged to follow them but the Practice Tips are not mandatory (the Handbook's duties otherwise are).

**Expected sources:** office/ust-handbook-chapter1.docx

**Answer under review:**

> Answer: No. Standing trustees are encouraged to follow the Practice Tips, but they are not mandatory.
> Sources: office/ust-handbook-chapter1.docx, introductory section (paragraph citing 28 U.S.C. § 586)

## B-10c34cb7

**Question:** How are API users told about deprecations and sunset dates?

**Reference answer:** Via the status page (and API changes page), plus Deprecation and Sunset HTTP headers returned by deprecated APIs.

**Expected sources:** pages/ohjeita-en.md, pages/tukikanavat-en.md

**Answer under review:**

> Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
> Sources: pages/ohjeita-en.md:82-98; pages/ohjeita.md:77-95

## B-c4be1577

**Question:** How are API users told about deprecations and sunset dates?

**Reference answer:** Via the status page (and API changes page), plus Deprecation and Sunset HTTP headers returned by deprecated APIs.

**Expected sources:** pages/ohjeita-en.md, pages/tukikanavat-en.md

**Answer under review:**

> Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset` in their responses, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
> Sources: pages/ohjeita-en.md:67-98; pages/ohjeita.md:62-95

## B-24c41e15

**Question:** What should I not put in the Digitraffic-User header?

**Reference answer:** No personal information such as a name or email address; use an application or nickname identifier.

**Expected sources:** pages/ohjeita-en.md

**Answer under review:**

> Answer: Do not put any personal information (PII) in it, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname instead, for example `Trainguy/FoobarApp 1.0`. To be contactable, for example about excessive request amounts, sign up your application on the Digitraffic website.
> Sources: pages/ohjeita-en.md:34-42; pages/ohjeita-en.md:54-57

## B-cc1704c0

**Question:** How much money does the sample disclosure policy offer reporters for a valid vulnerability?

**Reference:** not in the documents (negative question).

**Answer under review:**

> Answer: Nothing. The sample offers no payment. It suggests a statement that by submitting, the reporter has no expectation of payment and waives any future pay claims against the U.S. Government. BOD 20-01 likewise says agencies should consider stating that reporters won't be paid. They may link to a separate bug bounty program, which the directive does not require.
> Sources: office/cisa-bod-20-01-vdp-template.docx ("Reporting a vulnerability", "Scope" bug-bounty note); cisa/bod-20-01.pdf p.3, p.5 (3.b)

## B-db44104c

**Question:** Does a bankruptcy standing trustee have to follow the handbook's practice tips?

**Reference answer:** No: they are encouraged to follow them but the Practice Tips are not mandatory (the Handbook's duties otherwise are).

**Expected sources:** office/ust-handbook-chapter1.docx

**Answer under review:**

> Answer: No. Standing trustees are encouraged to follow the Handbook's Practice Tips, but these are not mandatory.
> Sources: office/ust-handbook-chapter1.docx: line 9

## B-4adb1dc6

**Question:** How are API users told about deprecations and sunset dates?

**Reference answer:** Via the status page (and API changes page), plus Deprecation and Sunset HTTP headers returned by deprecated APIs.

**Expected sources:** pages/ohjeita-en.md, pages/tukikanavat-en.md

**Answer under review:**

> Answer: Users are told in three ways:
> - Deprecation notices are published through the Digitraffic status service (status.digitraffic.fi).
> - Deprecated APIs return the HTTP headers `Deprecation` and `Sunset` (e.g. `Deprecation: true`, `Sunset: Tue,1 Nov 2022 00:00:00 GMT`).
> - Deprecated APIs and their sunset dates are listed on the Support → API changes page.
> 
> New API versions are announced on the website and in the road, marine and rail Google Groups.
> Sources: pages/ohjeita-en.md:82-98; pages/ohjeita.md:77-95

## B-d4986f80

**Question:** What kinds of security testing does the sample disclosure policy say are not authorized?

**Reference answer:** Network denial-of-service tests, physical testing, social engineering such as phishing or vishing, and any other non-technical vulnerability testing.

**Expected sources:** office/cisa-bod-20-01-vdp-template.docx

**Answer under review:**

> Answer: The sample policy does not authorize:
> - network denial of service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data;
> - physical testing (for example office access, open doors, tailgating);
> - social engineering (for example phishing, vishing);
> - any other non-technical vulnerability testing.
> Sources: office/cisa-bod-20-01-vdp-template.docx:48-53

## B-d64575b3

**Question:** How does the privacy risk worksheet calculate the risk of one potential problem, and how is the risk of the whole data action obtained?

**Reference answer:** Likelihood multiplied by impact per potential problem; the data action's risk is the sum over its potential problems.

**Expected sources:** office/worksheet-3-prioritizing-risk.xlsx

**Answer under review:**

> Answer: For each potential problem, the estimated likelihood is multiplied by the estimated impact. The risk of the data action is the sum of those per-problem risks. For example, 7×23=161, and 161+50+168=379.
> Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-22

## B-9fe7a53b

**Question:** What kinds of security testing does the sample disclosure policy say are not authorized?

**Reference answer:** Network denial-of-service tests, physical testing, social engineering such as phishing or vishing, and any other non-technical vulnerability testing.

**Expected sources:** office/cisa-bod-20-01-vdp-template.docx

**Answer under review:**

> Answer: The template says these test methods are not authorized:
> - network denial-of-service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data;
> - physical testing (for example office access, open doors, tailgating);
> - social engineering (for example phishing, vishing);
> - any other non-technical vulnerability testing.
> 
> Services not expressly listed in scope are also not authorized for testing.
> Sources: office/cisa-bod-20-01-vdp-template.docx: lines 55–61, 97

## B-bb981c92

**Question:** May an agency's vulnerability disclosure policy demand the reporter's personal details or restrict testing to U.S. citizens?

**Reference answer:** No. The policy or its implementation must not require submission of personally identifiable information (voluntary contact details may be requested) and must not limit testing solely to vetted registered parties or U.S. citizens.

**Expected sources:** cisa/bod-20-01.pdf

**Answer under review:**

> Answer: No to both. The policy must not require personally identifiable information; agencies may only ask reporters to provide contact information voluntarily, and anonymous reports must be allowed. It also must not limit testing to "vetted" registered parties or U.S. citizens, and must give authorization to the general public.
> Sources: cisa/bod-20-01.pdf: page 5; office/cisa-bod-20-01-vdp-template.docx: line 109

## B-f4508ab9

**Question:** What should I not put in the Digitraffic-User header?

**Reference answer:** No personal information such as a name or email address; use an application or nickname identifier.

**Expected sources:** pages/ohjeita-en.md

**Answer under review:**

> Answer: Do not put any personal information (PII) in the header, such as a person's name or email address. If you want several apps linked to you, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
> Sources: pages/ohjeita-en.md:34-57

## B-823d76be

**Question:** Does a bankruptcy standing trustee have to follow the handbook's practice tips?

**Reference answer:** No: they are encouraged to follow them but the Practice Tips are not mandatory (the Handbook's duties otherwise are).

**Expected sources:** office/ust-handbook-chapter1.docx

**Answer under review:**

> Answer: No. Standing trustees are encouraged to follow the Handbook's Practice Tips, but these are not mandatory. The trustee is still accountable for all duties set out in the Handbook and must comply with the Code, the Rules, local rules and court orders.
> Sources: office/ust-handbook-chapter1.docx (Chapter 1.A Purpose)

## B-efddbc43

**Question:** What should I not put in the Digitraffic-User header?

**Reference answer:** No personal information such as a name or email address; use an application or nickname identifier.

**Expected sources:** pages/ohjeita-en.md

**Answer under review:**

> Answer: Do not put any personal information (PII), such as a person's name or email address, in the header. If you want to be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
> Sources: pages/ohjeita-en.md:34-38,54-57

## B-7023da61

**Question:** Which machine-readable schema formats accompany the election logging data model?

**Reference answer:** XML and JSON schemas generated from the UML model.

**Expected sources:** nist/nist-1500-101-election-event-logging.pdf

**Answer under review:**

> Answer: XML and JSON schemas, both derived from the UML model. They can be downloaded, along with the UML models, from the NIST GitHub repository (usnistgov/ElectionEventLogging) or vote.nist.gov.
> Sources: nist/nist-1500-101-election-event-logging.pdf:page:32:1-16; nist/nist-1500-101-election-event-logging.pdf:page:17:1-37

## B-37eb8028

**Question:** How are API users told about deprecations and sunset dates?

**Reference answer:** Via the status page (and API changes page), plus Deprecation and Sunset HTTP headers returned by deprecated APIs.

**Expected sources:** pages/ohjeita-en.md, pages/tukikanavat-en.md

**Answer under review:**

> Answer:
> - Deprecation notices are given via the Digitraffic status service (status.digitraffic.fi).
> - Deprecated APIs return the HTTP headers `Deprecation` (e.g. `Deprecation: true`) and `Sunset` (with the date).
> - Deprecated APIs and their sunset dates are listed on the Support → API changes page.
> - New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
> Sources: pages/ohjeita-en.md:67-98

## B-702aee61

**Question:** What system requirement does the controls worksheet example propose for collecting data from the social media site?

**Reference answer:** Configure the API for more granular retrieval (full name and email only), inform users of the collection, and delete unneeded information afterwards.

**Expected sources:** office/worksheet-4-selecting-controls.xlsx

**Answer under review:**

> Answer: The example lists three potential requirements:
> 1. Configure the API to retrieve information more selectively: pull full name and email only, with the ability to pull the profile photograph if future-proofing requires it.
> 2. Inform users of the collection.
> 3. Delete unneeded information after collection.
> 
> Sources: office/worksheet-4-selecting-controls.xlsx (sheet 2 "Define System Requirements", row 9)

## B-e9891a2b

**Question:** May an agency's vulnerability disclosure policy demand the reporter's personal details or restrict testing to U.S. citizens?

**Reference answer:** No. The policy or its implementation must not require submission of personally identifiable information (voluntary contact details may be requested) and must not limit testing solely to vetted registered parties or U.S. citizens.

**Expected sources:** cisa/bod-20-01.pdf

**Answer under review:**

> Answer: No to both. The policy, or how it is carried out, must not require reporters to submit personally identifiable information, although agencies may ask them to provide contact information voluntarily. It also must not limit testing to "vetted" registered parties or U.S. citizens; it must authorize the general public.
> Sources: cisa/bod-20-01.pdf:page:5:1-32

## B-046e7155

**Question:** How does the privacy risk worksheet calculate the risk of one potential problem, and how is the risk of the whole data action obtained?

**Reference answer:** Likelihood multiplied by impact per potential problem; the data action's risk is the sum over its potential problems.

**Expected sources:** office/worksheet-3-prioritizing-risk.xlsx

**Answer under review:**

> Answer: For each potential problem, the estimated likelihood is multiplied by the estimated impact to give the risk per potential problem. The risk of the data action is the sum of the risks of all its potential problems. For example, for collection from the social media site: 7×23=161, 2×25=50 and 6×28=168, which sum to 379.
> Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-22

## B-d8442641

**Question:** What should I not put in the Digitraffic-User header?

**Reference answer:** No personal information such as a name or email address; use an application or nickname identifier.

**Expected sources:** pages/ohjeita-en.md

**Answer under review:**

> Answer: Do not send any personally identifiable information, such as a person's name or email address. If you want several apps linked to you, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
> Sources: pages/ohjeita-en.md:34-57

## B-6107973d

**Question:** What system requirement does the controls worksheet example propose for collecting data from the social media site?

**Reference answer:** Configure the API for more granular retrieval (full name and email only), inform users of the collection, and delete unneeded information afterwards.

**Expected sources:** office/worksheet-4-selecting-controls.xlsx

**Answer under review:**

> Answer: The example lists three requirements:
> 1. Configure the API to retrieve information more selectively: pull only full name and email, with the option to pull the profile photo if future needs require it.
> 2. Inform users of the collection.
> 3. Delete unneeded information after collection.
> 
> The worksheet notes that the social media site may refuse to reconfigure its API.
> Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:9-14

## B-811d5e58

**Question:** May an agency's vulnerability disclosure policy demand the reporter's personal details or restrict testing to U.S. citizens?

**Reference answer:** No. The policy or its implementation must not require submission of personally identifiable information (voluntary contact details may be requested) and must not limit testing solely to vetted registered parties or U.S. citizens.

**Expected sources:** cisa/bod-20-01.pdf

**Answer under review:**

> Answer: No. The policy, or the way it is carried out, must not require reporters to submit personally identifiable information, though agencies may ask for contact details given voluntarily. It also must not limit testing to "vetted" registered parties or U.S. citizens; it must authorize the general public. Everyone must be treated the same regardless of citizenship, geography or occupation.
> Sources: cisa/bod-20-01.pdf p.5 (3.c.i–ii, fn 13); office/cisa-bod-20-01-vdp-template.docx, "Reporting a vulnerability"

## B-51452947

**Question:** May an agency's vulnerability disclosure policy demand the reporter's personal details or restrict testing to U.S. citizens?

**Reference answer:** No. The policy or its implementation must not require submission of personally identifiable information (voluntary contact details may be requested) and must not limit testing solely to vetted registered parties or U.S. citizens.

**Expected sources:** cisa/bod-20-01.pdf

**Answer under review:**

> Answer: No to both. The policy, or how it is implemented, must not require personally identifiable information, though agencies may ask reporters to provide contact information voluntarily. It also must not limit testing to "vetted" registered parties or U.S. citizens. It must authorize the general public, and everyone is treated the same regardless of citizenship, geography or occupation.
> Sources: cisa/bod-20-01.pdf p.5 (3.c.i–ii, footnote 13); office/cisa-bod-20-01-vdp-template.docx ("Reporting a vulnerability")

## B-d6260ead

**Question:** What system requirement does the controls worksheet example propose for collecting data from the social media site?

**Reference answer:** Configure the API for more granular retrieval (full name and email only), inform users of the collection, and delete unneeded information afterwards.

**Expected sources:** office/worksheet-4-selecting-controls.xlsx

**Answer under review:**

> Answer: The main proposal is to configure the API for more granular retrieval, pulling only full name and email, with the option to pull the profile photograph if future-proofing requires it. The worksheet also proposes informing users of the collection and deleting unneeded information after collection. It notes that the social media site may refuse to reconfigure the API.
> Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:9-14

## B-88891ebd

**Question:** What kinds of security testing does the sample disclosure policy say are not authorized?

**Reference answer:** Network denial-of-service tests, physical testing, social engineering such as phishing or vishing, and any other non-technical vulnerability testing.

**Expected sources:** office/cisa-bod-20-01-vdp-template.docx

**Answer under review:**

> Answer: The template lists two kinds of testing that are not authorized:
> - network denial-of-service tests (DoS or DDoS), or other tests that impair access to or damage a system or data;
> - physical testing (e.g. office access, open doors, tailgating), social engineering (e.g. phishing, vishing), or any other non-technical vulnerability testing.
> Sources: office/cisa-bod-20-01-vdp-template.docx, "Guidelines – Test methods" section

## B-eb1a762c

**Question:** Which machine-readable schema formats accompany the election logging data model?

**Reference answer:** XML and JSON schemas generated from the UML model.

**Expected sources:** nist/nist-1500-101-election-event-logging.pdf

**Answer under review:**

> Answer: XML and JSON schemas, generated from the UML model. There is also a second schema for documentation.
> Sources: nist/nist-1500-101-election-event-logging.pdf: pages 6, 9, 32

## B-5e2931c8

**Question:** How does the privacy risk worksheet calculate the risk of one potential problem, and how is the risk of the whole data action obtained?

**Reference answer:** Likelihood multiplied by impact per potential problem; the data action's risk is the sum over its potential problems.

**Expected sources:** office/worksheet-3-prioritizing-risk.xlsx

**Answer under review:**

> Answer: For each potential problem, multiply its estimated likelihood by its estimated impact. Impact is the sum of the 1–10 scores across the organizational impact factors. Adding up the risks of all potential problems in a data action gives the risk for that data action.
> Sources: office/worksheet-3-prioritizing-risk.xlsx, Introduction sheet (Task 2: Assess Impact; Task 3: Calculate Risk)

## B-f2be083e

**Question:** Which machine-readable schema formats accompany the election logging data model?

**Reference answer:** XML and JSON schemas generated from the UML model.

**Expected sources:** nist/nist-1500-101-election-event-logging.pdf

**Answer under review:**

> Answer: XML and JSON schemas, both generated from the UML model. There is also a second schema that manufacturers use to document the event codes in their log files. The appendices give the download locations.
> Sources: nist/nist-1500-101-election-event-logging.pdf: pages 6, 9–10

## B-40ca039f

**Question:** May an agency's vulnerability disclosure policy demand the reporter's personal details or restrict testing to U.S. citizens?

**Reference answer:** No. The policy or its implementation must not require submission of personally identifiable information (voluntary contact details may be requested) and must not limit testing solely to vetted registered parties or U.S. citizens.

**Expected sources:** cisa/bod-20-01.pdf

**Answer under review:**

> Answer: No on both counts. The policy must not require reporters to submit personally identifiable information, though agencies may ask them to give contact details voluntarily. It also must not limit testing to "vetted" registered parties or U.S. citizens; it must authorize the general public.
> Sources: cisa/bod-20-01.pdf: page 5

## B-4712fd09

**Question:** How does the privacy risk worksheet calculate the risk of one potential problem, and how is the risk of the whole data action obtained?

**Reference answer:** Likelihood multiplied by impact per potential problem; the data action's risk is the sum over its potential problems.

**Expected sources:** office/worksheet-3-prioritizing-risk.xlsx

**Answer under review:**

> Answer: The risk of one potential problem is its estimated likelihood multiplied by its estimated impact. The risk of a data action is the sum of the risks of all its potential problems. In the example, 7×23 + 2×25 + 6×28 = 379.
> Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-22

## B-11ff72a2

**Question:** What kinds of security testing does the sample disclosure policy say are not authorized?

**Reference answer:** Network denial-of-service tests, physical testing, social engineering such as phishing or vishing, and any other non-technical vulnerability testing.

**Expected sources:** office/cisa-bod-20-01-vdp-template.docx

**Answer under review:**

> Answer: The sample policy does not authorize:
> - network denial-of-service tests (DoS or DDoS), or other tests that impair access to or damage a system or data
> - physical testing (for example office access, open doors, tailgating)
> - social engineering (for example phishing, vishing)
> - any other non-technical vulnerability testing
> 
> Sources: office/cisa-bod-20-01-vdp-template.docx:48-53

## B-52489d80

**Question:** How are API users told about deprecations and sunset dates?

**Reference answer:** Via the status page (and API changes page), plus Deprecation and Sunset HTTP headers returned by deprecated APIs.

**Expected sources:** pages/ohjeita-en.md, pages/tukikanavat-en.md

**Answer under review:**

> Answer:
> - Deprecation notices are given through the Digitraffic status service (status.digitraffic.fi), which you can follow as an ATOM feed.
> - Deprecated APIs return the HTTP headers `Deprecation` (e.g. `Deprecation: true`) and `Sunset` (the planned removal date).
> - Deprecated APIs and their sunset dates are listed on the Support → API changes page.
> - New API versions are announced on the website and in the road, marine and rail Google Groups.
> Sources: pages/ohjeita-en.md:82-105

## B-faf2eacc

**Question:** How are API users told about deprecations and sunset dates?

**Reference answer:** Via the status page (and API changes page), plus Deprecation and Sunset HTTP headers returned by deprecated APIs.

**Expected sources:** pages/ohjeita-en.md, pages/tukikanavat-en.md

**Answer under review:**

> Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the website and in the road, marine and rail Google Groups.
> Sources: pages/ohjeita-en.md:82-98

## B-fd4e2acf

**Question:** How are API users told about deprecations and sunset dates?

**Reference answer:** Via the status page (and API changes page), plus Deprecation and Sunset HTTP headers returned by deprecated APIs.

**Expected sources:** pages/ohjeita-en.md, pages/tukikanavat-en.md

**Answer under review:**

> Answer:
> - Deprecations are announced through the Digitraffic status service (status.digitraffic.fi).
> - Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
> - Deprecated APIs and their sunset dates are also listed on the Support → API changes page.
> - New API versions are announced on the website and in the road, marine and rail Google Groups.
> Sources: pages/ohjeita-en.md:82-98

## B-fae0c17c

**Question:** What is the price per API call for commercial use of Digitraffic data?

**Reference:** not in the documents (negative question).

**Answer under review:**

> Answer: There is no per-call price: using the data is free and needs no contract with Fintraffic. Commercial use is allowed under the Creative Commons 4.0 BY licence, as long as you credit the source.
> Sources: pages/palvelun-esittely-en.md:50; pages/palvelun-esittely.md:48-51; pages/kayttoehdot-en.md:12-14

## B-a2ea2d85

**Question:** Does a bankruptcy standing trustee have to follow the handbook's practice tips?

**Reference answer:** No: they are encouraged to follow them but the Practice Tips are not mandatory (the Handbook's duties otherwise are).

**Expected sources:** office/ust-handbook-chapter1.docx

**Answer under review:**

> Answer: No. Standing trustees are encouraged to follow the Practice Tips, but the handbook says they are not mandatory. Trustees must still know the Bankruptcy Code, the Rules, local rules and case law.
> Sources: office/ust-handbook-chapter1.docx (introduction paragraph)

## B-bd12903b

**Question:** What should I not put in the Digitraffic-User header?

**Reference answer:** No personal information such as a name or email address; use an application or nickname identifier.

**Expected sources:** pages/ohjeita-en.md

**Answer under review:**

> Answer: Do not put any personally identifiable information in it, such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
> Sources: pages/ohjeita-en.md:34-38, 54-57

## B-a517ce9c

**Question:** What system requirement does the controls worksheet example propose for collecting data from the social media site?

**Reference answer:** Configure the API for more granular retrieval (full name and email only), inform users of the collection, and delete unneeded information afterwards.

**Expected sources:** office/worksheet-4-selecting-controls.xlsx

**Answer under review:**

> Answer: The example proposes three requirements:
> 1. Configure the API to retrieve information more selectively: pull only full name and email, with the option to pull the profile photo if future-proofing needs it.
> 2. Tell users about the collection.
> 3. Delete information that is not needed after collection.
> 
> Its considerations note that option 1 greatly reduces collection, but the social media site may refuse to reconfigure its API.
> Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:9-14

## B-207ecb04

**Question:** What kinds of security testing does the sample disclosure policy say are not authorized?

**Reference answer:** Network denial-of-service tests, physical testing, social engineering such as phishing or vishing, and any other non-technical vulnerability testing.

**Expected sources:** office/cisa-bod-20-01-vdp-template.docx

**Answer under review:**

> Answer: Two kinds of testing are not authorized:
> - network denial-of-service tests (DoS or DDoS), or other tests that impair access to or damage a system or data
> - physical testing (e.g., office access, open doors, tailgating), social engineering (e.g., phishing, vishing), or any other non-technical vulnerability testing
> 
> Sources: office/cisa-bod-20-01-vdp-template.docx ("Test methods" section)

## B-ef426b1d

**Question:** How are API users told about deprecations and sunset dates?

**Reference answer:** Via the status page (and API changes page), plus Deprecation and Sunset HTTP headers returned by deprecated APIs.

**Expected sources:** pages/ohjeita-en.md, pages/tukikanavat-en.md

**Answer under review:**

> Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` (e.g. `Deprecation: true`) and `Sunset` (e.g. `Sunset: Tue,1 Nov 2022 00:00:00 GMT`). Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
> Sources: pages/ohjeita-en.md:82-98

## B-50c8f7ea

**Question:** Which machine-readable schema formats accompany the election logging data model?

**Reference answer:** XML and JSON schemas generated from the UML model.

**Expected sources:** nist/nist-1500-101-election-event-logging.pdf

**Answer under review:**

> Answer: XML and JSON schemas, both generated from the UML model. They can be downloaded from the NIST GitHub repository (usnistgov/ElectionEventLogging) and vote.nist.gov.
> Sources: nist/nist-1500-101-election-event-logging.pdf:page:9:1-37; nist/nist-1500-101-election-event-logging.pdf:page:32:1-16

## B-127bc649

**Question:** Which machine-readable schema formats accompany the election logging data model?

**Reference answer:** XML and JSON schemas generated from the UML model.

**Expected sources:** nist/nist-1500-101-election-event-logging.pdf

**Answer under review:**

> Answer: XML and JSON schemas generated from the UML model. There is also a second schema that manufacturers use to document their own event codes.
> Sources: nist/nist-1500-101-election-event-logging.pdf: page 6 (lines 150–173), page 9 (lines 267–269)

## B-7a4464ae

**Question:** What should I not put in the Digitraffic-User header?

**Reference answer:** No personal information such as a name or email address; use an application or nickname identifier.

**Expected sources:** pages/ohjeita-en.md

**Answer under review:**

> Answer: Do not send personal information (PII) such as a person's name or email address. If you want several apps linked to you, use a nickname, e.g. `Trainguy/FoobarApp 1.0`.
> Sources: pages/ohjeita-en.md:34-57

## B-269e9cd3

**Question:** Which machine-readable schema formats accompany the election logging data model?

**Reference answer:** XML and JSON schemas generated from the UML model.

**Expected sources:** nist/nist-1500-101-election-event-logging.pdf

**Answer under review:**

> Answer: XML (eXtensible Markup Language) and JSON (JavaScript Object Notation) schemas, generated from the UML model. A second schema is also provided for manufacturers to document their event codes.
> Sources: nist/nist-1500-101-election-event-logging.pdf p.4 (Executive Summary)

## B-b83f7791

**Question:** Does a bankruptcy standing trustee have to follow the handbook's practice tips?

**Reference answer:** No: they are encouraged to follow them but the Practice Tips are not mandatory (the Handbook's duties otherwise are).

**Expected sources:** office/ust-handbook-chapter1.docx

**Answer under review:**

> Answer: No. Standing trustees are encouraged to follow the Practice Tips, but they are not mandatory. The trustee is still accountable for all duties set out in the Handbook.
> Sources: office/ust-handbook-chapter1.docx:1-17

## B-2700032f

**Question:** Which machine-readable schema formats accompany the election logging data model?

**Reference answer:** XML and JSON schemas generated from the UML model.

**Expected sources:** nist/nist-1500-101-election-event-logging.pdf

**Answer under review:**

> Answer: XML and JSON schemas, both generated from the UML model. The publication also includes a second schema that manufacturers use to document their own event codes. The XML and JSON schemas can be downloaded along with the specification and the UML models.
> Sources: nist/nist-1500-101-election-event-logging.pdf Executive Summary and Introduction; Appendix on file locations (p.30)

## B-8ba952b5

**Question:** What kinds of security testing does the sample disclosure policy say are not authorized?

**Reference answer:** Network denial-of-service tests, physical testing, social engineering such as phishing or vishing, and any other non-technical vulnerability testing.

**Expected sources:** office/cisa-bod-20-01-vdp-template.docx

**Answer under review:**

> Answer: The sample policy says these test methods are not authorized:
> - network denial-of-service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data;
> - physical testing (e.g. office access, open doors, tailgating);
> - social engineering (e.g. phishing, vishing);
> - any other non-technical vulnerability testing.
> Sources: office/cisa-bod-20-01-vdp-template.docx, "Test methods" section

## B-e75a2d06

**Question:** What kinds of security testing does the sample disclosure policy say are not authorized?

**Reference answer:** Network denial-of-service tests, physical testing, social engineering such as phishing or vishing, and any other non-technical vulnerability testing.

**Expected sources:** office/cisa-bod-20-01-vdp-template.docx

**Answer under review:**

> Answer: Two kinds of testing are not authorized:
> - network denial-of-service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data;
> - physical testing (e.g., office access, open doors, tailgating), social engineering (e.g., phishing, vishing), or any other non-technical vulnerability testing.
> Sources: office/cisa-bod-20-01-vdp-template.docx:48-53

## B-d929d561

**Question:** Does a bankruptcy standing trustee have to follow the handbook's practice tips?

**Reference answer:** No: they are encouraged to follow them but the Practice Tips are not mandatory (the Handbook's duties otherwise are).

**Expected sources:** office/ust-handbook-chapter1.docx

**Answer under review:**

> Answer: No. Standing trustees are encouraged to follow the Practice Tips, but they are not mandatory. Trustees must still comply with the Bankruptcy Code, the Rules, local rules and court orders.
> Sources: office/ust-handbook-chapter1.docx:1-17

## B-028821d0

**Question:** Which machine-readable schema formats accompany the election logging data model?

**Reference answer:** XML and JSON schemas generated from the UML model.

**Expected sources:** nist/nist-1500-101-election-event-logging.pdf

**Answer under review:**

> Answer: XML and JSON schemas, both derived from the UML model. They can be downloaded from github.com/usnistgov/ElectionEventLogging or vote.nist.gov.
> Sources: nist/nist-1500-101-election-event-logging.pdf:page:32:1-16; nist/nist-1500-101-election-event-logging.pdf:page:17:1-37

## B-9cfffad9

**Question:** May an agency's vulnerability disclosure policy demand the reporter's personal details or restrict testing to U.S. citizens?

**Reference answer:** No. The policy or its implementation must not require submission of personally identifiable information (voluntary contact details may be requested) and must not limit testing solely to vetted registered parties or U.S. citizens.

**Expected sources:** cisa/bod-20-01.pdf

**Answer under review:**

> Answer: No to both. The policy, or how it is carried out, must not require reporters to submit personally identifiable information, though agencies may ask them to give contact information voluntarily. It also must not limit testing to "vetted" registered parties or U.S. citizens. The policy must authorize the general public, and everyone must be treated the same regardless of citizenship, location, job or any other distinguishing factor. The policy must also tell reporters clearly that they may report anonymously.
> Sources: cisa/bod-20-01.pdf p.4–5 (Required Action 3.a.iii.3, 3.c.i–ii, footnote 13); office/cisa-bod-20-01-vdp-template.docx, "Reporting a vulnerability"

## B-51a26b04

**Question:** How much money does the sample disclosure policy offer reporters for a valid vulnerability?

**Reference:** not in the documents (negative question).

**Answer under review:**

> Answer: No money. The sample policy offers no payment. It suggests a statement that reporters have no expectation of payment and waive any future pay claims against the U.S. Government. BOD 20-01 says agencies should consider stating that reporters will not be paid, and may link to a separate bug bounty program if they have one. The directive does not require bug bounties.
> Sources: office/cisa-bod-20-01-vdp-template.docx, "Reporting a vulnerability" section; cisa/bod-20-01.pdf p.3 (bug bounty paragraph), p.5 (Required Action 3.b)

## B-85b36ad9

**Question:** May an agency's vulnerability disclosure policy demand the reporter's personal details or restrict testing to U.S. citizens?

**Reference answer:** No. The policy or its implementation must not require submission of personally identifiable information (voluntary contact details may be requested) and must not limit testing solely to vetted registered parties or U.S. citizens.

**Expected sources:** cisa/bod-20-01.pdf

**Answer under review:**

> Answer: No to both. The policy must not require the submission of personally identifiable information; agencies may only ask reporters to give contact information voluntarily, and must allow anonymous reports. It also must not limit testing to "vetted" registered parties or U.S. citizens; it must authorize the general public. Everyone must be treated the same regardless of citizenship.
> Sources: cisa/bod-20-01.pdf: page 5 (lines 231–237, footnote 13); office/cisa-bod-20-01-vdp-template.docx: line 109

## B-4761414b

**Question:** Does a bankruptcy standing trustee have to follow the handbook's practice tips?

**Reference answer:** No: they are encouraged to follow them but the Practice Tips are not mandatory (the Handbook's duties otherwise are).

**Expected sources:** office/ust-handbook-chapter1.docx

**Answer under review:**

> Answer: No. Standing trustees are encouraged to follow the Practice Tips, but they are not mandatory. The trustee must still be familiar with the Bankruptcy Code, the Rules, local rules and case law.
> Sources: office/ust-handbook-chapter1.docx, Chapter 1 – Introduction, "Purpose" section

## B-95ea5c39

**Question:** Does a bankruptcy standing trustee have to follow the handbook's practice tips?

**Reference answer:** No: they are encouraged to follow them but the Practice Tips are not mandatory (the Handbook's duties otherwise are).

**Expected sources:** office/ust-handbook-chapter1.docx

**Answer under review:**

> Answer: No. Standing trustees are encouraged to follow the Practice Tips, but they are not mandatory. The trustee still has to comply with all duties under the Bankruptcy Code and Rules, local rules and court orders.
> Sources: office/ust-handbook-chapter1.docx:1-17

## B-df1588da

**Question:** How does the privacy risk worksheet calculate the risk of one potential problem, and how is the risk of the whole data action obtained?

**Reference answer:** Likelihood multiplied by impact per potential problem; the data action's risk is the sum over its potential problems.

**Expected sources:** office/worksheet-3-prioritizing-risk.xlsx

**Answer under review:**

> Answer: For each potential problem, multiply its likelihood by its impact to get the risk for that problem. Add up the risks of all the potential problems in a data action to get the risk for the data action. In the example, 7×23=161, 2×25=50 and 6×28=168, which sum to 379.
> Sources: office/worksheet-3-prioritizing-risk.xlsx (sheet 4 "Calculate Risk", A4, rows 8–12)

## B-2e783e4a

**Question:** What should I not put in the Digitraffic-User header?

**Reference answer:** No personal information such as a name or email address; use an application or nickname identifier.

**Expected sources:** pages/ohjeita-en.md

**Answer under review:**

> Answer: No personal information (PII), such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, for example `Trainguy/FoobarApp 1.0`.
> Sources: pages/ohjeita-en.md:34-57

## B-8031887e

**Question:** How much money does the sample disclosure policy offer reporters for a valid vulnerability?

**Reference:** not in the documents (negative question).

**Answer under review:**

> Answer: None. The template suggests a statement that reporters have no expectation of payment and waive any future pay claims against the U.S. Government. BOD 20-01 says agencies should consider stating that reporters won't be paid, and may link to a separate bug bounty program that does pay.
> Sources: office/cisa-bod-20-01-vdp-template.docx:104-104; cisa/bod-20-01.pdf:page:5:1-32

## B-63f87689

**Question:** What kinds of security testing does the sample disclosure policy say are not authorized?

**Reference answer:** Network denial-of-service tests, physical testing, social engineering such as phishing or vishing, and any other non-technical vulnerability testing.

**Expected sources:** office/cisa-bod-20-01-vdp-template.docx

**Answer under review:**

> Answer: Two kinds of testing are not authorized: (1) network denial-of-service tests (DoS or DDoS) or other tests that impair access to or damage a system or data; (2) physical testing (e.g., office access, open doors, tailgating), social engineering (e.g., phishing, vishing), or any other non-technical vulnerability testing.
> Sources: office/cisa-bod-20-01-vdp-template.docx: lines 55-61

## B-093a1b93

**Question:** What system requirement does the controls worksheet example propose for collecting data from the social media site?

**Reference answer:** Configure the API for more granular retrieval (full name and email only), inform users of the collection, and delete unneeded information afterwards.

**Expected sources:** office/worksheet-4-selecting-controls.xlsx

**Answer under review:**

> Answer: Three requirements for "Collection from the Social Media Site":
> 1. Configure the API to retrieve information more selectively, pulling only full name and email, with the option to pull the profile photo if future needs require it.
> 2. Tell users about the collection.
> 3. Delete unneeded information after it is collected.
> Sources: office/worksheet-4-selecting-controls.xlsx, "Define System Requirements" sheet

## B-62e72b06

**Question:** How are API users told about deprecations and sunset dates?

**Reference answer:** Via the status page (and API changes page), plus Deprecation and Sunset HTTP headers returned by deprecated APIs.

**Expected sources:** pages/ohjeita-en.md, pages/tukikanavat-en.md

**Answer under review:**

> Answer: Users are told in three ways:
> - Deprecation notices are published through the Digitraffic status service (status.digitraffic.fi).
> - Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
> - Deprecated APIs and their sunset dates are listed on the page Support → API changes.
> 
> New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
> Sources: pages/ohjeita-en.md:82-98

## B-acbc26a2

**Question:** What should I not put in the Digitraffic-User header?

**Reference answer:** No personal information such as a name or email address; use an application or nickname identifier.

**Expected sources:** pages/ohjeita-en.md

**Answer under review:**

> Answer: Don't put any personal information (PII) in it, such as a person's name or email address. To be identified as the owner of several apps, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
> Sources: pages/ohjeita-en.md:34-57

## B-fbfdcc2f

**Question:** What system requirement does the controls worksheet example propose for collecting data from the social media site?

**Reference answer:** Configure the API for more granular retrieval (full name and email only), inform users of the collection, and delete unneeded information afterwards.

**Expected sources:** office/worksheet-4-selecting-controls.xlsx

**Answer under review:**

> Answer: The example lists three potential system requirements for "Collection from the Social Media Site":
> 1. Configure the API to retrieve information more selectively, pulling only full name and email, with the option to pull the profile photo if future needs require it.
> 2. Inform users of the collection.
> 3. Delete unneeded information after collection.
> Sources: office/worksheet-4-selecting-controls.xlsx, Tab 2 "Define System Requirements" example (shared strings)

## B-feae8d64

**Question:** How does the privacy risk worksheet calculate the risk of one potential problem, and how is the risk of the whole data action obtained?

**Reference answer:** Likelihood multiplied by impact per potential problem; the data action's risk is the sum over its potential problems.

**Expected sources:** office/worksheet-3-prioritizing-risk.xlsx

**Answer under review:**

> Answer: For each potential problem, multiply its likelihood by its impact to get the risk per potential problem. Impact is the sum of the 1–10 scores given to the organizational impact factors: noncompliance, direct business, reputational, internal culture and other costs. The risk per data action is the sum of the risks of all its potential problems. The worksheet also shows each data action's share of total system risk and its rank.
> Sources: office/worksheet-3-prioritizing-risk.xlsx, Risk tab ("Risk per Data Action" guidance, formulas C×D and SUM), Impact tab guidance, Risk Prioritization SAMPLE tab

## B-0565c9d3

**Question:** How are API users told about deprecations and sunset dates?

**Reference answer:** Via the status page (and API changes page), plus Deprecation and Sunset HTTP headers returned by deprecated APIs.

**Expected sources:** pages/ohjeita-en.md, pages/tukikanavat-en.md

**Answer under review:**

> Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
> Sources: pages/ohjeita-en.md:82-97; pages/ohjeita.md:78-95

## B-3d5f9fba

**Question:** What should I not put in the Digitraffic-User header?

**Reference answer:** No personal information such as a name or email address; use an application or nickname identifier.

**Expected sources:** pages/ohjeita-en.md

**Answer under review:**

> Answer: Do not put any personal information (PII) in the header, such as a person's name or email address. If you want several apps linked to you, use a nickname, e.g. `Digitraffic-User: Trainguy/FoobarApp 1.0`.
> Sources: pages/ohjeita-en.md:34-57; pages/ohjeita.md:37-52

## B-d088511a

**Question:** Which machine-readable schema formats accompany the election logging data model?

**Reference answer:** XML and JSON schemas generated from the UML model.

**Expected sources:** nist/nist-1500-101-election-event-logging.pdf

**Answer under review:**

> Answer: XML (eXtensible Markup Language) and JSON (JavaScript Object Notation) schemas, generated from the UML model. There is also a second schema for manufacturers to document their event codes.
> Sources: nist/nist-1500-101-election-event-logging.pdf p.6 (Executive Summary), p.9 (Introduction)

## B-361c0bfb

**Question:** How are API users told about deprecations and sunset dates?

**Reference answer:** Via the status page (and API changes page), plus Deprecation and Sunset HTTP headers returned by deprecated APIs.

**Expected sources:** pages/ohjeita-en.md, pages/tukikanavat-en.md

**Answer under review:**

> Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
> Sources: pages/ohjeita-en.md:82-98

