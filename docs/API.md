# SmartShelf REST API

73 implemented method/path combinations. Base path: `/api`. Live Swagger: `http://127.0.0.1:3001/api/docs`. Lab 05 resources are under `/api/v1`; the existing website's unversioned endpoints remain compatible.

All business routes require a bearer JWT. Role labels: manager, purchasing, clerk. POST returns 201 except login (200); GET/PUT/PATCH/DELETE return 200. Errors: 400 validation/business input; 401 absent/invalid/expired JWT or inactive user; 403 role restriction; 404 missing record; 409 duplicate/history/state/stock conflict; 429 login rate limit; 500 unexpected error.

## Endpoint inventory

| Method | Path | Roles | Request DTO |
|---|---|---|---|
| POST | `/auth/login` | Public | LoginDto |
| GET | `/auth/me` | manager, purchasing, clerk | — |
| GET | `/products` | manager, purchasing, clerk | — |
| GET | `/products/barcode/:barcode` | manager, purchasing, clerk | — |
| GET | `/products/:id` | manager, purchasing, clerk | — |
| POST | `/products` | manager | ProductDto |
| PUT | `/products/:id` | manager | ProductDto |
| DELETE | `/products/:id` | manager | — |
| GET | `/suppliers` | manager, purchasing, clerk | — |
| GET | `/suppliers/:id` | manager, purchasing, clerk | — |
| POST | `/suppliers` | manager, purchasing | SupplierDto |
| PUT | `/suppliers/:id` | manager, purchasing | SupplierDto |
| DELETE | `/suppliers/:id` | manager, purchasing | — |
| GET | `/categories` | manager, purchasing, clerk | — |
| POST | `/categories` | manager | NamedDto |
| GET | `/locations` | manager, purchasing, clerk | — |
| POST | `/locations` | manager | NamedDto |
| GET | `/users` | manager | — |
| POST | `/users` | manager | UserDto |
| PATCH | `/users/:id` | manager | UserPatchDto |
| GET | `/settings` | manager | — |
| PUT | `/settings` | manager | SettingsDto |
| GET | `/inventory/balances` | manager, purchasing, clerk | — |
| GET | `/inventory/movements` | manager, purchasing, clerk | — |
| POST | `/inventory/movements` | manager, clerk | StockDto |
| POST | `/inventory/transfers` | manager, clerk | TransferDto |
| GET | `/audits` | manager, purchasing, clerk | — |
| GET | `/audits/:id` | manager, purchasing, clerk | — |
| POST | `/audits` | manager, clerk | AuditDto |
| POST | `/audits/:id/post` | manager | — |
| GET | `/purchase-orders` | manager, purchasing, clerk | — |
| GET | `/purchase-orders/:id` | manager, purchasing, clerk | — |
| POST | `/purchase-orders` | manager, purchasing | OrderDto |
| PUT | `/purchase-orders/:id` | manager, purchasing | OrderDto |
| PATCH | `/purchase-orders/:id/status` | manager, purchasing | StatusDto |
| DELETE | `/purchase-orders/:id` | manager, purchasing | — |
| POST | `/purchase-orders/:id/receipts` | manager, clerk | ReceiveDto |
| GET | `/purchase-orders/:id/receipts` | manager, purchasing, clerk | — |
| GET | `/dashboard` | manager, purchasing, clerk | — |
| GET | `/alerts` | manager, purchasing, clerk | — |
| POST | `/alerts/scan` | manager, purchasing | — |
| PATCH | `/alerts/:id/acknowledge` | manager, purchasing | — |
| GET | `/notifications` | manager | — |
| POST | `/notifications/:id/retry` | manager | — |
| GET | `/reports` | manager, purchasing | — |
| POST | `/reports` | manager, purchasing | ReportDto |
| GET | `/reports/:id/download` | manager, purchasing | — |
| GET | `/v1/products` | manager, purchasing, clerk | — |
| GET | `/v1/products/:id` | manager, purchasing, clerk | — |
| POST | `/v1/products` | manager | LabProductDto |
| PUT | `/v1/products/:id` | manager | LabProductDto |
| PATCH | `/v1/products/:id` | manager | LabProductPatchDto |
| DELETE | `/v1/products/:id` | manager | — |
| GET | `/v1/suppliers` | manager, purchasing, clerk | — |
| GET | `/v1/suppliers/:id` | manager, purchasing, clerk | — |
| POST | `/v1/suppliers` | manager, purchasing | LabSupplierDto |
| PATCH | `/v1/suppliers/:id` | manager, purchasing | LabSupplierPatchDto |
| DELETE | `/v1/suppliers/:id` | manager, purchasing | — |
| GET | `/v1/inventory` | manager, purchasing, clerk | — |
| GET | `/v1/inventory/:id` | manager, purchasing, clerk | — |
| POST | `/v1/stock-movements` | manager, clerk | LabMovementDto |
| GET | `/v1/stock-movements` | manager, purchasing, clerk | — |
| POST | `/v1/purchase-orders` | manager, purchasing | LabOrderDto |
| GET | `/v1/purchase-orders` | manager, purchasing | — |
| GET | `/v1/purchase-orders/:id` | manager, purchasing | — |
| PATCH | `/v1/purchase-orders/:id` | manager, purchasing | LabOrderStatusDto |
| POST | `/v1/purchase-order-items` | manager, purchasing | LabOrderItemDto |
| GET | `/v1/purchase-order-items` | manager, purchasing | — |
| POST | `/v1/sales` | manager, clerk | LabSaleDto |
| GET | `/v1/sales` | manager | — |
| GET | `/v1/users` | manager | — |
| POST | `/v1/users` | manager | LabUserDto |
| PATCH | `/v1/users/:id` | manager | LabUserPatchDto |

