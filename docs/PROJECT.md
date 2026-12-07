# MemberDesk engineering report

**Author:** Yihao Wang, 652115520  
**Course:** SE499 Software Engineering Project  
**Date:** 24 November 2026  
**Working title:** MemberDesk University Club User Center

MemberDesk manages one university club's account lifecycle. An applicant submits an account, an administrator reviews it, an approved member accesses the member area, and suspension removes that access. The same account has a traceable history throughout. This report explains the implemented local system, its engineering decisions, the verification evidence and the remaining limits. The club scenario is a proposed use case; no real club adoption, advisor approval or measured administrative improvement is claimed.

## Problem and target users

In the target scenario, membership decisions and portal access are maintained separately. This can leave applicants uncertain about their status and allow a former member's account to remain usable. Applicants need a clear status, members need control of their own profile, and club administrators need a reliable way to approve or withdraw access and explain each decision.

This problem statement is a design hypothesis. A future stakeholder interview should establish how a particular club currently manages accounts, who may approve members, what evidence is required and how long records should be kept. The current engineering demonstration establishes software behavior, not the prevalence of the problem.

## Core capabilities

1. **Account application and sign-in.** An applicant supplies a name, email and password. Registration creates a pending member account. Pending applicants can sign in to check status and edit their profile; they cannot retrieve member resources. A normalized email identifies a single account.
2. **Administrator review and lifecycle management.** Administrators search and filter the account directory, inspect an account and record an approval, rejection, suspension, reactivation or reopened review with a reason. Competing updates cannot silently overwrite one another.
3. **Member access and self-service profile.** Approved members read the member area and update their own display name and short biography. Neither the role nor account state is writable through the profile API. A profile edit survives refresh and server restart.
4. **Attributable audit history.** Each application, decision, profile update and successful sign-in or sign-out creates a dated record. Lifecycle entries retain actor ID, target ID, before and after state, action and reason. Administrators can inspect a single account's history or all events.

These four capabilities form one workflow. Event booking, payment collection, chat, analytics, AI, multi-club management and marketing pages are outside this version.

## Roles and authorization

| Operation | Unauthenticated visitor | Pending or rejected member | Active member | Administrator |
| --- | --- | --- | --- | --- |
| Apply or sign in | Yes | Yes | Yes | Yes |
| Read or update own profile | No | Yes | Yes | Yes |
| Read member resources | No | No | Yes | Yes |
| Search accounts and inspect details | No | No | No | Yes |
| Make membership decisions | No | No | No | Yes, member accounts only |
| Read audit history | No | No | No | Yes |

Suspended accounts cannot sign in. Suspension deletes all sessions for that account. Every protected request rechecks the stored session and current account; hiding a navigation item is never the authorization mechanism. Administrator accounts are provisioned locally, remain active, and cannot be altered through the member lifecycle endpoint. There is no public role-promotion API.

## Account lifecycle

| Current state | Allowed next state | Meaning |
| --- | --- | --- |
| Pending | Active | Approve the application and allow member access |
| Pending | Rejected | Decline the application while preserving the record |
| Rejected | Pending | Reopen the application for review |
| Active | Suspended | End current sessions and block new sign-ins |
| Suspended | Active | Restore eligibility; the member must sign in again |

Each decision requires a reason of 5–240 characters and the version that the administrator reviewed. Other transitions return HTTP 409. The interface offers only applicable actions, and the service independently checks the same transition rules.

## Architecture and technology responsibilities

The system is a three-layer monolith served from one origin. Browser forms call a JSON HTTP API. The HTTP layer checks origins, request sizes, sessions and routing. The application service enforces role, state and version rules. SQLite persists accounts, sessions and audit events. No external service is necessary for the demonstrated workflow.

| Layer | Technology | Responsibility and rationale |
| --- | --- | --- |
| Browser interface | Semantic HTML5, CSS Grid and Flexbox, JavaScript ES modules, Fetch API | Responsive account directory, status and profile forms, review actions and audit views; no runtime CDN |
| HTTP and application | Node.js 22.23.1, built-in HTTP module, service modules | JSON endpoints, bounded request bodies, validation, session authorization and lifecycle policy |
| Persistence | SQLite through node:sqlite, prepared statements, WAL mode and foreign keys | Durable data, unique normalized email, transactional decisions and indexed history |
| Authentication | node:crypto scrypt, random 256-bit tokens, SHA-256 token digests | Salted password derivation, opaque sessions and server-side invalidation |
| Verification | Node test runner and browser automation with Playwright | API constraints, concurrency races, transaction rollback, persistence and real UI workflows |
| Presentation | Local HTML deck using guizang Swiss layout methods; PPTX and PDF exports | English explanation, real screenshots, speaker notes and offline fallback |

The application requires Node.js 22.13.0 or later because node:sqlite is available without a feature flag from that release. The verified development runtime is 22.23.1. In that runtime node:sqlite still emits an experimental warning. Runtime package installation is unnecessary; Playwright is a development dependency, pinned to 1.62.1 in the project manifest. The supplied browser verification used the bundled Chromium runtime recorded in `evidence/browser-results.json`.

SQLite is appropriate for this local, single-process demonstration and modest write volume. Synchronous database access and a single writer limit throughput. This is not a claim of enterprise-scale readiness. A multi-instance deployment would require a shared database, distributed rate limits, explicit migration planning and renewed concurrency tests.

## Data model and consistency

