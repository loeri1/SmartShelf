# Recorded validation

Revalidated November 27, 2026 (Asia/Taipei). Original implementation validation was November 7. No credentials or JWTs are included in evidence.

| Check | Result / evidence |
|---|---|
| NestJS TypeScript build | Passed |
| React TypeScript/Vite production build | Passed |
| npm dependency audit | 0 known vulnerabilities after transitive dependency updates |
| Dedicated MySQL server | MySQL 8.4.13, loopback port 13306, separate workspace data directory; no Windows service installed |
| Migration and labeled seed | Applied successfully |
| Domain test suite | 6 passed; API test intentionally skipped in default unit run |
| Enabled API workflow suite | Passed; 110 recorded HTTP requests and additional parallel-request assertions |
| JWT/authorization | Missing, invalid, expired tokens rejected; clerk/buyer restrictions and deactivated account checked |
| CRUD | Create/read/update/delete of Products and Suppliers; history-protected deletes rejected |
| Inventory | Intake, sales, stock-out, signed manager adjustment, insufficient stock, duplicate operation, transfer rollback, persisted balances checked |
| Concurrency | Two sales competing for ten units with eight requested each: exactly one succeeds, one conflicts; no negative stock |
| Audits | Posting changes quantity; repeat and stale snapshot rejected |
| Purchasing | Draft editing, submission, manager approval, partial/full receiving, duplicate/over-receipt rejection, cancellation and draft deletion checked |
| Alerts | Urgent detection, acknowledgment, duplicate suppression, recovery resolution, single active automatic draft checked |
| Notification retries | Database fixture marked failed, API retry returned mocked; domain mock never invokes network |
| Reports | All three types generated/downloaded; exact COGS=110, sales revenue=220, closing units=2 for the isolated test product |
| MySQL timezone correction | Financial assertion initially failed; explicit UTC pool session initialization fixed it; full suite passed afterward |
| Local report adapter | Round-trip passed |
| SQL export restore | Imported into a separate empty database; 6 products, 12 balances, 12 movements, 231 units, no orphaned actors, all exported accounts disabled |
| Windows launcher | Start/stop helper exercised successfully; .cmd entry points avoid the machine's restricted PowerShell script policy |
| Final regression | Both production builds passed; all 8 enabled tests passed (6 domain + original API suite + lab-aligned API suite), no skipped tests |
| Local frontend serving | Vite returned HTTP 200; this is a readiness check, not a visual browser test |

`api-test-evidence.json` records actual method/path/status checks. Test inventory is preserved in a separate database; the website is configured to a clean sample demo database.

## Verification still required

Latest Products recording demonstration: official Newman runtime passed 12 requests and 18 assertions with zero failures. It verified login, current-user access, supplier setup, product prices 20/99/149, preserved cost after PATCH, deletion, intentional final 404 and supplier cleanup. Sanitized output is in products-demo-evidence.json. The earlier VM helper supplied Intl, masking its absence in the real Postman sandbox; date scripts now use UTC+08 arithmetic. This is command-line runtime evidence, not an automated VS Code extension UI run.

Authorization recheck November 28: corrected the guided collections to declare bearer auth per protected request and explicitly populate the header from the saved token. Earlier helper runs supplied authentication independently and therefore did not verify import inheritance. The helper now reads each request's declared auth and executes its pre-request header script. Both v2.1 and v2.0 collections passed all 51 requests (102 HTTP checks total), including login/current user and the intentional no-token rejection. Manual extension verification remains pending.

Ordered Postman workflow added November 28: `SmartShelf_COMPLETE_Ordered_Testing.postman_collection.json` passed all 51 saved requests/scripts against the isolated test API, covering 35 unique method/path endpoints. Assertions include stock arithmetic, completed order status and archived sample status. Both export regression tests and official schema validation passed. See `postman/START-HERE.md` for manual import/run instructions; this automated run does not claim a Postman application UI run.

Rechecked November 28, 2026: both production builds passed; all 9 tests passed with no skips on the separate test database (110 original API checks, 55 lab API checks, six domain tests and one Postman export regression). The committed export generator now refreshes every import variant; its regression test detects stale exports and loss of the inactive-product deletion safeguard. See REQUIREMENTS-RECHECK.md for remaining course requirements.

- Manual website visual/accessibility testing and real device responsiveness: browser automation was unavailable.
- Camera BarcodeDetector and handheld scanner hardware.
- Live Twilio acceptance/delivery and AWS S3 permissions/network behavior with the student's own credentials.
- Real month-boundary scheduler operation; report generation itself was tested manually via the API.
- Postman application import/run and representative screenshots. The automated HTTP suite is separate evidence, not a claim of a Postman UI run.
- Narrated video, GitHub access and links, meaningful commit history, presentation, and classroom submission.

Do not run integration tests against real shop data. They create named test records and temporarily modify automation settings. Use a dedicated database and backend process.

## Lab alignment regression

The original workflow passed 110 recorded HTTP checks. The Lab 04-06 suite passed 55 additional HTTP checks. It verified all 22 proposed business endpoints, v1 field names, Product PUT/PATCH behavior, Supplier partial updates, role/error mappings, non-spoofable acting users, explicit Sale persistence, atomic stock-out, selling-price snapshots, compatible old website sales, header-first draft orders, PO item endpoints, real receiving, safe duplicate rejection, and account provisioning/deactivation. Tests ran on the separate smartshelf database/API, not the website database.