## Request examples

For exact Lab 04 field mappings, inventory aggregation, actor identity, secure account provisioning, and PO status mappings, see LAB-ALIGNMENT.md. All 22 proposed Lab 05 endpoints are implemented, plus four useful resource routes. Lab list responses are arrays with page/limit support. Supply a unique idempotencyKey for retried stock, sale, and receipt requests. If omitted, a key is generated for that single request; resending without the same key is a new operation.

### LoginDto

```json
{
  "email": "{{email}}",
  "password": "{{password}}"
}
```

### UserDto

```json
{
  "name": "Postman Clerk",
  "email": "clerk-{{runId}}@example.test",
  "password": "{{newUserPassword}}",
  "role": "clerk"
}
```

### UserPatchDto

```json
{
  "name": "Updated Clerk",
  "active": true
}
```

### SupplierDto

```json
{
  "name": "Postman Supplier {{runId}}",
  "contactPerson": "Sample contact",
  "email": "supplier@example.test",
  "phone": "",
  "address": "Sample address",
  "active": true
}
```

### ProductDto

```json
{
  "name": "Postman Product {{runId}}",
  "sku": "PM-{{runId}}",
  "barcode": "PMBC-{{runId}}",
  "description": "Postman sample record",
  "unit": "piece",
  "cost": 100,
  "price": 150,
  "reorderThreshold": 5,
  "targetStock": 30,
  "supplierIds": [
    {{supplierId}}
  ],
  "active": true
}
```

### NamedDto

```json
{
  "name": "Postman Location {{runId}}"
}
```

### StockDto

```json
{
  "productId": {{productId}},
  "locationId": {{locationId}},
  "kind": "intake",
  "quantity": 20,
  "reason": "Postman intake",
  "idempotencyKey": "stock-{{$guid}}"
}
```

### TransferDto

```json
{
  "productId": {{productId}},
  "sourceId": {{locationId}},
  "destinationId": {{destinationId}},
  "quantity": 2,
  "reason": "Postman transfer",
  "idempotencyKey": "transfer-{{$guid}}"
}
```

### AuditDto

```json
{
  "locationId": {{locationId}},
  "reason": "Postman physical count",
  "items": [
    {
      "productId": {{productId}},
      "counted": 18
    }
  ]
}
```

### OrderDto

```json
{
  "supplierId": {{supplierId}},
  "locationId": {{locationId}},
  "items": [
    {
      "productId": {{productId}},
      "quantity": 10,
      "unitCost": 100
    }
  ]
}
```

### StatusDto

```json
{
  "status": "submitted"
}
```

### ReceiveDto

```json
{
  "idempotencyKey": "receipt-{{$guid}}",
  "items": [
    {
      "itemId": {{orderItemId}},
      "quantity": 1
    }
  ]
}
```

### ReportDto

```json
{
  "kind": "valuation",
  "from": "{{today}}",
  "to": "{{today}}"
}
```