| Entity | Main fields | Constraints and relationship |
| --- | --- | --- |
| users | id, email, name, bio, password_hash, role, status, version, created_at, updated_at | UUID primary key; case-insensitive unique email; enumerated role and state; administrator must be active |
| sessions | token_hash, user_id, expires_at, created_at | Token digest primary key; user foreign key; eight-hour fixed lifetime; indexed user ID |
| audit_events | id, actor_id, target_id, action, before_status, after_status, reason, created_at | Actor and target foreign keys; append-only database triggers; target plus ID index |
| rate_limits | key, attempts, reset_at | Hashed rate-limit key; short request window persisted across process restart |
| schema_version | version | Version 1 initialization marker; future schema changes need explicit migrations |

One user has many sessions and audit events. The actor and target may be different users. Audit records retain stable IDs; the UI joins current names and emails for readability. Profile edits can therefore change the displayed name on older events, but they do not change the historical actor ID, action, state or reason.

A decision runs in `BEGIN IMMEDIATE`. It reads the target, checks role and version, validates the transition, updates state and version, revokes sessions when suspending, inserts the audit event and commits. If audit insertion fails, the account update and session deletion roll back together. A login rechecks state after asynchronous password verification, preventing an in-flight login from recreating access after suspension.

The system revalidates access at the next protected request. It cannot erase information that a browser already displayed or that a person saved. The demonstration refreshes the member area after suspension to show the enforceable boundary.

## Interface and accessibility

The visual design follows a restrained Swiss grid, one Klein blue accent, high-contrast type and thin separators. The product uses a normal scrolling page rather than a slide structure. Form inputs have visible labels, status badges include text, interactive elements have focus outlines, and errors are announced in an alert region. The mobile account table scrolls within its labeled region. No private production data appears in the screenshots.

High-fidelity prototype review preceded the production UI. Desktop sign-in, account directory and profile screens were inspected at 1600 by 1000. A mobile overflow defect was fixed before implementation. Production browser checks covered accounts and profile at 390 by 844. Automated viewport checks are useful evidence but do not constitute a full accessibility audit or assistive-technology certification.

## Security decisions and practical limits

Passwords use a unique random 16-byte salt and scrypt with N=16384, r=8, p=1 and a 64-byte output. Sessions use random 32-byte tokens; only their SHA-256 digests are stored. Cookies are HttpOnly and SameSite Strict. HTTPS deployments must set Secure cookies. Mutating requests require the exact configured Origin, and the server validates the Host header. Profile writes accept an explicit allowlist of fields. SQL values are bound parameters. User strings are HTML-escaped when rendered. The production interface sends a restrictive Content Security Policy and contains no inline scripts.

Login throttling limits attempts by source address and normalized email, and registration is rate limited. This is a basic local control, not a comprehensive bot-defense system. The server binds to loopback. A public launch requires TLS, unique administrator credentials, a password reset process, email verification, privacy and retention decisions, backup restoration exercises, monitoring and a separate security review. Demo passwords are deliberately public fixtures and must never be used for a real club.

Audit update/delete triggers block accidental changes through the application database connection. A person who owns the database file can modify the schema or remove triggers. This is application-level audit integrity, not cryptographic tamper evidence or an externally anchored log. Failed logins and denied requests are not currently written to the audit table.

## Verification and evidence

The API integration suite passed 22 tests using isolated databases. It checks validation and normalized duplicates, role and resource boundaries, stale edits, multi-session revocation, the in-flight login race, lifecycle transitions, audit attribution and immutability, forced rollback, concurrent reviews, Origin validation, malformed and large requests, rate limiting, expiry, search and persistence across database reopen.

The browser rehearsal passed 12 grouped checks. It creates Maya Chen's account, proves pending denial, saves and reloads a profile, searches the directory, approves the same account, rejects a stale conflicting review, opens protected resources, suspends the member, rejects the old session and a new sign-in, and reads the audit reason. It also checks mobile fit, English text, browser errors and absence of external requests. These are engineering checks on synthetic accounts; they do not demonstrate real-user outcomes or production load capacity.

Use `docs/VERIFICATION.md` and `evidence/` for the precise commands, results and screenshot provenance. The proposed acceptance matrix in `docs/SCOPE.md` links each user need to visible evidence. A live rehearsal should end only after the suspended member is denied access and the administrator can show the corresponding audit entry.

## Original work and architecture references

The public user-center project by liyupi demonstrates the baseline category of registration, login and account querying. MemberDesk uses that familiar scope as an architectural reference. This delivery does not copy its source code, interface assets, instructional material or database schema. The club lifecycle, conflict handling, atomic revocation, English UI, tests and documentation were implemented for this delivery. The architecture is a conventional browser, service and relational-data separation, not a claimed invention.

AI assisted the implementation and preparation of these materials. The student should describe their actual involvement accurately and be able to explain and demonstrate the submitted code. A functioning prototype does not establish how much new work an advisor will accept for SE499.

## Remaining decisions for the advisor

Confirm that a focused account lifecycle is an acceptable SE499 engineering scope, and identify what additional work is expected beyond this prototype. Confirm whether a real club interview or usability evaluation is required. If required, propose scenario tasks and completion/error measures before recruiting participants; no participant numbers or results are asserted here. Decide whether the local deployment is sufficient for assessment or whether a hosted version is required.

## References

- Liyupi, user-center-backend-public, project overview: https://github.com/liyupi/user-center-backend-public (consulted 24 November 2026).
- Node.js 22 SQLite API: https://nodejs.org/download/release/v22.21.0/docs/api/sqlite.html (consulted 24 November 2026).
- Guizang PPT skill, Swiss layout and presenter workflow: https://github.com/op7418/guizang-ppt-skill (locally installed template used).
- Instructor-provided SE499 Topic Proposal Form and ShuttleSlot / SmartLot examples: structure and problem-to-feature alignment; no approval or sample findings copied.
