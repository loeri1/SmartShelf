# SmartShelf alignment with Labs 03-06 and the final project

Review date: November 27, 2026. The five supplied PDFs were read, including all handwritten pages and the Lab 04 ERD/Lab 06 authentication diagram. Documents are specifications/evidence for this review, not instructions to publish, contact anyone, or replace existing records.

## Brief lab-by-lab analysis

| Source | What your submitted lab establishes | How SmartShelf now carries it forward |
|---|---|---|
| Lab 03, pp. 1-3 | Retail inventory; clerks, purchasing officers, managers; barcode intake/audits/transfers; low-stock warnings and draft purchasing; Twilio SMS; monthly valuation/turnover reports archived to S3; layered client/API/database architecture | Preserved. Current location tracking, transactional movements, audits, purchasing, alerts, reports, and integration adapters implement this business system. React is a responsive web client, not a native mobile app. |
| Lab 04, pp. 1-4 | Eight core entities: Users, Products, Suppliers, Inventory, StockMovements, PurchaseOrders, PurchaseOrderItems, Sales; PK/FK relationships; unique SKU/barcode; nonnegative prices and stock; positive ordered/sold units | The eight concepts remain. Sales now has an explicit entity/table linked to its stock movement. Existing stock balances retain location detail; the lab inventory API aggregates one record per product. Field mappings below keep the proposal traceable without renaming existing database columns. |
| Lab 05, pp. 1-15 | 22 proposed endpoints under /api/v1; canonical JSON field names; GET/POST/PUT/PATCH; page/search/sort parameters; 401 vs 403; example status/error responses | All 22 proposed endpoints are implemented, plus four useful v1 resource endpoints. PUT requires the complete set of core product fields; PATCH accepts selected fields. Original /api endpoints remain available for the existing website. |
| Lab 06, pp. 1-2 | Email/password -> active user lookup -> bcrypt hash verification -> JWT with user ID and role -> Authorization header -> protected resource; generic failed login; role restrictions, validation, rate limiting, HTTPS, password policy | Existing account/guard/hash/validation design retained. JWT now explicitly includes userId and role alongside sub. Every request still checks the actual active account and current role. Rate limiting and minimum password length remain. Local loopback HTTP is development-only; an HTTPS deployment is still required before external use. |
| Final project, pp. 1-9 | Implement the Lab 03 system, carry forward Labs 04-06, use NestJS/TypeORM/MySQL/JWT/Postman/GitHub, >=2 additional CRUD modules and >=20 endpoints, working database, complete documentation/export/video/presentation | Required technology and working business CRUD remain. There are now 73 routes: 47 existing routes + 26 lab-compatible routes. SQL/Postman/source/PDF artifacts are updated. Human submission tasks remain listed in COMPLIANCE.md. |

## Original fields and actual implementation

| Lab 04/05 concept and fields | Actual stored model | Lab-compatible API |
|---|---|---|
| Users: userId, fullName, email, passwordHash, role, isActive | users.id/name/email/passwordHash/role/active; passwords never returned | /api/v1/users returns userId/fullName/email/role/isActive; roles map to Manager, Clerk, PurchasingOfficer |
| Products: productId, sku, barcode, productName, unitPrice, reorderLevel | products.id/sku/barcode/name/price/reorderThreshold | /api/v1/products uses the lab names; optional cost, target, status and supplier extensions remain |
| Suppliers: supplierId, supplierName, contactPerson, phone, email, address | suppliers.id/name/contactPerson/phone/email/address | /api/v1/suppliers uses supplierName and supplierId |
| Inventory: inventoryId, productId, quantityOnHand, lastUpdated | stock_balances per product/location, changed transactionally with movements | /api/v1/inventory aggregates locations by product. inventoryId is the stable product ID of this aggregate resource, not a stock_balances row ID. Existing /api/inventory/balances still shows location-level rows. |
| StockMovements: movementId, productId, userId, movementType, quantityChange, movementDate, remarks | stock_movements.id/productId/actorId/kind/delta/createdAt/reason; extra location and cost snapshots | /api/v1/stock-movements exposes IN/OUT/ADJUSTMENT; IN/OUT quantities are positive magnitudes, while ADJUSTMENT may be signed and is manager-only |
| PurchaseOrders: purchaseOrderId, supplierId, createdByUserId, orderDate, orderStatus | purchase_orders.id/supplierId/creatorId/createdAt/status; location, approval and receipt extensions | /api/v1/purchase-orders supports header-first drafts, matching the lab; statuses map as described below |
| PurchaseOrderItems: purchaseOrderItemId, purchaseOrderId, productId, quantityOrdered, unitCost | purchase_order_items.id/orderId/productId/quantity/unitCost plus received quantity | /api/v1/purchase-order-items adds/views lines; draft-only edits preserve receiving history |
| Sales: saleId, productId, processedByUserId, quantitySold, unitPriceAtSale, saleDate | sales.id/productId/processedById/quantitySold/unitPriceAtSale/saleDate, linked to location and a unique movementId | /api/v1/sales creates and reviews sales; the manager website has a Sales history screen |

Lab 04's handwritten "Orders" and "OrderItems" are the PurchaseOrders/PurchaseOrderItems resources clarified in the typed Lab 05 document. Capitalization and field presentation are mapped explicitly; existing physical tables are not destructively renamed.

