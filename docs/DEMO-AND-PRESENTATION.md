# Narrated demo and presentation preparation

## Video script: target 7-8 minutes

Record your screen with your own voice. Use sample inventory and avoid displaying your .env, passwords, access token in full, or provider credentials. This script is preparation; no recording or upload has been performed.

1. **0:00-0:45 - Start backend.** Run `npm run start:dev` from the project root. Show successful NestJS startup with no errors. Introduce SmartShelf, its users, and the mandatory NestJS/TypeORM/MySQL stack.
2. **0:45-1:30 - Login and token.** In Postman, run Login with private environment credentials. Show that an accessToken is returned (collapse or mask the value). Explain that subsequent requests use Authorization: Bearer and expire after an hour.
3. **1:30-3:15 - Full CRUD.** Run the START HERE collection: create a supplier and associated product, retrieve it, update the product name, delete the unused product, confirm 404, and delete the unused supplier. Explain why products with transaction history are archived instead of physically deleted.
4. **3:15-5:30 - Trace actual code.** Open CatalogController.createProduct in `backend/src/controllers.ts`, ProductDto in `dtos.ts`, CatalogService.saveProduct, Product in `entities.ts`, and the configured MySQL tables. Explain: guard and validation -> controller -> service validates supplier/category and business rules -> TypeORM repository.save -> MySQL constraints -> stored result back to client. Mention that inventory operations add a transaction and product row lock.
5. **5:30-6:15 - Protected route rejection.** Use the no-auth Products request. Show HTTP 401. Explain how the AccessGuard rejects it before business data is accessed. Optionally show a clerk's forbidden manager request (403).
6. **6:15-7:30 - Matching database.** Show the product before update/deletion while performing CRUD or use a second retained sample record, then show that MySQL reflects the final operation. Display a query confirming deletion and the earlier created/updated values through your recorded sequence. Explain table relationships. Conclude with mock/live integration status and one lesson learned.

Upload to Drive, unlisted YouTube, or similar. Test the link from an incognito window. Put the tested repository/video links on the cover page. Do not replace the separate live Week 17 presentation with the video.

## Live presentation: 10-15 minutes plus Q&A

| Slide | Topic | Target time |
|---|---|---|
| 1 | Title, problem, objectives, users | 1 minute |
| 2 | Lab 03 continuity and required stack correction | 1 minute |
| 3 | Architecture and information flow | 1.5 minutes |
| 4 | ERD, keys, relationships, balance/ledger design | 1.5 minutes |
| 5 | API resources, methods, DTOs, sample statuses | 1 minute |
| 6 | JWT, hashing, role permissions, secret handling | 1 minute |
| 7 | Live Postman login + full CRUD + database | 3 minutes |
| 8 | Transfer/receiving rules and real test evidence | 1 minute |
| 9 | Reports, integration modes, limitations, lessons | 1 minute |
| 10 | Conclusion and Q&A | Remaining time |

Prepare your laptop, source files, running backend, accessible MySQL, imported Postman collection, documentation, slides, and a local backup of the recording. Show working behavior, not only source scrolling.

## Questions to practice

- **Why NestJS/MySQL rather than Express/PostgreSQL?** The final-project stack supersedes the Lab 03 technology choices while keeping its business system.
- **What does TypeORM do?** It maps entity objects and relations to MySQL tables and performs parameterized persistence; repositories operate inside transaction-scoped managers for inventory work.
- **Why store movements and balances?** Movements preserve audit history; balances are an efficient projection maintained atomically with history.
- **How do you prevent overselling?** Product row locks serialize changes, and resulting balances are checked before writes commit.
- **What if receiving is submitted twice?** A unique receipt key rejects the duplicate; order locks and outstanding-quantity checks prevent over-receiving.
- **What if a transfer fails halfway?** Both legs are in one database transaction and roll back together.
- **Why can an audit be rejected?** Its expected quantities are stale if stock changed after counting; a fresh audit avoids overwriting legitimate movements.
- **What if Twilio is offline?** Stock remains committed. An outbox attempt records failure for manager-reviewed retry.
- **Does accepted mean delivered?** No. It means the provider accepted the request; delivery callbacks are a future improvement.
- **How are reports calculated?** Historical quantities come from movements, standard cost is taken at generation, and sale COGS uses transaction cost snapshots. Turnover uses mean opening/closing inventory value.
- **Why explicitly set MySQL's session timezone?** Driver Date serialization alone does not control MySQL defaults; UTC sessions prevent local timestamps from being interpreted as UTC incorrectly.
- **What remains unverified?** Live external services, physical scanning hardware, unattended month-boundary operation, and manual browser/Postman UI checks.
- **What did you personally understand and change?** Explain your own review, experiments, and design decisions honestly. Do not claim authorship or testing you did not perform.
