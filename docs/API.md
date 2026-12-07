# MemberDesk API contract

All routes use the same origin. Successful responses are JSON. Errors have `{ "error": "Human-readable English message", "code": "STABLE_CODE" }`. Mutation requests use `Content-Type: application/json` and the exact server Origin. Authentication uses the HttpOnly `md_session` cookie. Do not place tokens in URLs or local storage.

| Method | Route | Access | Request or response |
| --- | --- | --- | --- |
| GET | /api/health | Public | Service and database readiness |
| POST | /api/auth/register | Public, rate limited | name, email, password; returns pending user, 201 |
| POST | /api/auth/login | Public, rate limited | email, password; sets cookie and returns user |
| POST | /api/auth/logout | Signed in | Revokes current session and clears cookie |
| GET | /api/me | Signed in | Own safe user record |
| PATCH | /api/me | Signed in | name, bio, version; returns incremented version |
| GET | /api/resources | Active member or admin | Three member resource entries |
| GET | /api/admin/users | Admin | q, status, page; ten accounts per page and global state counts |
| GET | /api/admin/users/:id | Admin | Safe account detail |
| PATCH | /api/admin/users/:id/status | Admin | status, reason, version; atomic decision |
| GET | /api/admin/audit | Admin | target, page; twenty events per page |

The safe user record includes id, email, name, bio, role, status, version, createdAt and updatedAt. It excludes password hashes and sessions. The UI receives versions so stale writes can be rejected. Counts include administrator accounts; the dashboard therefore labels the number as active accounts rather than active members.

HTTP 400 denotes validation; 401 denotes missing, expired or revoked sessions or invalid credentials; 403 denotes a policy or Origin denial; 404 denotes missing routes or records; 409 denotes duplicate email, stale version or invalid transition; 413 denotes a body over 16 KB; 415 denotes a non-JSON mutation; 429 denotes rate limiting. The service does not silently retry stale decisions. Refresh the record, review the current state and submit a new decision.

Dates are stored as UTC ISO strings and displayed in the browser's local timezone. The database contains stable IDs for actors and targets. Search is literal, case-insensitive substring matching through bound SQL parameters. The audit API has no update or delete endpoint.
