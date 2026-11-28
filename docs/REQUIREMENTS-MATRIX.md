# Source-to-implementation matrix

The final-project PDF controls mandatory stack and submissions; Lab 03 controls the business system. Scanned Lab 03 images were inspected. Its pictures describe architecture, not website styling.

| Source | Requirement / proposal | Implementation and verification | Status |
|---|---|---|---|
| Lab 04 pp. 1-4 | Eight core entities, PK/FK, unique identifiers and data dictionary | Explicit Sales entity, versioned field adapters, lab inventory aggregation; existing data preserved | Implemented and tested |
| Lab 05 pp. 1-15 | 22 versioned endpoints and original JSON names | /api/v1 contract, PUT/PATCH, order-item and sales resources, compatible errors | All 22 implemented; 26 v1 routes total |
| Lab 06 pp. 1-2 | Active user/hash check, JWT user ID/role, permissions, validation, rate limiting, HTTPS | Existing security retained and JWT claims added | Local API tested; HTTPS deployment pending |
| Final pp. 1-2, §1-2 | Continue Lab 03; NestJS, TypeORM, MySQL, JWT, Postman, Git/GitHub | SmartShelf code uses required backend stack; MySQL migrations and API suite exercised | Backend verified; GitHub pending |
| Final p. 2, §3.1 | Login, JWT issuance, protected routes, hashing, input validation | CatalogService.login, AccessGuard, bcrypt, DTO ValidationPipe; invalid/expired/missing token tests | Tested |
| Final p. 2, §3.2 | At least two additional CRUD modules matching proposal | Products and Suppliers, complete create/read/update/delete | Tested |
| Final pp. 2-3, §3.3 | 20 endpoints and GET/POST/PUT or PATCH/DELETE | 73 distinct routes; generated inventory/OpenAPI; real HTTP suite | Implemented and exercised |
| Final p. 3, §3.4 | MySQL, entities, relationships, PK/FK, normalization | entities.ts, migrations, ERD, dictionary, actual export/restore | Tested |
| Final p. 3, §3.5 | Personal repository, reviewer access, README, ignore secrets, five meaningful commits | README, .gitignore, example configuration prepared; no repository/history fabricated | Account/history tasks pending |
| Final pp. 3-4, §3.6 | 5-10 minute narrated recording in required sequence | Script covers startup, JWT, CRUD, real-layer trace, rejection, database | Student recording/upload pending |
| Final p. 4, §3.7 | PDF chapters and cover GitHub/video links | PROJECT.md and rendered/inspected PDF; links marked pending | PDF prepared; links pending |
| Final pp. 4-5, §4 | PDF, source/repo, SQL, Postman JSON, video link | Source bundle, sanitized SQL, Postman collection, PDF | Local files prepared; video pending |
| Final pp. 5-6, §5 | Design 20 / backend 35 / API 10 / DB 10 / security 10 / tests 5 / presentation 10 | Documentation, code, tests, Q&A aligned with rubric | Instructor evaluation pending |
| Final pp. 6-7, §6 | Individual Week 17 presentation, 10-15 minutes + Q&A | Slide outline and practiced-question guide | Student presentation pending |
| Final pp. 7-9, §7 | Screenshots, working links, verified files, academic honesty | Actual API evidence and verification limits documented | Postman screenshots/links/student review pending |
| Lab 03 p. 1, Part A | Intake, post-sale stock, audits, transfers, purchasing | InventoryService, PurchasingService, audit sessions, React forms | API tested |
| Lab 03 p. 1, Part A | Barcode scanning | Camera BarcodeDetector + keyboard/manual entry, lookup and confirmed actions | Lookup tested; hardware/browser pending |
| Lab 03 pp. 1-2, Parts A-B | Automated warnings/orders, urgent Twilio SMS | Alert scheduler/outbox, duplicate suppression, draft replenishment, adapter modes | Local/mock workflows tested; live pending |
| Lab 03 pp. 1-3, Parts A-D | Monthly valuation/turnover/audit reports, S3 archive | Snapshot report generation, methodology, monthly job, local/S3 storage adapter | Totals/local tested; S3/scheduled timing pending |
| Lab 03 p. 2, Part C | User/client/application/data tiers + external API calls | Updated diagram and layered NestJS implementation | Implemented |
| Lab 03 p. 3, Part D | Scan -> central server -> inventory -> SMS/report/dashboard | Barcode lookup, transactional movements, outbox maintenance, reports and live dashboard | API flows tested; physical scan pending |

## Resolved conflicts and gaps

- Lab 03's Express and PostgreSQL choices yield to required NestJS/TypeORM/MySQL.
- React is optional for the course but included because the user requested a website.
- Mobile scanning is implemented as a responsive web client, not a native app.
- Twilio and AWS S3 are proposal features with local/mock fallbacks. No live service success is claimed.
- Labs 04-06 are now available and reviewed. The versioned /api/v1 contract implements all 22 proposed endpoints while preserving the existing website API.
- The final-project file specifies Week 17, not a calendar deadline.
- Deployment and coursework submission were explicitly excluded without further user instruction.
