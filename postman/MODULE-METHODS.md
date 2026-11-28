# Website module methods

All 73 backend endpoints are included. Full CRUD examples are in Products and Suppliers. Run a chosen module guided folder in order; reference folders are alternatives, not a collection-wide run. A selected update/delete requires its earlier setup or a deliberately selected record ID.

## Overview

GET only: calculated dashboard; no editable dashboard record.

## Products

POST, GET, PUT, PATCH, DELETE. PATCH is the Lab 05 /v1 route; it changes the same products table.

## Suppliers

POST, GET, PUT, PATCH, DELETE. PATCH is the Lab 05 /v1 route; it changes the same suppliers table.

## Categories and locations

POST and GET only; no update/delete endpoints currently implemented.

## Inventory and stock movements

GET balances/history; POST intake, sale, stock-out, adjustment and transfer. History is retained; corrections use new movements.

## Sales

POST and GET; recorded sale history has no edit/delete endpoint.

## Barcode scanner

GET barcode lookup. Intake/sale actions use the inventory endpoints.

## Purchase orders and receiving

POST, GET, PUT, PATCH, DELETE for draft orders; submission/approval are PATCH, receiving is POST. Received orders cannot be deleted.

## Inventory audits

POST create/post, GET list/details. Posted history has no edit/delete endpoint.

## Alerts and notifications

GET lists; POST scan/retry; PATCH acknowledgment. No DELETE/PUT endpoints. Scanning affects all active products.

## Reports

POST generate; GET list/download. No report edit/delete endpoints.

## Team

POST create, GET list, PATCH edit/deactivate. No PUT/DELETE; deactivate staff instead of deleting history.

## Settings

GET and PUT only. This edits global automation settings; review before sending.

Visible supplier changes: name 01 CREATED -> 02 PUT UPDATED -> 03 PATCH UPDATED; phone 09111111111 -> 09222222222 -> 09333333333. Visible product changes: name follows the same sequence; price 20 -> 99 -> 149. Refresh phpMyAdmin after each mutation and filter by the saved ID. DELETE is followed by GET expecting 404.
