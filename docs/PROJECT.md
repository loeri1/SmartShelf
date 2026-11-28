# SmartShelf: Cloud-Based Retail Inventory Management System

**Prepared by:** Gerald T. Cuario  
**Course:** ITEC 116 - IT Elective 4, Systems Integration and Architecture 2  
**Instructor:** John Vincent A. Dallego, MIT  
**GitHub:** https://github.com/loeri1/SmartShelf (public)  
**Video:** https://drive.google.com/file/d/1js7D9GiDQyUgEfOHfMLKCFdqNRNGsxyz/view?usp=sharing

## Table of contents

1. Project Overview
2. System Analysis
3. System Architecture
4. Database Design
5. REST API Design
6. Authentication and Security
7. Backend Implementation
8. API Testing and Validation
9. Conclusion
10. Appendix

## 1. Project Overview

I developed SmartShelf to organize retail inventory in one workspace. My system helps clerks, purchasing officers and managers track products, suppliers, stock changes, sales, physical counts and purchase orders.

I continued the business idea from my Lab 03 proposal. For my final project, I used NestJS, TypeORM and MySQL to meet the required stack. My React frontend provides the website interface for these backend workflows.

My objective is to make stock information easier to check and update. Low-stock alerts, purchasing workflows and reports support decisions about replenishment and stock availability.

I currently run SmartShelf as a local prototype. I included configurable Twilio and S3 adapters, but I have not verified live cloud delivery or storage. My default demonstration uses mock SMS and local report files.

## 2. System Analysis

### Problems I address

Retailers can lose sales when products run out and tie up money in excess stock. Paper logs and separate spreadsheets can also make movements difficult to trace.

I designed my website and API around a shared MySQL database. I can inspect the same stored records in phpMyAdmin after making a change through Postman or the website.

### My objectives

- Maintain products and their supplier relationships.
- Record intake, sales, stock-out, transfers and audit adjustments.
- Track whole-unit stock at different locations.
- Prevent negative balances and duplicate receiving.
- Restrict operations according to each account's role.
- Detect low stock and optionally prepare draft replenishment orders.
- Generate valuation, turnover and movement reports.

### Roles and permissions

I use three roles: manager, purchasing officer and clerk. The backend checks the current account on every protected request, so deactivation takes effect without waiting for token expiry.

| Action | Manager | Purchasing officer | Clerk |
|---|---|---|---|
| Create, update or delete products | Yes | No | No |
| Create categories and locations | Yes | No | No |
| Create, update or delete suppliers | Yes | Yes | No |
| Intake, sales, stock-out and transfers | Yes | No | Yes |
| Signed stock adjustments | Yes | No | No |
| Create physical-count audits | Yes | No | Yes |
| Post audit adjustments | Yes | No | No |
| Manage draft orders; submit or cancel eligible orders | Yes | Yes | No |
| Approve submitted orders | Yes | No | No |
| Receive approved or partly received orders | Yes | No | Yes |
| Scan low stock and acknowledge alerts | Yes | Yes | No |
| Generate and download reports | Yes | Yes | No |
| Manage staff, settings and notification retries | Yes | No | No |

### My scope

I focus on inventory rather than payment processing. Sales preserve the product, quantity, acting user and selling price, but I have not implemented payments or multi-line sales invoices.

I use whole-unit quantities and PHP currency display, with MySQL DECIMAL storage. Automatic replenishment creates drafts for review; it does not approve or receive orders automatically.

## 3. System Architecture

I use React to send HTTP requests to my NestJS backend. The backend validates input, checks authentication and permissions, and calls a business service.

My services use TypeORM repositories to read and write MySQL records. Inventory and receiving operations use transactions so related records succeed or fail together.

### How my request flows through the layers

- Client: Postman or my website sends the request.
- Controller: receives the request and calls a service.
- DTO: defines the input and its validation rules.
- Service: checks business rules and prepares the operation.
- Repository: performs database work through TypeORM.
- Database: MySQL stores the records.
- Response: the result returns through the service and controller.

For product creation, I receive the request in createProduct in controllers.ts. I prepare the data in saveProduct in catalog.service.ts and save it with getRepository(Product).save(p). The Product entity in entities.ts defines the database mapping.

