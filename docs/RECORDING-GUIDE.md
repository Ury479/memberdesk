# MemberDesk recording and defense guide

Prepared for Yihao Wang, 652115520. All material is in English. The deck contains 15 main slides and 3 optional question appendices. The planned main sequence is 12 minutes 45 seconds, including a three-minute live demonstration. Leave approximately 2 minutes 15 seconds for natural pauses, window switching and a brief closing question within a 15-minute slot. Rehearse with your actual speaking speed; the timings are a plan, not a measured recording duration.

For the assignment described in the earlier discussion, record with your own face and voice. Confirm the current submission instructions before uploading. No recording has been submitted on your behalf. Explain your actual contribution and the use of AI assistance honestly.

## Before recording

1. Follow DEMO-RUNBOOK.md to reset and start the dedicated demo database. Sign Maya in with a separate browser profile from the administrator. Confirm Maya is Pending.
2. Open the local deck. Click Presenter to create an audience window. Allow that popup, then move the audience window to the display being shared or recorded. Keep your notes and credentials outside that capture.
3. Click Check. Verify audience synchronization, images, fonts and preview ratio. Confirm the physical display and microphone separately. Auto advance is off; leave it off during the demonstration.
4. Keep the PDF open as a static backup. Keep the account-directory and audit screenshots available. A fallback must be identified as previously captured evidence.
5. Make a short audio and camera test. Increase browser zoom only after checking both windows. Close unrelated windows and notifications. Rehearse once from the exact reset state.

## Timed speaking script

Use these paragraphs as a speaking draft. The PowerPoint notes and HTML presenter notes contain shorter cues. Use your own natural phrasing after you understand the implementation.

### Slide 1 — MemberDesk — 0:00–0:24

“My name is Yihao Wang. My student ID is 652115520. My proposed project is MemberDesk, a university club user center. I will explain one account lifecycle: application, approval, member access, suspension, and the record of that decision. The local prototype is implemented and verified. The academic scope still needs advisor agreement.”

### Slide 2 — Problem — 0:24–1:18

“Consider a university club where membership decisions and portal accounts are maintained separately. An applicant may not know whether their application was reviewed. An administrator may change a membership record without removing the person's access to the portal. The problem I want to address is consistency between a membership decision and the access that the software actually permits. MemberDesk connects those two things through one account status. This is a proposed scenario. I have not claimed that a particular club was interviewed or that these problems occur at a measured frequency. A stakeholder interview would be the next step in validating the scenario.”

### Slide 3 — Users — 1:18–1:57

“There are three user perspectives. An applicant submits information and needs a clear review status. An approved member maintains a personal profile and opens member resources. An administrator reviews applications, withdraws access and explains decisions. The database has two roles: member and administrator. Applicant is a stage of a member account, rather than a separate role. This keeps the same identity and history throughout the process.”

### Slide 4 — Engineering question — 1:57–2:21

“The main engineering question is simple: after an administrator suspends an account, can a login that already exists still retrieve protected content? Hiding a menu item is insufficient evidence. I will demonstrate the existing member session making another protected request, and show the server rejecting it.”

### Slide 5 — Four capabilities — 2:21–3:15

“The project has four capabilities. First, application and sign-in create a pending account. Second, membership review lets an administrator approve, reject, suspend or reactivate an account with a reason. Third, members can maintain their own profiles, while protected resources require active status. Fourth, audit history records the decision and its context. These capabilities form one workflow. I have kept payments, event booking, chat, artificial intelligence and multi-club management outside this version. They would create separate problems without helping demonstrate whether the account decision and access policy remain consistent.”

### Slide 6 — Lifecycle — 3:15–4:03

“I will use Maya Chen, a fictional applicant, throughout the demonstration. Maya starts Pending. An administrator approves her application, changing the account to Active. Maya can then retrieve member resources. When membership ends, the administrator changes the account to Suspended. That action revokes the account's existing sessions and records a reason. The final step is to inspect that event. There are explicit recovery paths: a rejected application can return to Pending, and a suspended account can return to Active. Reactivation requires a new login; it does not restore old sessions.”

