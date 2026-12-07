# MemberDesk scope and acceptance contract

MemberDesk is a user center for one university club. It manages the account lifecycle from application to approval, member access, suspension, and review of the resulting audit trail. The target users are applicants, approved members, and club administrators. The club scenario is a design assumption, not a claim that a particular organization has commissioned this system.

## Problem and boundaries

When membership decisions and account access are maintained separately, an administrator can lose track of whether a pending or former member can still access the portal. A member also needs a clear application status and a reliable way to maintain their own profile. This project makes the account record the shared source of truth for those decisions.

Four core capabilities are in scope: account application and sign-in; review and lifecycle decisions; a member area with self-service profile management; and attributable audit history. The main engineering question is: **after an administrator suspends an account, can its existing session still retrieve a protected resource?** A second question is whether two administrators can silently overwrite one another's decisions.

The system covers one club, two roles (member and administrator), and four account states (pending, active, rejected, suspended). Pending and rejected users may read their own status and edit their own profile, but only active accounts may read member resources. Administrator accounts are provisioned locally; the public form never grants administrative privileges. Payments, events, messaging, multi-club tenancy, SSO, email verification and password recovery are outside this version.

## Acceptance matrix

| ID | User need | Observable acceptance result | Evidence |
| --- | --- | --- | --- |
| AC01 | Apply once | Valid registration creates one pending member; normalized duplicate emails are rejected, including concurrent submissions | API integration and browser flow |
| AC02 | Understand access | A pending account can sign in and see its status; member resources return 403 | API and browser |
| AC03 | Receive approval | Administrator approval changes the same account to active; its member page becomes accessible after refresh | Browser lifecycle |
| AC04 | Maintain a profile | Own display name and bio survive reload; role, state and other accounts cannot be changed through this endpoint | API and browser |
| AC05 | End access | Suspension revokes every session in the same transaction; old cookies return 401 and a new login returns 403 | API and two-context browser flow |
| AC06 | Explain a decision | Audit record contains actor, target, action, before/after state, reason and timestamp | Database and browser |
| AC07 | Resolve concurrent review | Updates require the displayed account version; one of two stale conflicting decisions returns 409 without a second state transition | API concurrency test |
| AC08 | Preserve role boundaries | Members receive 403 from administration APIs; forged role fields never elevate registration | API security regression |
| AC09 | Demonstrate predictably | A fresh demo database can be seeded, started, checked, reset and rehearsed without an internet connection after Node is installed | Runbook and offline browser check |
| AC10 | Recover after restart | Profiles, states and audit entries remain after reopening the same SQLite file | Persistence integration test |

## Lessons carried forward

The referenced SE499 document review identified a mismatch between problem, feature list and technical emphasis. This delivery uses one account in every artifact, four directly related capabilities, and observable acceptance criteria. The proposal summarizes behavior; button-by-button instructions live in the runbook. The stack description maps each technology to a responsibility. Synthetic demonstrations and automated checks are separated from real stakeholder validation. Advisor approval, actual user adoption and claimed time savings are not fabricated.

## Design acceptance before implementation

The visual baseline is `design/prototype.html`, based on the guizang Swiss method: a restrained Klein blue accent, a consistent content grid, generous typographic hierarchy, thin separators and rectangular controls. Product pages retain ordinary scrolling, labeled forms and responsive layouts. Before production UI implementation, inspect the application overview, member profile and sign-in at desktop and mobile sizes; verify clear status labels, readable type, visible focus states, no horizontal overflow, and an obvious primary action. Record the review in `design/ACCEPTANCE.md`.

## Delivery status convention

Only verified local functionality is described as implemented. Deployment is a separate activity. The SE499 topic and assessment scope remain subject to advisor review. Use the verification report for exact test counts and limitations rather than inferring them from planned criteria.
