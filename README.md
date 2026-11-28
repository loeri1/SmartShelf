# SmartShelf

Cloud-Based Retail Inventory Management System · Gerald T. Cuario · ITEC 116

Source repository: [loeri1/SmartShelf](https://github.com/loeri1/SmartShelf) (private; grant your instructor access before submission).

A NestJS/TypeORM/MySQL backend and responsive React workspace for products, suppliers, inventory by location, stock intake and sales, transfers, physical audits, purchasing, low-stock alerts, and monthly reports. It carries forward the Lab 03 system while adopting the final project's mandatory stack.

## Start here on this computer

The workspace includes an ignored local Node runtime, portable MySQL server, and private `backend/.env` prepared during development. No Windows service was installed.

```powershell
.\Start-SmartShelf.cmd
```

Open **http://127.0.0.1:5173**. API documentation: **http://127.0.0.1:3001/api/docs**.

Sign in with `INITIAL_MANAGER_EMAIL` and `INITIAL_MANAGER_PASSWORD` from your **local** `backend/.env`. The generated password is intentionally excluded from documentation, source control, exports, and this chat. New accounts are created by a manager in Team.

```powershell
.\Stop-SmartShelf.cmd
```

SmartShelf prefers API port 3001 and website port 5173. If either is occupied, the launcher selects an available port and prints the actual URLs. The website proxy follows the selected API port automatically. The .cmd launcher does not change PowerShell execution policy. The launcher builds the application, starts only local processes, and writes logs under ignored `tmp/`. Keep the `tmp/` folder for this portable installation; it is excluded from submission/source control. The normal installation below does not depend on it.

The prepared deliverables are `output/SmartShelf_Source.zip` and `output/pdf/SmartShelf_Final_Project_Documentation.pdf`. The source ZIP intentionally excludes the portable runtime, dependencies, database files, and private environment configuration; use the normal installation steps after extracting it elsewhere.

## Normal installation on another computer

Requirements: Node.js 22+, npm, and a running MySQL 8.4 server. Docker is not required.

1. Create a MySQL database and dedicated application user. Use your own passwords:

```sql
CREATE DATABASE smartshelf CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'smartshelf'@'127.0.0.1' IDENTIFIED BY '<choose-a-password>';
GRANT ALL PRIVILEGES ON smartshelf.* TO 'smartshelf'@'127.0.0.1';
```

2. Copy `backend/.env.example` to `backend/.env`. Configure the database, a random JWT secret of at least 32 characters, and an initial manager password of 12–72 characters. Never commit this file.
3. From the repository root:

```sh
npm ci
npm run db:migrate
npm run db:seed
npm run build
npm run start:dev
```

4. In a separate terminal:

```sh
npm run dev:web
```

Use `http://127.0.0.1:5173`. Set `SEED_DEMO=true` before seeding to add six clearly labeled sample products, one supplier, a category, and two locations. Seeding does not overwrite an existing manager's password or duplicate products.

`start:dev` compiles once and watches the generated backend files. After changing backend TypeScript, run `npm run build -w backend` in another terminal to trigger a reload. React uses Vite hot reload.

## Testing

```sh
npm run build
npm test
```

The API integration test is skipped unless explicitly enabled. It creates test records and changes settings: use a dedicated test database/API, not a store's real inventory.

```powershell
$env:TEST_API_URL='http://127.0.0.1:3000/api'
npm run test:api -w backend
```

The test reads manager credentials from `backend/.env`; run it through the workspace npm script so the working directory is correct. Domain tests cover quantity boundaries, receiving limits, timezone/date validation, monetary conversion, and non-networked integration modes. See `docs/VALIDATION.md` and the recorded HTTP evidence for actual results and limitations.

## Alignment with your submitted labs

Labs 03-06 and the final-project PDF have been reconciled. See `docs/LAB-ALIGNMENT.md` for the brief comparison, original-field mappings, and deliberate improvements. All 22 Lab 05 endpoints are implemented under `/api/v1`, alongside the original website API (73 routes total). The manager website now includes Sales history. An additive migration preserves existing records and backfills Sales from past sale movements; it never resets your catalog or accounts.

## API and Postman

The START HERE CRUD demo uses an inactive sample product so scheduled low-stock alerts do not attach to a zero-stock item before its DELETE step. Sending **03 Create supplier** begins a fresh sample run. If an older active demo product already has an alert/history, its protected DELETE correctly returns 409; use `postman/SmartShelf_Fixed_CRUD_Demo.postman_collection.json` for a fresh demonstration rather than deleting history.

If the VS Code Postman extension reports an import error, try `postman/SmartShelf_Connection_Test.postman_collection.json` first (Login and Current user only), then `postman/SmartShelf_Compatible.postman_collection.json` for the complete SDK-normalized collection. Both alternatives were checked against the official Postman v2.1 JSON schema and loaded with the official SDK. The original collection also passes those checks; an app-side import failure still requires checking the extension's selected workspace/sign-in or using the desktop app. Use **Postman: Import → File**, not the `.env` import option, for collection JSON files.

For a prefilled local Postman setup, run `Configure-Postman.cmd`, or start SmartShelf normally (the launcher refreshes the configuration using its actual API port). Import `postman/SmartShelf.postman_collection.json` and `tmp/postman-local/SmartShelf.private.postman_environment.json`. Select **SmartShelf LOCAL - configured credentials** and send **01 Login** in the START HERE folder. Login automatically saves the token for later requests. The private environment contains your manager credentials; keep it local and exclude it from screenshots/submissions. It is under ignored `tmp/` and excluded from the source ZIP. The public environment below intentionally remains blank.

- `docs/API.md`: all endpoints, roles, request bodies, status codes, execution order.
- `docs/openapi.json`: exported OpenAPI contract.
- `docs/response-examples.json`: captured responses without tokens or credentials.
- `postman/SmartShelf.postman_collection.json`: complete endpoint collection and ordered CRUD demonstration.
- `postman/SmartShelf.postman_environment.json`: fill credentials locally after importing.

The collection's reference folders require valid IDs and order states. The START HERE folder creates and removes its own unused sample records. Stock or purchase history deliberately prevents physical deletion; set active=false instead.

## Database and reports

`npm run db:export` writes `database/smartshelf.sql` from the actual configured database. User IDs are preserved but identities/password hashes are redacted and accounts disabled. After importing into an **empty database**, run `npm run db:seed` to create your private manager account. For a private full backup, use MySQL's backup tooling and protect the resulting file.

Stock quantities are whole units. Prices use database DECIMAL columns. Inventory changes are recorded transactionally with immutable movement history. Products have standard costs; this is not FIFO accounting. Historical report quantities are reconstructed from movements and valued using standard cost at generation. Turnover is period sale COGS divided by the mean opening/closing standard-cost inventory value; a zero denominator yields null.

Reports are downloadable JSON files with methodology and metadata. Scheduled generation runs hourly on the first local day of each month, producing any missing prior-month reports. Keep one backend scheduler instance running. Manual generation supports a period of up to 366 days and an optional location.

## Integrations

Default `SMS_MODE=mock`: no SMS is sent; attempts are labeled mocked. Set `SMS_MODE=live` and configure Twilio credentials to enable real SMS. Then enable SMS and enter E.164 recipients in Settings. Accepted means Twilio accepted the request; delivery callbacks are not implemented. Failed sends remain retryable by a manager. A failed SMS cannot undo a committed stock operation.

Default `STORAGE_MODE=local`: reports are stored beneath `STORAGE_DIRECTORY`. For S3, set `STORAGE_MODE=s3`, region, bucket, and AWS credentials. The application uses PutObject/GetObject with server-side encryption and retains a local copy. If archiving fails, it records an error and serves the local report. Grant only the required bucket/key permissions. Live Twilio and S3 behavior requires your own credentials and verification.

## Structure

```text
backend/src/      NestJS controllers, services, DTOs, entities, migrations, adapters
backend/test/     Domain and real-MySQL API tests
frontend/src/    React workspace, forms, scanner, responsive styling
database/        Generated sanitized MySQL export
postman/         Importable collection and credential-free environment
docs/            Technical documentation, diagrams, API, validation, presentation
scripts/         Local launch/stop and deliverable-generation helpers
```

## Submission status

See `docs/COMPLIANCE.md`. The PDF documentation, SQL, API collection, and source are prepared. The private GitHub repository is linked above. This initial Git snapshot records the existing implementation; continue with genuine testing/refinement commits rather than recreating earlier development history. Instructor access, the minimum meaningful commit history, your narrated video, real browser/camera checks, and your presentation remain student tasks. No coursework was submitted.
