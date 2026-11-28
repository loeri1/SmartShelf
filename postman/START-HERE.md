# Import this collection for ordered testing

Use **SmartShelf_COMPLETE_Ordered_Testing.postman_collection.json**.
Collection name: **SmartShelf - COMPLETE Ordered Testing**.

If the VS Code Postman extension rejects this import, try `SmartShelf_Ordered_Testing_Import_Alternative.postman_collection.json`. It contains the same 51 requests in Postman v2.0 format with simple URL strings. The main v2.1 export also includes explicit collection/folder/request identifiers. Neither file's local validation proves that an extension import succeeded. If both are rejected, reload VS Code using **Developer: Reload Window**, then retry or import into the Postman desktop app.

It contains **51 numbered requests covering 35 distinct method/path endpoints**. Repeated requests verify changes and error handling; the distinct count exceeds the required 20.

1. Start SmartShelf using `Start-SmartShelf.cmd`. Wait for its website/API URLs and ready message.
2. In Postman, Import the collection file above.
3. Import `tmp/postman-local/SmartShelf.private.postman_environment.json` and select **SmartShelf LOCAL - configured credentials**. Startup refreshes its API URL. If needed, run `Configure-Postman.cmd` to regenerate it. Keep this file private.
4. Expand the collection. Run folders **01 through 06**, requests **01 through 51**, in order. Either open each request and click Send, or use Run collection with all six folders selected and **one iteration**. Avoid running individual folders on their own before their prerequisites.
5. Check Test Results: every request should pass. Requests labeled expected 400/401/404/409 deliberately demonstrate rejection; those responses are correct. The runner stops on an unexpected HTTP status.

| Folder | Purpose |
|---|---|
| 01 | Manager login and current account |
| 02 | Complete supplier/product CRUD and deletion confirmation |
| 03 | New category, supplier, warehouse, store and inventory product |
| 04 | Intake, duplicate rejection, sale, overselling rejection, transfer, balances, sale history and physical audit |
| 05 | Draft order, update, submission, approval, full receipt and completed status |
| 06 | Manager reads, no-token rejection, invalid input, history protection and product archival |

JWT and IDs are saved automatically inside the collection; do not enter IDs manually. Login resets saved IDs and starts a fresh run. Use the initial **manager** account, since this workflow includes manager-only operations.

Authorization correction: every protected request now explicitly uses Bearer Token and sets the Authorization header from the collection's saved token. A missing token stops the request with a message to run Login first. After importing this corrected file, send **01 Login as manager** (200), then **02 Read current user** (200). A local file change does not update an already imported collection; replace/reimport it and reopen requests from that collection, rather than using old request tabs.

Run on sample/test data. The disposable CRUD product/supplier are deleted. The inventory sample is archived at the end; its balances, locations, audit, sale and purchase/receiving history remain for inspection. Existing records are not deliberately edited or deleted. Global automation settings are only read. Active sample inventory can participate in the system's normal automation while testing; mock SMS/local storage are recommended.

If interrupted, restart from request 01 with one iteration. This creates a fresh sample and retains the earlier run's history. Do not repeat intake/receipt requests with the same run ID unless checking duplicate rejection.

Automated verification: `TEST_API_URL` must point to a separate test API, then run `node scripts/test-postman-guided.cjs` from the root. This executes the saved request bodies and Postman scripts; it is not evidence of a manual Postman UI run.
