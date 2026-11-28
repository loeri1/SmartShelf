# Data dictionary

Every domain table has an integer `id` primary key and millisecond `createdAt`/`updatedAt` timestamps stored in UTC. TypeORM manages a separate `migrations` bookkeeping table. MySQL uses InnoDB and utf8mb4. Monetary columns are DECIMAL(14,2); stock counts are whole units.

| Table | Important fields | Relationships / constraints |
|---|---|---|
| users | name, email, passwordHash, role, active | Unique email; role enum manager/purchasing/clerk; hash excluded from ordinary selections |
| categories | name | Unique category name |
| suppliers | name, contactPerson, email, phone, address, active | Referenced suppliers cannot be physically deleted |
| products | name, description, sku, barcode, unit, cost, price, reorderThreshold, targetStock, active | Unique SKU/barcode; optional category FK; target must exceed threshold |
| product_suppliers | productsId, suppliersId | TypeORM-managed junction; composite key and FKs |
| locations | name, kind, active | Unique name; store/warehouse/shelf |
| stock_balances | productId, locationId, quantity | Unique product/location pair; unsigned count; mutation requires product lock |
| stock_movements | productId, locationId, actorId, kind, delta, balanceAfter, unitCost, unitPrice, reason, reference | Immutable API history; signed delta, unsigned resulting balance; createdAt index; sale movements link to explicit Sales rows |
| sales | productId, processedById, locationId, movementId, quantitySold, unitPriceAtSale, saleDate | Explicit Lab 04 Sale; unique movement FK; saved atomically with stock-out; historical movement backfill |
| operation_keys | key, actorId | Globally unique stock/transfer operation key; created inside inventory transaction |
| purchase_orders | supplierId, locationId, creatorId, status, automatic | Draft/submitted/approved/partially_received/received/cancelled |
| purchase_order_items | orderId, productId, quantity, received, unitCost | Unique order/product; received cannot exceed ordered quantity; draft items cascade on draft deletion |
| receipts | idempotencyKey, orderId, actorId | Unique receipt key; receiving history preserved |
| receipt_items | receiptId, orderItemId, quantity | Accepted units per order line |
| audit_sessions | locationId, creatorId, status, reason | Open or posted |
| audit_items | auditId, productId, expected, counted | Unique audit/product; expected snapshot checked at posting |
| alerts | productId, status, quantity, urgent | Open/acknowledged/resolved; product locking suppresses duplicate unresolved alerts |
| notification_attempts | alertId, recipient, mode, status, detail | Pending/sending/mocked/accepted/failed; no provider secrets stored |
| reports | kind, from, to, locationId, storage, key, archiveError, summary | Optional location; JSON summary; private storage key, not a public URL |
| settings | autoPurchaseOrders, smsEnabled, urgentAt, recipients | Singleton ID 1; JSON E.164 recipient array |

## Normalization and accounting assumptions

Supplier relationships, order lines, receiving lines, audit lines, and location balances are separate relations. Historical stock/sale records preserve unit cost and selling price independently of current catalog pricing. A sale has an explicit Sales row with a unique stock movement link and a selling-price snapshot; this satisfies inventory sales tracking but is not a multi-line POS invoice or payment system. Product balances are an intentional performance projection of the immutable movement ledger, changed in the same transaction.

Cost valuation uses current product standard cost. Historical quantities are reconstructed by summing movements before each period boundary. Inventory turnover is sale COGS / ((opening inventory value + closing inventory value)/2). A zero denominator gives null. These reports are operational estimates, not tax or financial-accounting statements.

## Migrations and export

`InitialSchema1760000000000` creates the entity schema through TypeORM's schema builder. `OperationKeys1760000001000` adds the operation-key entity for databases initialized before that change. Runtime synchronization is disabled; the CLI must apply migrations. These bootstrap migrations use the checked-in entity definitions; future production changes should use explicit, reviewed SQL migrations rather than editing applied migrations. Automatic destructive rollback is intentionally disabled.

`database/smartshelf.sql` is generated from the actual demo database. It includes schema, relationships, migrations, and sample data. User IDs remain to preserve history, but names, emails, hashes, and active status are replaced with disabled placeholders. Import into an empty database and run db:seed afterward. Private real backups need a separate protected mysqldump workflow.

## Lab alignment migration

LabSales1795737600000 adds the sales table and backfills historic sale movements without changing products, users, balances, or the movement ledger. New sales save both records transactionally. See LAB-ALIGNMENT.md for original Lab 04/05 field-to-column mappings; different physical names preserve existing data.