### Slide 7 — Actual directory — 4:03–4:42

“This is a capture of the running product, rather than a design mockup. The directory contains five fictional fixture accounts, including one pending application and one administrator. Search and status filtering help the administrator find an account. Opening the row shows that account's details, available decisions and history. These numbers describe the demonstration dataset. They are not usage statistics, adoption figures or a performance benchmark.”

### Slide 8 — Access boundary — 4:42–5:06

“Sign-in establishes identity, but approval grants member access. A pending applicant can sign in to see their status and correct their own profile. They cannot retrieve the protected resources. The API checks this rule independently of the navigation, so changing the browser page does not grant permission.”

### Slide 9 — Audit evidence — 5:06–5:51

“The audit event closes the workflow. It identifies the administrator, the member account, the time, the before and after states, and the reason. The reason shown here matches the suspension action used in the browser rehearsal. The database stores stable actor and target identifiers. Display names are joined from the current account record, so a later name edit can change the label on an older event. This is an application audit trail. It is not a claim that a person with full database-file access cannot alter history.”

### Slide 10 — Architecture — 5:51–6:57

“The system is a three-layer monolith. In the browser, HTML, CSS and JavaScript modules render the interface and call a same-origin JSON API. Node.js HTTP handlers and application services validate requests, establish identity, enforce roles and apply account-state rules. SQLite stores users, sessions and audit events. Prepared statements and database constraints support the data rules. I selected this stack to keep the local demonstration easy to start and independent of external services. There are no runtime npm dependencies. SQLite is suitable for this one-process demonstration and modest write volume. A multi-instance deployment would require additional work, including shared storage, rate limiting, migration planning and new concurrency tests.”

### Slide 11 — Enforced rules — 6:57–7:54

“The important engineering work is at the boundaries. Email addresses are normalized and unique. Profile updates accept only the member's own editable fields; they cannot change roles or status. Protected requests check the current session and account state. Administrative decisions include the version that the reviewer saw, so stale decisions return a conflict. A transaction keeps the status change, session revocation and audit event consistent. The HTTP layer also checks origin, limits request bodies and throttles login attempts. The tests include competing reviews and a login that finishes while suspension is occurring. These are specific tested controls, rather than a claim of comprehensive production security.”

### Slide 12 — Transaction — 7:54–8:21

“The status change, session revocation and audit insert belong to one transaction. If writing the audit event fails, the other changes roll back. This prevents a partially completed decision. One integration test deliberately makes the audit insert fail, then verifies that the original status and session remain intact.”

### Slide 13 — Verification — 8:21–9:06

“The integration suite passes 22 tests. The browser rehearsal passes 12 grouped checks using independent member and administrator contexts. It verifies registration, profile persistence, pending denial, approval, stale-decision conflict, protected access, suspension and the final audit record. During that rehearsal there were no JavaScript page errors and no external requests; non-local network requests were blocked. The screenshots come from this workflow. These results demonstrate local software behavior using synthetic accounts. They do not establish real-club adoption, time savings, production scale or advisor acceptance.”

### Slide 14 — Live demonstration — 9:06–12:06

Follow the six timed actions in DEMO-RUNBOOK.md. Show Maya's pending denial, approve with a reason, show member access, suspend with a reason, refresh the old member session, then show the matching audit event. Keep both role windows visible or switch deliberately. Read the result after each action. Do not move on while a request is still loading.

If the live action fails, say: “The live instance is not responding as expected. I will show the captured rehearsal evidence and identify it as a recording of an earlier verified run.” Use the directory and audit slides, then explain the limitation. Do not describe a screenshot as a successful live request.

### Slide 15 — Advisor discussion — 12:06–12:45

“The delivered result is a local account lifecycle that can be demonstrated from application to access removal and its audit record. The next decisions are to validate the real club workflow and agree on the academic contribution beyond this prototype. I would like feedback on whether the lifecycle, concurrency and verification scope is appropriate for SE499, what additional work should be assessed, and whether a hosted deployment or a stakeholder evaluation is required. Thank you.”

