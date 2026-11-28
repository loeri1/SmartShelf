# SmartShelf: Cloud-Based Retail Inventory Management System

**Student:** Gerald T. Cuario  
**Course:** ITEC 116 - IT Elective 4, Systems Integration and Architecture 2  
**Project:** Individual Systems Integration Backend Prototype  
**Instructor:** John Vincent A. Dallego, MIT  
**GitHub repository:** https://github.com/loeri1/SmartShelf (public)  
**Narrated video:** [PENDING: student must record, upload, and supply tested link]

## Table of contents

1. Project Overview
2. System Analysis
3. System Architecture
4. Database Design
5. REST API Design
6. Authentication & Security
7. Backend Implementation
8. API Testing and Validation
9. Conclusion
10. References
11. Appendix

## 1. Project Overview

SmartShelf centralizes retail inventory for inventory/warehouse clerks, purchasing officers, and store managers/business owners. It records stock changes, sales, physical counts, supplier relationships, purchase orders, and receiving. Low-stock alerts and operational reports help reduce shortages, overstocking, count errors, and unrecorded movements.

The system follows Gerald T. Cuario's Lab 03 proposal. Lab 03's proposed Express/PostgreSQL stack is replaced with NestJS/TypeORM/MySQL as required by the final-project document. The proposed mobile scanning client is implemented as a responsive web interface supporting camera detection where the browser provides BarcodeDetector, handheld keyboard-style scanners, and manual entry. No native mobile app is claimed.

The submitted work is a local backend prototype with a functional React client. Live cloud integrations are configurable but have not been verified with real credentials. This documentation distinguishes implemented behavior from student submission tasks and unverified external behavior.

## 2. System Analysis

### Existing problems

Retailers can lose sales when fast-moving items run out, lose money through overstocking, and make purchasing decisions from inaccurate manual records. Separate spreadsheets or paper logs can conceal unrecorded stock movements and delay supplier replenishment.

### Objectives

- Persist and retrieve an accurate product catalog and supplier relationships.
- Record intake, sales, stock-out, transfers, and audit adjustments with an actor and timestamp.
- Track whole-unit stock by warehouse/store/shelf location.
- Prevent negative stock and duplicate receiving.
- Provide role-specific workflows and protected APIs.
- Detect low stock, optionally draft replenishment orders, and queue urgent notifications.
- Produce valuation, stock-turnover, and movement reports from recorded data.

### Permission matrix

All active authenticated roles may view the catalog, locations, inventory, movements, orders, audits, dashboard, and alerts. The backend re-reads the current account on every request, so deactivation takes effect without waiting for token expiry.

| Action | Manager | Purchasing officer | Clerk |
|---|---|---|---|
| Product create/update/delete; category/location creation | Yes | No | No |
| Supplier create/update/delete | Yes | Yes | No |
| Intake, sales, stock-out, transfers | Yes | No | Yes |
| Manual signed stock adjustments | Yes | No | No |
| Create physical-count audit | Yes | No | Yes |
| Post audit adjustments | Yes | No | No |
| Create/edit/delete draft PO; submit/cancel eligible PO | Yes | Yes | No |
| Approve submitted PO | Yes | No | No |
| Receive approved/partially received PO | Yes | No | Yes |
| Scan low stock; acknowledge alert | Yes | Yes | No |
| Generate/download reports | Yes | Yes | No |
| Notification history/retry; team; automation settings | Yes | No | No |

### Scope and assumptions

This is an inventory system rather than a checkout/payment processor. Sales are explicit records linked uniquely to immutable stock movements, with selling-price and actor snapshots; there are no payments or multi-line sales invoices. Quantities are whole units. Monetary values use PHP display formatting and MySQL DECIMAL storage. Automatic purchasing creates drafts only and chooses the lowest-ID active associated supplier and first active location; a buyer reviews the draft before submission. Notifications are triggered when an alert becomes urgent, not continuously for every movement. Changing settings does not retroactively resend acknowledged alerts.

Labs 04-06 have now been reviewed. The implementation carries forward the eight core entities, Lab 05 versioned API/field names, and Lab 06 authentication/security flow. See LAB-ALIGNMENT.md for explicit mappings and limited improvements. The official deadline is the instructor's announced deadline; the source specifies Week 17 but no calendar date.

## 3. System Architecture

The React dashboard and mobile-friendly scanner call the REST API. NestJS controllers validate incoming DTOs and delegate to business services. Services use TypeORM repositories through a transactional EntityManager. MySQL stores relational data. The notification outbox and report storage adapters separate external service failures from stock commits.

See `ARCHITECTURE.md` for the architecture diagram, ERD, and transaction boundaries. Runtime data flow is Client/Postman -> Controller -> Service -> Repository -> MySQL, followed by the response through the service/controller to the client.

Local HTTP binds to loopback only. An HTTPS reverse proxy is required before external deployment; HTTPS deployment is not claimed. The scheduler assumes one running backend instance. Twilio defaults to mock and report storage defaults to local.

## 4. Database Design

