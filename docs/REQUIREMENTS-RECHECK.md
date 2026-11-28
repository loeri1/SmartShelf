# Requirements recheck — November 28, 2026

The final-project guidelines are the grading requirements. Labs 03–06 describe the system to carry forward; their earlier Express/PostgreSQL choices are superseded by the mandatory NestJS/TypeORM/MySQL stack. Detailed source mappings remain in REQUIREMENTS-MATRIX.md and LAB-ALIGNMENT.md.

## Implemented and verified

- NestJS, TypeORM and MySQL; JWT login, hashed passwords, role restrictions and DTO validation.
- Product and supplier CRUD; 73 implemented method/path combinations, exceeding the minimum 20. The 22 Lab 05 endpoints remain available under `/api/v1`.
- Lab 04 entity mappings and Lab 06 authentication behavior; inventory, movements, sales, purchasing, receiving, audits, alerts and reports retain the Lab 03 business scope.
- Public personal repository, README, private configuration exclusions, SQL export, PDF documentation and Postman exports.
- Both production builds passed in this recheck. All 9 tests passed with no skips using the separate test database: 110 original API checks, 55 lab API checks, six domain tests and one Postman export regression test.

## Gaps corrected in this recheck

1. The backend `test:api` command previously ran only the original API suite. It now runs the Lab 04–06 suite too.
2. Deliverable regeneration previously refreshed only the original Postman collection. A committed generator now also refreshes the compatible collection, two-request connection test and 11-request fixed CRUD demo from the same source. It works without a running API when only rebuilding those imports.
3. Added a regression test for inactive disposable demo products, fresh run identifiers, inherited bearer authentication, no-auth rejection, canonical request URLs and stale exported files. The inactive-product correction already existed; the missing piece was a permanent check and reproducible export path.

Run `node scripts/postman-exports.cjs` from the repository root to refresh the three imports. To regenerate API documentation and all collections from a running backend, use `node scripts/generate-deliverables.cjs`.

## Still required before submission

Latest revision: the Products recording collection passed the official Newman runtime (12 requests, 18 assertions, zero failures). Eight genuine commits were verified. The References chapter was removed at the student's request; the course's references requirement is therefore unmet in this edition. The 10-page speaking guide now matches the Products-only collection.

| Item | Next action |
|---|---|
| Representative Postman screenshots in the PDF | Run the fixed CRUD demo, capture actual requests/responses and include them in the documentation. Automated JSON evidence does not replace the specified screenshots. |
| Narrated 5–10 minute video | Follow DEMO-AND-PRESENTATION.md, record your voice and real application, upload it, test access, and add its link to the cover. |
| Presentation slides and Week 17 presentation | Turn the prepared outline into slides, rehearse the 10–15 minute presentation and prepare for Q&A. |
| Five meaningful commits | Met: eight genuine commits verified on main. Review the real changes before presenting. |
| Manual website/device checks | Check desktop/mobile screens, barcode camera or scanner, and the manual fallback. |
| Final hand-in | Review the PDF, SQL and JSON files; submit the public repository and required deliverables through the course channel. |

Live Twilio/S3 and externally deployed HTTPS remain unverified. Mock SMS and local report storage are explicitly identified development modes; do not present them as verified cloud deployment. The project is technically functional, but the remaining evidence and presentation requirements mean the entire course submission is not yet complete.
