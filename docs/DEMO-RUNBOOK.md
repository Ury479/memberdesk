# MemberDesk demonstration runbook

The main demonstration follows Maya Chen from pending membership to approval, member access, suspension and the final audit entry. Use only fictional data. Keep two separate browser profiles or one regular and one private window so the member and administrator do not share cookies.

## Start the local system

Prerequisite: Node.js 22.13.0 or later. Verified runtime: Node.js 22.23.1. The application has no runtime package dependencies. Keep this delivery folder on the presentation computer before disconnecting from the internet.

```sh
cd app
npm run demo
```

Open http://127.0.0.1:4317 in a browser. The first run creates `app/data/demo.sqlite` and five fictional accounts. Later runs preserve that file. `npm run check` verifies readiness. Use the exact 127.0.0.1 address rather than localhost because the Host and Origin checks are intentional.

| Identity | Email | Password | Initial status |
| --- | --- | --- | --- |
| Administrator | admin@memberdesk.test | MemberDeskDemo!26 | Active admin |
| Main demo member | maya@memberdesk.test | MemberDeskDemo!26 | Pending |
| Approved member | alex@memberdesk.test | MemberDeskDemo!26 | Active |
| Second approved member | jordan@memberdesk.test | MemberDeskDemo!26 | Active |
| Former member | sam@memberdesk.test | MemberDeskDemo!26 | Suspended |

## Rehearsal preparation

1. Stop the demo with Ctrl+C. Run `npm run demo:reset` to recreate only the dedicated demo database and start the server. This intentionally deletes earlier fictional rehearsal accounts and history. It does not access another database.
2. In window A, sign in as Maya. Confirm that the profile says the application is awaiting review.
3. In window B, sign in as the administrator. Open Maya from the directory. Leave the review ready with an empty reason field.
4. Open the HTML deck at http://127.0.0.1:4317/presentation/index.html. Use the PPTX or PDF if the projection environment is easier to manage that way.
5. If recording for the same assignment discussed previously, keep your camera visible and use your own voice. The prepared notes support your explanation; they do not replace it.

## Three-minute demonstration

| Time | Action | Observable result | Suggested words |
| --- | --- | --- | --- |
| 0:00–0:25 | In Maya's window, show Pending and try Member resources | Access restricted | “Maya can check her application, but approval is required for member resources.” |
| 0:25–1:00 | In admin window, enter `Student roster verified for club membership.` and click Approve account | Active status and approval event | “The decision applies to this account and records my reason.” |
| 1:00–1:30 | Return to Maya, refresh profile, open Member resources | Welcome guide appears | “The same account can now retrieve this protected content.” |
| 1:30–2:00 | In admin window, enter `Membership ended after the demonstration.` and click Suspend account | Suspended status | “When membership ends, I withdraw access.” |
| 2:00–2:25 | In Maya's existing resource window, click Refresh member access | Sign-in screen says session ended | “The old login is no longer accepted on the next protected request.” |
| 2:25–3:00 | In admin window, click View full account history | Suspension event shows actor, target, state and exact reason | “This is the recorded decision that caused the access change.” |

The demo is complete only after both the old-session denial and the matching audit entry are visible. Do not end on a success toast alone. If you have additional time, show a stale second administrator tab receiving a conflict rather than overwriting a decision. Registration can be shown separately with a new email; the seeded Maya account must not be registered a second time.

## Reset and recovery

Stop the server before resetting. `npm run demo:reset` refuses to run when `data/demo.sqlite.lock` exists. If the computer crashed, inspect the PID in the lock file and confirm that the old server is no longer running before deleting that single stale lock file. Do not delete a lock belonging to a live process.

If the port is occupied, use `PORT=4319 npm run demo`; the app and presentation then use port 4319. All requests must use that same origin. If a login is temporarily throttled, wait one minute. If a record changed in another tab, refresh the account before deciding again. If a previously suspended member has been reactivated, sign in again because old sessions are not restored.

No network is required for the application, member data, local screenshots or bundled deck after setup. If the server fails during a recording, use screenshots on the deck and state that you are showing previously verified behavior. Use the PDF if the interactive deck fails. Do not describe a fallback screenshot as a successful live action.

## Verification commands

```sh
cd app
npm test
npm run check
# Optional developer browser rehearsal; install tooling while online first.
npm install
npx playwright install chromium
npm run test:browser
```

The browser rehearsal uses a temporary test database and deletes it afterward. It does not mutate `data/demo.sqlite`. Test output and screenshots are saved outside the temporary database. `npm start` uses a separate `data/memberdesk.sqlite` with no demo seed; use `npm run demo` for this prepared rehearsal.