TypeORM defines entities for users, categories, suppliers, products, product-supplier links, locations, balances, movements, operation keys, purchase orders/items, receipts/items, audit sessions/items, alerts, notification attempts, reports, settings, and explicit Sales rows. Roles use an enum on users. The product-supplier junction is managed by TypeORM's many-to-many mapping.

One-to-many relationships represent order lines, receipt lines, and audit items. Each balance is unique per product/location. SKU, barcode, user email, and idempotency keys have database uniqueness constraints. Foreign keys prevent deleting referenced history. Draft order deletion may cascade only to its unreceived draft items.

The balance table is a deliberate projection for efficient inventory lookup. Every balance change and matching ledger entry commit together. Sale movement lines preserve transaction-time unit cost and selling price. No API updates or deletes stock movements.

See `DATA-DICTIONARY.md` and the actual `database/smartshelf.sql` export for fields, keys, and relationships. The export redacts/disables users while preserving their IDs; after import, seeding creates a new private manager. Runtime synchronize is false; migrations must be applied explicitly.

## 5. REST API Design

The Lab 05 contract is implemented under /api/v1 with productName/unitPrice/reorderLevel, supplierName, quantityOnHand, movementType/quantityChange, purchase-order items, Sales, and fullName/isActive. It adds 26 routes to the original 47. Existing website routes remain compatible. Account actors come from the validated JWT and cannot be overridden. See LAB-ALIGNMENT.md for status, inventory aggregation, and physical-column mappings.

The API implements 73 distinct method/path combinations, exceeding the required 20. Products and Suppliers both provide complete CRUD in addition to authentication. The application uses GET, POST, PUT, PATCH, and DELETE.

Resource paths include `/products`, `/suppliers`, `/inventory/balances`, `/inventory/movements`, `/purchase-orders`, `/audits`, `/alerts`, and `/reports`. Every business route requires a bearer JWT. POST normally returns 201; login returns 200; other successful operations return 200. Validation errors return 400, authentication failures 401, guard authorization failures 403, missing resources 404, conflicts 409, and excessive login attempts 429.

See `API.md` for the exhaustive role/body/status inventory, `openapi.json` for machine-readable schemas, and `response-examples.json` for captured responses. List pagination is provided for products, suppliers, balances, and movements. Other history lists are limited to the latest 100 records in this prototype.

## 6. Authentication & Security

Passwords are hashed with bcrypt (cost 12), not stored in plaintext. Manager-created passwords require 12-72 characters. Login returns a one-hour HS256 JWT with issuer and audience validation and explicit userId/role claims. Business routes check the token, active account, and allowed role. Public self-registration and role escalation are absent. A manager cannot deactivate themselves or remove the last active manager.

The JWT secret must be at least 32 characters and cannot be the template placeholder. ValidationPipe transforms and validates DTOs, rejects unknown fields, and validates nested line arrays. Parameter IDs use ParseIntPipe. SQL operations use repository/query-builder parameters. An exception filter returns consistent errors without raw SQL or secrets. Helmet supplies response headers. CORS is restricted to the configured frontend origin. Login is limited to 30 attempts per IP in a 15-minute window; this in-memory limiter resets at process restart and is not distributed.

The frontend retains the token in React memory only. Refreshing the page requires login again. Database data is never substituted with browser storage. Password hashes are excluded from ordinary ORM reads and scrubbed from user-creation responses. Secret environment files, dependencies, runtime data, and logs are ignored by Git.

## 7. Backend Implementation

### Catalog and inventory

CatalogService manages products, suppliers, categories, locations, users, and settings. InventoryService validates products/locations, locks products in ascending ID order, creates balances as needed, checks resulting quantities, and persists movements. Intake adds units; sale and stock-out subtract positive requested units; manager adjustments permit signed deltas. Sale COGS and revenue use immutable snapshots.

Transfers decrement the source and increment the destination in a single transaction. Source and destination must differ. Operation keys reject duplicate submissions. Audit creation stores expected and counted quantities; posting rejects counts if inventory changed since the snapshot. Repeated posting is rejected.

### Purchasing

PurchasingService supports draft creation/editing/deletion, submission, manager approval, cancellation before receipt, and partial/full receiving. Products must belong to the selected supplier. Order locks prevent competing receipts from over-receiving. Each receipt has a unique key and line history. All stock increases, received counts, receipt rows, and status changes commit together.

### Alerts and integrations

The minute scheduler and post-stock refresh detect low stock using total units across locations. Unresolved alerts are updated rather than duplicated and resolve automatically when stock recovers. Automatic draft purchase orders are suppressed while an active order already covers the product.

Urgent notifications are queued transactionally. The worker atomically claims each pending attempt, then calls Twilio outside inventory transactions. Mock mode records `mocked` and never sends SMS. Live mode records provider acceptance or failure. Delivery callbacks are not implemented. Interrupted sends require manager review before retry because the provider may already have accepted them.

Report files are saved locally. S3 mode attempts encrypted upload and records fallback on failure. Authenticated downloads pass through the backend; no bucket is made public.

