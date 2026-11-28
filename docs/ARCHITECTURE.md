# Architecture and ERD

Lab 03 proposed Express/PostgreSQL; the final-project stack supersedes these choices with NestJS/TypeORM/MySQL. A mobile-friendly web scanner implements the scanner client; it is not a native mobile app. The architecture drawing does not prescribe a website layout.

```mermaid
flowchart TD
  Clerk[Inventory / warehouse clerk] --> Web[React dashboard + mobile web scanner]
  Buyer[Purchasing officer] --> Web
  Manager[Store manager / owner] --> Web
  Postman[Postman client] --> API
  Web -->|REST JSON / JWT| API[NestJS controllers + validation + access guard]
  API --> Services[Catalog / Inventory / Purchasing / Alerts / Reports services]
  Services -->|transactional EntityManager| ORM[TypeORM repositories]
  ORM --> DB[(MySQL)]
  Scheduler[Minute / hourly scheduler] --> Services
  Services --> Outbox[Notification attempt outbox]
  Outbox --> SMS[Twilio adapter / mock mode]
  Services --> Archive[Report storage adapter]
  Archive --> Local[Local JSON report files]
  Archive --> S3[AWS S3 when configured]
```

Local development runs HTTP on loopback. For deployment, terminate HTTPS at a reverse proxy, forward only trusted headers, restrict CORS to your frontend, configure private database networking/backups, and keep a single scheduler instance. This project has not been deployed.

```mermaid
erDiagram
  users ||--o{ sales : processes
  products ||--o{ sales : sold
  locations ||--o{ sales : sold_at
  stock_movements ||--o| sales : records_sale
  users ||--o{ stock_movements : records
  users ||--o{ operation_keys : submits
  users ||--o{ purchase_orders : creates
  users ||--o{ receipts : receives
  users ||--o{ audit_sessions : counts
  categories o|--o{ products : categorizes
  products ||--o{ product_suppliers : offered_by
  suppliers ||--o{ product_suppliers : supplies
  products ||--o{ stock_balances : has
  locations ||--o{ stock_balances : stores
  products ||--o{ stock_movements : moves
  locations ||--o{ stock_movements : affects
  suppliers ||--o{ purchase_orders : fulfills
  locations ||--o{ purchase_orders : receives_at
  purchase_orders ||--|{ purchase_order_items : contains
  products ||--o{ purchase_order_items : ordered
  purchase_orders ||--o{ receipts : received_in
  receipts ||--|{ receipt_items : contains
  purchase_order_items ||--o{ receipt_items : fulfills
  locations ||--o{ audit_sessions : counted_at
  audit_sessions ||--|{ audit_items : contains
  products ||--o{ audit_items : counted
  products ||--o{ alerts : triggers
  alerts ||--o{ notification_attempts : notifies
  locations o|--o{ reports : filters
```

## Request trace for the video

POST `/api/inventory/movements` enters `InventoryController.stock`. The access guard verifies JWT/account/role; the validation pipe checks `StockDto`. `InventoryService.stock` opens a database transaction, locks the product, claims a unique operation key, validates the location, reads the balance, rejects insufficient stock, updates the balance, and inserts a movement with actor and cost snapshots. Commit completes before alert processing. The controller returns the persisted movement with HTTP 201. An alert refresh failure is logged separately and cannot undo the inventory transaction; the minute scheduler retries maintenance.

## Concurrency and transaction boundaries

- Product row locks serialize balance mutations even for initially absent balances. Multiple products are locked in ascending ID order.
- A transfer updates both balances and records both legs inside one transaction.
- Unique stock/transfer operation keys reject duplicate requests even across products. Receipt idempotency keys are separately unique.
- An order lock serializes receiving and status changes. All receiving lines, stock changes, receipt items, and status updates commit together.
- Audit posting locks the audit and products and rejects a stale expected quantity. Repeated posting is rejected.
- Low-stock scanning locks a product before checking open alerts and active replenishment orders. It queues notifications in the database before network sending.
- Notification workers atomically claim a pending attempt. A process crash while sending leaves an explicit interrupted state requiring manager review/retry; it is not silently resent.
- Reports use a repeatable-read database snapshot. Local file writes and S3 uploads are outside the database transaction; metadata records local fallback if S3 fails. This is a single-process classroom prototype, not a distributed job system.

## Lab 04-06 contract continuity

LabService maps the original lab JSON fields to existing storage without duplicating catalog/inventory data. /api/v1/sales writes an explicit Sale and stock ledger row in one transaction; website sales use the same InventoryService.change path. The /api/v1/inventory resource aggregates per-location balances by product. The original website endpoints remain compatible. The JWT now carries userId and role; the guard still uses the database account as the authority.
