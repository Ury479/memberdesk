# MemberDesk verification record

Date: 24 November 2026. Environment: macOS, Node.js 22.23.1. All account names, emails and member resources used for testing are fictional. The actual application is local; no public deployment or real-club acceptance is asserted.

| Verification | Result | Evidence |
| --- | --- | --- |
| Node integration suite | 22 passed, 0 failed | `app/tests/integration.test.mjs`; cases described in PROJECT.md |
| Browser lifecycle rehearsal | 12 grouped checks passed | `evidence/browser-results.json` |
| Browser errors | 0 JavaScript page errors | Browser result file |
| External requests | 0, with non-local requests blocked | Browser result file |
| Desktop UI | Real screenshots captured and inspected | `ppt/images/` |
| Mobile UI | Accounts and profile fit 390 by 844 | `evidence/mobile-accounts.png`, `evidence/mobile-profile.png` |
| Design stage | Prototype reviewed before production UI | `design/ACCEPTANCE.md` |

The integration suite uses in-memory databases except for a dedicated persistence test. A forced audit failure verifies transaction rollback. Parallel duplicate registration and conflicting decisions verify application-level race handling; these are not throughput benchmarks. Persistence verification reopens the same file and checks profile and audit values.

The browser rehearsal uses two independent cookie contexts. It registers a new member, saves a biography, checks pending denial, approves the account, proves access, attempts a stale rejection, suspends the account, refreshes the old member window, attempts a new login and reads the matching audit entry. English text, mobile width and external-network independence are checked. Screenshots were generated from this test, not from the static prototype.

Known limits: no public deployment, formal penetration test, load benchmark, assistive-technology audit or real stakeholder study has been performed. TLS, password recovery, email verification, secure operational provisioning, retention policy, production monitoring and externally protected audit logs remain outside this local demonstration. The browser cannot retract already viewed data; access removal is checked at the next request.

Presentation and document results are recorded in `evidence/artifact-results.json`. The proposal renders to one A4 page, the engineering report to five pages and the deck to 18 widescreen pages. Every slide was rendered and visually reviewed. The editable PowerPoint has 18 matching speaker-note entries. The HTML deck fits 1600 by 900 and 1280 by 720, and 15 presenter check groups passed with zero JavaScript errors and zero external requests. See `evidence/presentation-results.json`.

The Swiss layout validator reports zero errors and two background-container warnings on the full-height split slides; visible text and navigation were inspected at both sizes. The English presenter validator reports zero errors and one intentional partial-timing warning because the three appendices are untimed. The runtime supports optional appendices and totals the 15 main slides at 12 minutes 45 seconds, including the three-minute demo.

Seven clean-package checks passed, including a fresh extraction, all 22 integration tests, first-run startup, documented credentials, presentation serving, reset refusal during a live server and reset after stopping. The startup and reset results are recorded in `evidence/release-results.json`; the integration TAP log is `evidence/integration-results.tap`. Playwright 1.62.1 with Chromium 151.0.7922.34 produced the browser evidence. Physical projection and a personal camera/microphone recording remain a presenter preparation step.