Slides 16–18 are optional appendices. They are not part of the timed main sequence. Use them to answer a relevant question, or finish on slide 15.

## Likely questions and evidence-based answers

| Question | Direct answer | Evidence or honest limit |
| --- | --- | --- |
| Is this just a CRUD application? | The baseline includes CRUD. The focused engineering work is enforcing lifecycle and session invariants under concurrent and failed operations. | Demonstrate stale-version conflict, suspension of an existing session and the audit-failure rollback test. Whether that contribution is academically sufficient must be agreed with the advisor. |
| Why not use an existing identity product? | An established identity product could be the better deployment choice. This prototype studies a small club-specific approval lifecycle with explicit, inspectable rules. | Do not claim superiority over Keycloak, Auth0 or other products without a comparative evaluation. |
| Who requested this? | The university-club scenario is a proposal awaiting stakeholder validation. | Do not invent a client, interview, quotation or user count. |
| What did you borrow? | A public user-center repository informed the baseline category of registration, login and account search. No source code or assets were copied from it. | The engineering report identifies the repository and distinguishes familiar architecture from implementation work. |
| What did you personally implement? | Describe only the work you actually performed and can explain. AI assisted preparation of this delivery. | Review the source and tests before presenting; do not claim unaided authorship. |
| Why Node.js and SQLite? | They support a small local process with explicit service logic, durable relational storage and simple startup. | No runtime npm packages are required. Multi-process production deployment is outside the verified scope. |
| Why does a pending user get to log in? | They need to see their status and maintain their own application profile. Identity is separate from authorization to member resources. | The resources route returns a denial while Pending. |
| What if two administrators decide at once? | The first valid decision updates the account version. The second request with an older version returns HTTP 409. | Integration tests and a browser stale-tab check verify this. |
| What happens to an existing session after suspension? | The suspension transaction deletes the account's sessions. The next protected request is rejected. | Refresh Maya's resource window after suspension. Already viewed content cannot be retracted. |
| What if login is already in progress? | The service rechecks account state after asynchronous password verification before creating a session. | The integration suite includes the in-flight login/suspension race. |
| What if audit storage fails? | The complete decision rolls back. | A forced audit-insert failure leaves account state, version and session unchanged. |
| Is the history tamper-proof? | No. Application-level triggers block ordinary updates and deletes, but a database owner can modify the schema. | External audit protection and operational controls would be separate production work. |
| Can a user promote themselves? | The profile route accepts only name, biography and version. Role and state changes are not accepted there. | Server authorization and mass-assignment checks; administrator provisioning is local only. |
| Can it recover forgotten passwords or verify email ownership? | Those functions are not implemented. | They are necessary considerations for public deployment, outside this local demonstration. |
| How will success be evaluated with a real club? | Agree on tasks and criteria before recruiting participants: completing a review, understanding status and tracing a decision. | Obtain course and stakeholder approval. No participant results or measured time savings are claimed now. |
| How do you reproduce the demonstration? | Start or reset the dedicated demo database and use two independent browser sessions. | DEMO-RUNBOOK.md contains exact accounts, actions, expected results and fallback steps. |

## Presenter controls and fallback

Arrow keys navigate. Home and End move to the first and last slide. Presenter mode provides current and next previews, editable notes, a timer, rehearsal history and a grid. Notes are saved in this browser's local storage; they are not a cloud backup. The Settings panel switches layout and can black out, white out or freeze the audience screen. Restore Normal before continuing. Reopen audience recovers a closed audience window. The Check panel reports software readiness; it cannot inspect an HDMI cable or confirm microphone audio.

The editable PPTX contains the same slide content and short speaker notes. The PDF is a static fallback. The HTML deck has the full presenter controls and local animation runtime. Automatic slide advance is optional, defaults off in a fresh browser and should remain off for the live demo.

## Final personal check

Be able to explain the service's decision transaction, the session lookup and the stale-version check without reading the script. Run the demo once after a reset, then reset it again for the recording. Keep the recorded result, the actual submitted file and any advisor feedback as separate evidence. The software package and this guide do not establish that a video was recorded, a file was submitted or a topic was approved.