## Deliberate, limited improvements

- **Required stack wins:** Lab 03's Express/PostgreSQL choices are replaced by NestJS/TypeORM/MySQL because the final-project guideline explicitly requires that stack.
- **Preserve records:** Existing products, suppliers, users, stock balances, and movement history are retained. Notebook, Pen, ABC Supplies, and Maria Reyes in Lab 05 are illustrative examples, not instructions to overwrite your actual catalog or accounts.
- **Explicit sales without double stock-out:** A Sale row and its movement/balance changes are committed in the same transaction. Existing sale movements are backfilled once; the unique movement link prevents duplicate backfill. Reports continue to use the movement ledger and therefore do not double-count the new Sales rows.
- **Keep useful location detail:** Lab 04's product-level inventory is available as an aggregate; the warehouse/store/shelf extension is retained because Lab 03 requires transfers.
- **Preserve cost history:** The unitPriceAtSale is a transaction snapshot. The existing website's sale form uses the product's current selling price; the lab API can supply a valid sale price. The original product proposal has no standard-cost field; v1 unitCost is an optional extension and defaults to zero until an actual cost is configured, rather than inventing a cost from the selling price.
- **Safe actors:** userId, createdByUserId, and processedByUserId may be supplied for lab compatibility, but must match the authenticated account. Omitting them uses that account. A request cannot impersonate another employee.
- **Safe account provisioning:** v1 account creation accepts a manager-supplied password extension. If omitted as in the lab example, a strong random initial password is returned once to the authenticated manager, never stored in plaintext. Do not expose that response in a recording or public export. PasswordHash is never accepted or returned.
- **Prevent duplicate operations:** Supply the same idempotencyKey when retrying a stock/sale/receiving request. Omitting it creates a fresh server key for that request; a later request without the original key is a new operation. This is an implementation safeguard beyond the lab's example fields.
- **Choose a stock location:** v1 stock, sale, and order requests may include locationId. If omitted, the lowest-ID active location is selected. A sale never silently pulls quantities from a different location. Use an explicit location for production workflows.
- **Empty orders stay drafts:** Header-first v1 orders may initially have no items. They cannot be submitted/ordered/received until valid items exist. Adding an order line associates its product with the selected supplier if needed, since Lab 04 did not require supplierIds on the product resource.
- **Preserve approvals and receipts:** Draft maps to draft; Ordered maps to submitted/approved/partially_received; Received maps to received; Cancelled maps to cancelled. workflowStatus exposes the detailed implementation state. A purchasing officer's Ordered action submits; a manager's Ordered action approves. Marking Received through v1 is manager-only and actually receives outstanding lines transactionally; it never changes the label without updating stock. Clerks retain the dedicated receiving workflow in the existing website API.
- **Deletion for final-project CRUD:** Lab 05 mostly proposes C/R/U. Safe product/supplier DELETE routes are retained to satisfy the final-project full CRUD requirement; referenced records are archived instead.
- **Consistent error examples:** Errors include success:false, statusCode, message, errors, and timestamp. Existing clients can still read message.

## What the final project still requires

The backend remains the main deliverable. React and Docker are optional in the course, although React is included for this website. Authentication plus Products and Suppliers satisfy the additional-CRUD requirement. Endpoint quantity alone is not sufficient: database persistence, correct relations, validation, permissions, tests, and documentation must work together.

Submit the technical PDF; a personal GitHub repository link (preferred) or permitted source ZIP; SQL export; Postman JSON; and a working link to a 5-10 minute narrated video. The cover must include repository/video links. Maintain at least five genuine meaningful commits, keep secrets/dependencies out of Git, and provide instructor access. Present individually for 10-15 minutes plus Q&A in Week 17. The supplied guideline does not state a calendar deadline.

The narrated recording must show, in order: backend startup; login/JWT; one complete Postman CRUD sequence; a real-file trace through controller/service/repository/database and back; a protected-route rejection without a token; and matching database data. The recording does not replace the live presentation.

Rubric: documentation 20%, backend 35%, REST documentation 10%, database 10%, authentication/security 10%, Postman testing 5%, presentation 10%.

## Verification and limits

Automated tests run against a separate database. The original six domain tests, original HTTP workflow suite, and new lab API suite are recorded in VALIDATION.md, api-test-evidence.json, and lab-api-test-evidence.json. Private pre-change backup and preservation checks stay under ignored tmp/backups. No test fixtures are inserted into the website database.

Live Twilio/S3, camera/handheld hardware, HTTPS deployment, manual Postman screenshots, genuine Git history, video, and presentation still need the student's own configuration or actions. Browser visual QA remains separately identified; no screenshots or external integration results are fabricated.

## Reviewed source files

- 09_Final_Project_Student_Copy (1).pdf - 9 pages.
- Cuario_Gerald_LabAct#03 (1).pdf - 3 scanned pages.
- Caurio_Gerald_Activity04.pdf - 4 scanned pages, including ERD/data dictionary.
- SmartShelf_Laboratory_05_REST_API_Design.pdf - 15 pages, including 22 specification cards.
- Cuario_Gerald_Activity06.pdf - 2 scanned pages, including authentication/security flow.
