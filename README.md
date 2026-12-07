# MemberDesk

A complete English SE499 project delivery for **Yihao Wang, 652115520**. MemberDesk is a university club user center with application, approval, member access, suspension and audit history. The account lifecycle is implemented locally and has automated verification. Topic acceptance by the advisor remains a separate decision.

## Open the delivery

- `docs/MemberDesk SE499 Proposal.docx` — concise topic proposal in the instructor's three-part format.
- `docs/MemberDesk SE499 Proposal.pdf` — reviewed one-page PDF.
- `docs/MemberDesk Engineering Report.docx` — scope, architecture, model, security, verification and limitations.
- `docs/MemberDesk Engineering Report.pdf` — reviewed five-page PDF.
- `ppt/index.html` — interactive English Swiss-style presentation with presenter notes.
- `ppt/MemberDesk SE499.pptx` — PowerPoint presentation with editable text and speaker notes.
- `ppt/MemberDesk SE499.pdf` — static presentation fallback.
- `docs/RECORDING-GUIDE.md` — timed speaking cues and adversarial defense questions.
- `docs/DEMO-RUNBOOK.md` — exact accounts, startup, reset, three-minute demo and recovery.
- `app/` — complete runnable source, integration tests and browser rehearsal.
- `evidence/` — verification records and visual review artifacts.

The complete portable archive is `../MemberDesk-English-Delivery.zip`. On macOS, double-click `START-DEMO.command` or use the terminal commands below.

## Run

Install Node.js 22.13.0 or later, then run:

```sh
cd app
npm run demo
```

Open **http://127.0.0.1:4317**. Runtime installation requires no npm packages. The command seeds fictional accounts on first use and preserves them afterward. The administrator is `admin@memberdesk.test`; the main pending member is `maya@memberdesk.test`. Both use `MemberDeskDemo!26`. Use separate browser profiles for the two roles. Stop with Ctrl+C; run `npm run demo:reset` for a fresh rehearsal.

The live presentation is **http://127.0.0.1:4317/presentation/index.html**. The application and deck use local resources. Internet access is unnecessary after the runtime is installed. For tests run `npm test` from `app/`; development browser tooling is documented in the runbook.

## Implementation map

| File | Responsibility |
| --- | --- |
| app/src/server.mjs | HTTP routing, Host and Origin checks, request limits, cookies and static serving |
| app/src/service.mjs | Membership, role, profile, version, session and audit behavior |
| app/src/database.mjs | Schema, prepared data helpers and transaction boundary |
| app/src/security.mjs | Password hashing, validation and rate limits |
| app/public/app.js | English browser interface and JSON API integration |
| app/tests/integration.test.mjs | 22 behavior and consistency tests |
| app/tests/browser.mjs | Two-context lifecycle rehearsal and screenshot evidence |

All existing RuleLoop source files are outside this standalone package. Public user-center work was consulted for the baseline feature category, with attribution in the engineering report; no source code was copied from that project. The presentation is based on the locally installed guizang template. AI assistance is disclosed in the report. Demo records, testing success and working code do not imply professor approval or real-user adoption.

## Rebuild presentation artifacts

The final files are already built. Optional authoring tools are in `tools/`. `node tools/build-deck.mjs` uses the included template and slide content. `build-pptx.mjs` requires PptxGenJS; `build-documents.py` requires python-docx and lxml. Tool package paths can be supplied with `MEMBERDESK_PPTXGENJS_PATH` and `MEMBERDESK_PLAYWRIGHT_PATH`. The document template is included in `tools/templates/`; no original RuleLoop checkout is needed. See `THIRD-PARTY-NOTICES.md` for template and asset provenance.
