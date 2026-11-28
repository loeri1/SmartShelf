# Final-project compliance and remaining tasks

Sources: final-project guideline sections 2-7 and Cuario Lab 03 Parts A-D. Labs 04-06 have now been supplied and reviewed; see LAB-ALIGNMENT.md. No calendar deadline is invented.

Latest audit: [REQUIREMENTS-RECHECK.md](REQUIREMENTS-RECHECK.md). November 28 recheck: production builds passed; 9 tests passed with no skips and 165 API checks. Test commands now include the lab suite, and Postman import variants have a reproducible generator and regression check.

| Requirement | Implementation / evidence | Status |
|---|---|---|
| Carry forward Labs 04-06 | Eight core entities; 22 specified endpoints; JWT/role/error flow; lab API tests | Reconciled and tested |
| Continue Lab 03 system | SmartShelf inventory, scanner, purchasing, SMS/storage adapters | Implemented |
| NestJS, TypeORM, MySQL | backend source, migrations, actual SQL export | Implemented and exercised |
| JWT login, hashed passwords, protected routes, validation | security.ts, CatalogService, DTOs, API evidence | Tested |
| At least 2 business CRUD modules | Products and Suppliers | Tested |
| At least 20 endpoints; GET/POST/PUT or PATCH/DELETE | 73 business/auth method-path combinations | Implemented; endpoint inventory exported |
| Correct relational design and ORM entities | Entity relations, ERD, dictionary, constraints | Implemented; MySQL exercised |
| README, ignore dependencies/secrets | Root README/.gitignore and .env.example | Prepared |
| Personal GitHub repository and instructor access | Public https://github.com/loeri1/SmartShelf | Public access verified; submit the repository link |
| Five meaningful commits | Eight actual commits verified on main; earlier history was not fabricated | Minimum met |
| PDF documentation including TOC and required chapters | PROJECT.md and generated PDF | Prepared locally; review before submission |
| Cover GitHub/video links | Public GitHub link and supplied Google Drive recording link added | Viewer access still needs an incognito check |
| SQL database export | database/smartshelf.sql; users redacted/disabled | Generated from real demo database |
| Postman collection export | postman/SmartShelf.postman_collection.json | Prepared; manual Postman run pending |
| Representative API screenshots | Actual JSON evidence supplied; no fabricated screenshots | Student must capture Postman screenshots |
| 5-10 minute narrated video in required order | Recording link supplied and added to cover | Duration, narration, required sequence and sharing access not independently verified |
| Week 17 10-15 minute presentation plus Q&A | Outline and questions prepared | Student must rehearse/present |
| React frontend | Responsive API-connected workspace | Build passed; visual/device QA pending |
| Barcode workflows, intake, transfers, audits | Mobile web scanner, manual fallback and stock forms | API workflows tested; camera/hardware pending |
| Low stock and automatic draft orders | Product locking, active-order suppression, alert maintenance | Tested |
| Urgent SMS | Twilio/live and clearly labeled mock adapter, outbox/retries | Mock tested; live unverified |
| S3 report archive | Local storage + S3 upload/read and fallback | Local tested; live unverified |
| Monthly valuation/turnover/audit reports | Date-bounded snapshot reports and first-day job | Generation/totals tested; unattended timing pending |
| HTTPS | Local loopback HTTP; reverse-proxy deployment documented | External deployment not performed |
| Documentation matches implementation | API/data/architecture references generated or checked | Prepared; final student review required |

## Before handing in

Documentation revision: the References chapter was removed at the student's request. The course checklist requires references, so this edition leaves that documentation item unmet. Eight actual commits were verified on main, meeting the minimum five. The Products recording demo passed Newman with 12 requests, 18 assertions and zero failures; see products-demo-evidence.json.

- [ ] Open and review the PDF; replace cover link placeholders.
- [ ] Follow the README on a clean checkout/database.
- [ ] Import Postman, run the demonstration, and include actual screenshots.
- [ ] Check the website on desktop and mobile, including scanner fallback.
- [x] Create the public repository under your own GitHub account: https://github.com/loeri1/SmartShelf.
- [x] Make the repository public so the instructor can review it without a collaborator invitation.
- [ ] Use real incremental commits during your own reviewed development; do not manufacture history.
- [ ] Record your own spoken 5-10 minute walkthrough and test the sharing link in incognito.
- [ ] Prepare presentation slides, working laptop/database/API, and Q&A explanations.
- [ ] Verify `.sql`, `.json`, source, and PDF open; exclude private `.env`, dependencies, and runtime data.
- [ ] Submit all required items through Google Classroom by the announced deadline.