### My local deployment

I use loopback HTTP locally. External deployment would require HTTPS configuration, which I have not completed. My scheduler assumes one backend instance.

I separate SMS and report storage from stock transactions so a provider failure does not undo a valid stock operation.

## 4. Database Design

I define TypeORM entities for users, products, suppliers, categories, locations, balances, movements, sales, orders, receiving, audits, alerts, notifications, reports and settings. My product-supplier junction supports multiple suppliers per product.

Each product/location pair has one balance. Unique constraints protect SKU, barcode, user email and operation keys. Foreign keys prevent deleting referenced history.

### Balances and history

I keep balances for efficient lookup and movement records for traceability. Each stock change updates the balance and movement together in one transaction.

My sale records link to stock movements and preserve transaction-time cost and selling price. Later catalog edits do not replace those snapshots.

### Database access and export

My website uses smartshelf_demo on port 13306. My SmartShelf phpMyAdmin connection points to that database. XAMPP's database on port 3307 is separate.

I include a sanitized SQL export that preserves user IDs for relationships while redacting and disabling exported accounts. After restoring it, I use private configuration and seeding to provision an active manager.

I keep runtime schema synchronization disabled and apply migrations explicitly. Appendix B contains the data dictionary.

## 5. REST API Design

I implemented 73 distinct method/path combinations, exceeding the minimum of 20. My API includes GET, POST, PUT, PATCH and DELETE. Products and Suppliers provide complete business CRUD in addition to authentication.

I retain 47 original routes and 26 lab-compatible routes under /api/v1. The versioned API maps the lab field names to the same records used by my website.

### My Products demonstration

I use a 12-request Products-only collection for my recording. It includes login, current-user access, supplier setup, product CRUD, verification and cleanup.

| Operation | What I show | Status |
|---|---|---|
| POST | Create an inactive sample product | 201 |
| GET | Retrieve its saved details | 200 |
| PUT | Change name, description, cost and price | 200 |
| PATCH | Change name and price; preserve cost | 200 |
| DELETE | Remove the unused sample | 200 |
| GET after deletion | Confirm the sample is absent | 404 |

My sample price changes from 20 to 99 to 149. Cost changes from 10 to 30 with PUT and remains 30 after PATCH.

The versioned PATCH response uses productName/unitPrice. The normal API uses name/price. Both update the products table.

### Responses and supported operations

My business routes require a bearer JWT. POST normally returns 201; login returns 200. Successful reads, updates and deletes return 200.

I use 400 for validation errors, 401 for missing or invalid authentication, 403 for insufficient permissions, 404 for missing records, 409 for business conflicts and 429 for excessive login attempts.

I include every implemented route in my organized collection. I do not add unsupported methods just to make modules look identical. Stock history uses corrective movements, staff can be deactivated, and settings supports GET and PUT.

## 6. Authentication and Security

I hash account passwords with bcrypt at cost 12. Manager-created passwords require 12-72 characters. I exclude password hashes from ordinary responses.

My login returns a one-hour HS256 JWT. Protected routes check the token, issuer, audience, active account and allowed role. I derive the acting user from the authenticated account rather than trusting a submitted user ID.

### Account access

I use manager-provisioned staff accounts instead of public registration. A manager cannot deactivate their own account or remove the last active manager.

My frontend includes password visibility controls. It keeps the JWT in React memory, so refreshing the website requires login again.

### Input and private configuration

I validate DTO fields, nested arrays and numeric route IDs. TypeORM operations use parameters. My exception filter returns consistent errors without exposing raw SQL or credentials.

I configure Helmet headers and restrict CORS to my frontend origin. Login is limited to 30 attempts per IP in 15 minutes; this in-memory limit resets at backend restart.

I exclude private environment files, credential-filled collections, dependencies, logs and runtime data from Git and source submissions. My phpMyAdmin connection prompts for database credentials.

## 7. Backend Implementation

### Catalog and stock

I use CatalogService for products, suppliers, categories, locations, users and settings. InventoryService validates products and locations, locks rows in a consistent order, checks stock and saves movements.