### Reporting methodology

Report dates use the configured business timezone (default Asia/Manila), converted to UTC boundaries. MySQL connections explicitly set their session timezone to UTC. Reports reconstruct historical opening/closing quantities from the movement ledger and value those quantities using product standard cost at generation. Period sale COGS sums sold units times stored movement unit cost. Turnover equals COGS divided by mean opening/closing inventory value; a zero denominator returns null. These operational reports are not FIFO or financial statements.

Manual generation accepts valuation, turnover, or audit reports and optional location. Audit downloads include the period's movement rows, including physical-count adjustments. Monthly generation checks hourly on the first business-local day and generates missing prior-month reports. Downloads are JSON with methodology, rows, summary, timezone, and period.

## 8. API Testing and Validation

Both TypeScript builds passed. Six domain tests passed. The enabled real-MySQL integration test passed with 110 recorded HTTP requests plus concurrent request assertions. It tested complete Products/Suppliers CRUD, user roles/deactivation, JWT rejection, stock intake/sales/out/adjustment, duplicate keys, atomic transfers, audit stale-count rejection, PO editing/approval/partial/full receiving, duplicate/over-receiving, low-stock suppression/resolution, automatic draft suppression, mocked SMS retries, report downloads, and exact financial totals. Direct SQL verified persisted balances. A further 55 HTTP checks passed against the Lab 04-06 contract, including field mappings, partial updates, stock/sale atomicity, actor identity, header-first orders, and secure account provisioning. The November 28 recheck passed all nine tests with no skips, including a new Postman export regression test.

The reporting test exposed a MySQL session-timezone mismatch. Connection initialization was corrected, and the full suite then passed with expected COGS, sales revenue, and closing stock. See `api-test-evidence.json` for actual method/path/status evidence and `VALIDATION.md` for limits.

The Postman collection is exported and contains all endpoints, but a manual Postman UI run and representative Postman screenshots remain student verification tasks. Browser automation was unavailable; visual responsiveness, physical camera scanning, and handheld scanner hardware have not been verified. Live Twilio/S3 and unattended month-boundary execution remain unverified. These are not presented as passed checks.

## 9. Conclusion

SmartShelf implements the required backend stack, authentication, relational database, complete business CRUD modules, and more than 20 endpoints. It extends the Lab 03 design into transactional inventory, purchasing, audit, alert, and reporting workflows with a responsive React client. The architecture separates validation, business rules, persistence, and external integrations, making request flow explainable during the defense.

The source repository is https://github.com/loeri1/SmartShelf (public). Remaining student tasks are genuine incremental development history, recording and sharing the narrated video, inserting its working cover link, collecting Postman screenshots, manual browser/hardware validation, preparing the final presentation, and submitting through Google Classroom. The initial commit captures the existing implementation; it does not reconstruct earlier lab development. Future improvements include delivery callbacks, distributed job coordination, dedicated supplier priorities, multi-line POS invoices, financial-grade costing, and additional UI accessibility testing.

## 10. References

- ITEC 116, `09_Final_Project_Student_Copy (1).pdf`, supplied final-project guidelines, pp. 1-9.
- Gerald T. Cuario, `Cuario_Gerald_LabAct#03 (1).pdf`, supplied three-page handwritten proposal and architecture.
- Gerald T. Cuario, `Caurio_Gerald_Activity04.pdf`, supplied four-page data design and ERD.
- Gerald T. Cuario, `SmartShelf_Laboratory_05_REST_API_Design.pdf`, supplied fifteen-page API specification.
- Gerald T. Cuario, `Cuario_Gerald_Activity06.pdf`, supplied two-page authentication/security design.
- NestJS documentation: https://docs.nestjs.com/
- TypeORM transactions: https://typeorm.io/docs/advanced-topics/transactions/
- MySQL 8.4 manual: https://dev.mysql.com/doc/refman/8.4/en/
- React documentation: https://react.dev/
- Twilio Messages API: https://www.twilio.com/docs/messaging/api/message-resource
- AWS SDK for JavaScript v3 S3 examples: https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/javascript_s3_code_examples.html

## 11. Appendix

- `REQUIREMENTS-RECHECK.md`: November 28 audit, corrected test/export gaps, and remaining submission tasks.

- `LAB-ALIGNMENT.md`: final-project and Labs 03-06 comparison, field mapping, and implementation decisions.
- `lab-api-test-evidence.json`: actual Lab 04-06 API verification.

- `API.md`, `openapi.json`, `response-examples.json`: endpoint and request/response reference.
- `ARCHITECTURE.md`: diagrams and request trace.
- `DATA-DICTIONARY.md`: entity/key reference and export rules.
- `VALIDATION.md`, `api-test-evidence.json`: actual checks and verification gaps.
- `DEMO-AND-PRESENTATION.md`: narrated video script, slide outline, and Q&A.
- `COMPLIANCE.md`: requirement-by-requirement status and student checklist.
- `../postman/`: collection and private-environment template.
- `../database/smartshelf.sql`: actual sanitized demo export.