### SettingsDto

```json
{
  "autoPurchaseOrders": false,
  "smsEnabled": false,
  "urgentAt": 0,
  "recipients": []
}
```

### LabProductDto

```json
{
  "sku": "LAB-{{runId}}",
  "barcode": "LABBC-{{runId}}",
  "productName": "Lab Notebook {{runId}}",
  "unitPrice": 45,
  "reorderLevel": 10
}
```

### LabProductPatchDto

```json
{
  "unitPrice": 50
}
```

### LabSupplierDto

```json
{
  "supplierName": "Lab Supplier {{runId}}",
  "contactPerson": "Sample contact",
  "phone": "09171234567",
  "email": "supplier@example.test",
  "address": "Sample Cavite address"
}
```

### LabSupplierPatchDto

```json
{
  "phone": "09170000000"
}
```

### LabMovementDto

```json
{
  "productId": {{productId}},
  "movementType": "IN",
  "quantityChange": 10,
  "remarks": "Supplier delivery",
  "locationId": {{locationId}},
  "idempotencyKey": "lab-stock-{{$guid}}"
}
```

### LabOrderDto

```json
{
  "supplierId": {{supplierId}},
  "orderStatus": "Draft",
  "locationId": {{locationId}}
}
```

### LabOrderStatusDto

```json
{
  "orderStatus": "Ordered"
}
```

### LabOrderItemDto

```json
{
  "purchaseOrderId": {{orderId}},
  "productId": {{productId}},
  "quantityOrdered": 20,
  "unitCost": 30
}
```

### LabSaleDto

```json
{
  "productId": {{productId}},
  "quantitySold": 2,
  "unitPriceAtSale": 45,
  "locationId": {{locationId}},
  "idempotencyKey": "lab-sale-{{$guid}}"
}
```

### LabUserDto

```json
{
  "fullName": "Lab Clerk {{runId}}",
  "email": "lab-clerk-{{runId}}@example.test",
  "role": "Clerk",
  "isActive": true,
  "password": "{{newUserPassword}}"
}
```

### LabUserPatchDto

```json
{
  "isActive": false
}
```

## Response examples

See `response-examples.json` for actual responses captured from the running application. Login returns `{accessToken, expiresIn:3600, user:{id,name,email,role}}`. Tokens are deliberately omitted from deliverables. Lists for products/suppliers/balances/movements return `{items,total,page,limit}`. The remaining list routes return arrays capped at 100. Report downloads return an attachment containing JSON.

## Query parameters

Catalog lists support `search`, `page`, `limit` (1–100), `active` (`true` or `false`). Products additionally accept `sort=name|sku|createdAt`, `direction=ASC|DESC`, `categoryId`. Balances accept search and locationId. Movements accept locationId/from/to and pagination; movement dates are interpreted as UTC, while report date boundaries use the configured business timezone.

## Postman execution

Import the collection and environment. Fill email/password locally. Run the START HERE folder for a complete harmless-to-existing-records CRUD sequence on newly created sample records. Re-run with a fresh runId if interrupted. Reference folders include every backend endpoint, but require IDs and valid state transitions; do not run every reference request blindly. Create/choose a supplier, associated product, and two locations; intake stock, transfer, audit, create a draft order, submit it, approve as manager, retrieve item IDs, then receive with a fresh idempotency key. User creation requires a private newUserPassword of 12–72 characters. Settings changes affect automation; SMS defaults to mock.

## State and safety rules

Products and suppliers referenced by history cannot be deleted; archive by setting active=false through their PUT endpoint. Supplier/product PUT bodies are full editable representations. Order PUT is draft-only. Receipt lines must belong to the order and cannot exceed outstanding units. Global stock/transfer operation keys and receipt keys reject duplicates with 409. A transfer key covers both movement legs. Audit posting requires an unchanged count snapshot. Purchasing officers cannot approve orders; only managers can. Clerks can receive approved orders.

## Errors

```json
{"statusCode":409,"message":"Insufficient stock or quantity exceeds supported range","timestamp":"<actual UTC timestamp>"}
```

A failed SMS does not roll back inventory. Failed notification retries require manager access. A `sending` attempt older than 60 seconds may be retried manually after checking the provider; this can duplicate an interrupted provider delivery. Accepted Twilio requests are not proof of final delivery.