Intake adds units. Sales and stock-out subtract units. Manager adjustments accept signed quantities. I preserve transaction snapshots for reporting.

### Transfers and audits

I commit both sides of a transfer in one transaction. The source and destination must differ, and operation keys reject duplicate submissions.

My audits store expected and counted quantities. Posting rejects a stale snapshot if stock changed after counting and rejects repeated posting.

### Purchasing and receiving

I support draft order creation, editing and deletion, submission, manager approval and partial/full receiving.

I check that products belong to the selected supplier. Locks, outstanding-quantity checks and unique receipt keys prevent duplicate or excessive receiving. Stock, receipt history and order status commit together.

### Alerts and integrations

My scheduler checks total stock across locations. It updates unresolved alerts rather than duplicating them and resolves them when stock recovers. It suppresses another automatic draft while an active order covers the product.

I queue urgent notifications after stock commits. Mock mode sends no SMS. Live mode can record provider acceptance or failure, but I have not verified actual delivery. Delivery callbacks are not implemented.

### Reports

I reconstruct historical quantities from movements and value them using standard cost at generation. Sales COGS uses stored movement cost. Turnover uses mean opening/closing inventory value; a zero denominator returns null.

I support valuation, turnover and audit reports with date and optional location filters. Downloads are JSON files containing methodology, period, timezone, rows and totals. These are operational reports rather than FIFO financial statements.

I save files locally by default. S3 mode is configurable, but I have not verified live permissions or uploads. My monthly job checks for missing prior-month reports on the first business-local day.

## 8. API Testing and Validation

I include recorded automated evidence so my results can be checked. Both application builds passed. My original API suite recorded 110 HTTP checks; the lab suite recorded another 55.

A later full run passed all 10 tests then present with no skips. The additional module coverage check passed separately, and my guided module workflows passed 106 HTTP checks against the isolated test database.

### My Products recording sequence

I verified the Products collection using the official Newman/Postman runtime: 12 requests, 18 assertions and zero failures.

The checks covered login, current-user access, supplier setup, product creation, visible price changes, preserved cost after PATCH, deletion and cleanup. The final GET correctly returned 404.

I keep the sample product inactive to avoid normal stock automation before deletion. In phpMyAdmin, I can inspect its ID after POST, PUT and PATCH, then confirm it is absent after DELETE.

### Problems corrected during verification

My reporting tests exposed a MySQL timezone mismatch. UTC session initialization corrected the calculation, and the expected totals then passed.

My collection used Intl, which was unavailable in the Postman sandbox. I replaced it with UTC+08 date arithmetic and verified the corrected sequence in Newman. I do not treat a response alone as proof that pre-request scripts passed.

### What I still need to complete

I have added my recording link to the cover. I still need to confirm viewer access in an incognito window, review the recording against the required duration and content, include representative Postman screenshots, and rehearse my separate live presentation.

I have not verified scanner hardware, full visual/device accessibility, live Twilio delivery, live S3 storage, external HTTPS or unattended month-boundary execution. Newman evidence is not a claim of automated testing through the VS Code extension UI.

## 9. Conclusion

I developed a working local SmartShelf prototype that connects React to a NestJS, TypeORM and MySQL backend. My system provides protected inventory, supplier, purchasing, audit and reporting workflows while retaining the purpose of my original proposal.

My Products demonstration traces a request through the controller, service and repository to MySQL, then back as a response. Visible changes and recorded tests help me explain the interface behavior and stored data.

My public repository exceeds the minimum five genuine commits. My recording link is included on the cover; the remaining work is checking access and completeness, adding screenshots, completing manual checks and preparing my presentation.

For future work, I would improve delivery callbacks, coordination across backend instances, supplier prioritization, multi-line sales and accessibility testing.

## 10. Appendix

I include the complete endpoint inventory, data dictionary, sanitized test evidence and a concise summary of my lab alignment. I exclude private credentials and JWT values.

My accompanying source documentation contains API.md, ARCHITECTURE.md, DATA-DICTIONARY.md and VALIDATION.md. My public recording collection is SmartShelf_PRODUCTS_ONLY.postman_collection.json; the private credential-filled copy stays local.
