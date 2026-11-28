# Use the organized website-module collection

Import `SmartShelf_ORGANIZED_MODULES.postman_collection.json` with your configured environment, or the local private copy `tmp/postman-local/SmartShelf_ORGANIZED_PRIVATE.postman_collection.json` with **No Environment**.

1. Open **00 - Authentication - START HERE** and send **00 LOGIN**. Expect 200.
2. Choose the website section you want to test, such as **Products** or **Suppliers**.
3. Expand **A - GUIDED...** and send its requests in order. Its setup creates its own sample IDs. Do not skip setup/POST before testing GET/PUT/PATCH/DELETE.
4. Refresh the matching table in phpMyAdmin, using **SmartShelf website - live database > smartshelf_demo**. Filter by the ID returned by POST; other records should not be edited.
5. Stop before DELETE if you want to inspect earlier changes. After DELETE, the final GET intentionally expects 404.

## Obvious changes to watch

| Module | POST | PUT | PATCH | DELETE |
|---|---|---|---|---|
| Products | Name starts 01 CREATED; price 20 | Name starts 02 PUT UPDATED; price 99; cost 30 | Name starts 03 PATCH UPDATED; price 149; cost stays 30 | Sample product disappears; GET returns 404 |
| Suppliers | Name starts 01 CREATED; phone 09111111111 | Name starts 02 PUT UPDATED; phone 09222222222; contact changes | Name starts 03 PATCH UPDATED; phone 09333333333; contact stays unchanged | Sample supplier disappears; GET returns 404 |

GET verification requests follow mutations and assert the expected values. Products/Suppliers PATCH uses the versioned Lab 05 endpoint but edits the same table as the website.

## Selecting individual reference endpoints

Each module also has **B - POST/GET/PUT/PATCH/DELETE reference endpoints** for every supported route, including the lab routes. These are alternatives, not a safe sequence to run wholesale. Open the chosen request's description. Use its guided setup first, or deliberately set the collection's required IDs to sample records you own. Requests stop before sending if a required ID or token is missing. A valid ID alone does not guarantee a workflow transition is allowed.

For an order receipt, run draft creation, submission and approval first, and refresh the saved order line after editing the draft. DELETE is for a draft, not a received order. The two purchase-order demos demonstrate these separately.

Alerts/retries require a real matching unresolved alert or failed notification ID. Reports require a generated report ID. Automation settings affect the whole system: read and review the current settings before using PUT. Do not run an entire collection containing every reference alternative.

## Why some method folders are absent

All **73 implemented endpoints** are included. An HTTP method is shown only where the backend actually supports it. Stock/sales/audit history cannot be arbitrarily rewritten or deleted; use a new adjustment, a supported workflow action, or staff deactivation. Categories/locations have POST and GET only. Settings has GET and PUT. See MODULE-METHODS.md for the complete module capability list.

The collection does not add new backend CRUD capabilities. Adding unsupported methods would require a separate backend/frontend feature change and business rules, not merely another Postman request.

Private copies contain your credentials and must remain local. Test with sample data: stock, sale, audit, order and report histories are retained. Ordinary automated alerts may process active sample products. Never use real-shop records for a classroom CRUD demonstration.

Regenerate public collection: `node scripts/build-modular-postman.cjs`. Refresh private copy too: add `--private`. Verify guided scenarios on a dedicated API with `TEST_API_URL` and `node scripts/test-modular-postman.cjs`.
