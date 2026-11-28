/* Run from repository root after the API starts. Never writes credentials or JWTs. */
const fs = require("node:fs/promises");
const path = require("node:path");
require("reflect-metadata");
require("dotenv").config({ path: "backend/.env" });
const { controllers } = require("../backend/dist/controllers");
const methods = [
  "GET",
  "POST",
  "PUT",
  "DELETE",
  "PATCH",
  "ALL",
  "OPTIONS",
  "HEAD",
];
async function main() {
  const base =
    process.env.ARTIFACT_API_URL ||
    `http://127.0.0.1:${process.env.PORT || 3001}/api`;
  const openapi = await (await fetch(base + "/docs-json")).json();
  await fs.writeFile("docs/openapi.json", JSON.stringify(openapi, null, 2));
  const loginResponse = await fetch(base + "/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: process.env.INITIAL_MANAGER_EMAIL,
      password: process.env.INITIAL_MANAGER_PASSWORD,
    }),
  });
  if (!loginResponse.ok) throw new Error("Artifact login failed");
  const token = (await loginResponse.json()).accessToken;
  const examples = {};
  for (const p of [
    "auth/me",
    "products?limit=2",
    "suppliers?limit=2",
    "inventory/balances?limit=2",
    "inventory/movements?limit=2",
    "dashboard",
    "settings",
    "purchase-orders",
    "audits",
    "alerts",
    "reports",
    "v1/products?limit=2",
    "v1/inventory?limit=2",
    "v1/sales?limit=2",
  ]) {
    const r = await fetch(base + "/" + p, {
      headers: { Authorization: "Bearer " + token },
    });
    let body = await r.json();
    if (p === "auth/me")
      body = {
        id: body.id,
        name: "Store Manager",
        email: "manager@example.test",
        role: body.role,
        active: body.active,
      };
    examples[p] = { status: r.status, body };
  }
  await fs.writeFile(
    "docs/response-examples.json",
    JSON.stringify(examples, null, 2),
  );
  const routes = [];
  for (const controller of controllers) {
    const prefix = Reflect.getMetadata("path", controller) || "";
    for (const name of Object.getOwnPropertyNames(controller.prototype)) {
      const fn = controller.prototype[name];
      if (typeof fn !== "function" || name === "constructor") continue;
      const method = Reflect.getMetadata("method", fn);
      if (method === undefined) continue;
      const suffix = Reflect.getMetadata("path", fn) || "";
      const url = ("/" + prefix + "/" + suffix)
        .replace(/\/+/g, "/")
        .replace(/\/$/, "");
      const roles = Reflect.getMetadata("roles", fn) || [
        "manager",
        "purchasing",
        "clerk",
      ];
      const types =
        Reflect.getMetadata("design:paramtypes", controller.prototype, name) ||
        [];
      const body = types.find(
        (t) =>
          t?.name?.endsWith("Dto") &&
          !["ListDto", "LabListDto"].includes(t.name),
      )?.name;
      routes.push({
        method: methods[method],
        path: url,
        roles,
        public: !!Reflect.getMetadata("public", fn),
        body,
        operation: name,
        tag:
          prefix === "v1"
            ? "Lab 05 versioned contract"
            : prefix === "auth"
              ? "Authentication"
              : url.includes("purchase-orders")
                ? "Purchasing"
                : url.includes("inventory") || url.includes("audits")
                  ? "Inventory"
                  : url.includes("products") ||
                      url.includes("suppliers") ||
                      url.includes("categories") ||
                      url.includes("locations")
                    ? "Catalog"
                    : "Operations",
      });
    }
  }
  await fs.writeFile(
    "docs/endpoint-inventory.json",
    JSON.stringify(routes, null, 2),
  );
  const sampleBodies = {
    LoginDto: { email: "{{email}}", password: "{{password}}" },
    UserDto: {
      name: "Postman Clerk",
      email: "clerk-{{runId}}@example.test",
      password: "{{newUserPassword}}",
      role: "clerk",
    },
    UserPatchDto: { name: "Updated Clerk", active: true },
    SupplierDto: {
      name: "Postman Supplier {{runId}}",
      contactPerson: "Sample contact",
      email: "supplier@example.test",
      phone: "",
      address: "Sample address",
      active: true,
    },
    ProductDto: {
      name: "Postman Product {{runId}}",
      sku: "PM-{{runId}}",
      barcode: "PMBC-{{runId}}",
      description: "Postman sample record",
      unit: "piece",
      cost: 100,
      price: 150,
      reorderThreshold: 5,
      targetStock: 30,
      supplierIds: ["{{supplierId}}"],
      active: true,
    },
    NamedDto: { name: "Postman Location {{runId}}" },
    StockDto: {
      productId: "{{productId}}",
      locationId: "{{locationId}}",
      kind: "intake",
      quantity: 20,
      reason: "Postman intake",
      idempotencyKey: "stock-{{$guid}}",
    },
    TransferDto: {
      productId: "{{productId}}",
      sourceId: "{{locationId}}",
      destinationId: "{{destinationId}}",
      quantity: 2,
      reason: "Postman transfer",
      idempotencyKey: "transfer-{{$guid}}",
    },
    AuditDto: {
      locationId: "{{locationId}}",
      reason: "Postman physical count",
      items: [{ productId: "{{productId}}", counted: 18 }],
    },
    OrderDto: {
      supplierId: "{{supplierId}}",
      locationId: "{{locationId}}",
      items: [{ productId: "{{productId}}", quantity: 10, unitCost: 100 }],
    },
    StatusDto: { status: "submitted" },
    ReceiveDto: {
      idempotencyKey: "receipt-{{$guid}}",
      items: [{ itemId: "{{orderItemId}}", quantity: 1 }],
    },
    ReportDto: { kind: "valuation", from: "{{today}}", to: "{{today}}" },
    SettingsDto: {
      autoPurchaseOrders: false,
      smsEnabled: false,
      urgentAt: 0,
      recipients: [],
    },
    LabProductDto: {
      sku: "LAB-{{runId}}",
      barcode: "LABBC-{{runId}}",
      productName: "Lab Notebook {{runId}}",
      unitPrice: 45,
      reorderLevel: 10,
    },
    LabProductPatchDto: { unitPrice: 50 },
    LabSupplierDto: {
      supplierName: "Lab Supplier {{runId}}",
      contactPerson: "Sample contact",
      phone: "09171234567",
      email: "supplier@example.test",
      address: "Sample Cavite address",
    },
    LabSupplierPatchDto: { phone: "09170000000" },
    LabMovementDto: {
      productId: "{{productId}}",
      movementType: "IN",
      quantityChange: 10,
      remarks: "Supplier delivery",
      locationId: "{{locationId}}",
      idempotencyKey: "lab-stock-{{$guid}}",
    },
    LabOrderDto: {
      supplierId: "{{supplierId}}",
      orderStatus: "Draft",
      locationId: "{{locationId}}",
    },
    LabOrderStatusDto: { orderStatus: "Ordered" },
    LabOrderItemDto: {
      purchaseOrderId: "{{orderId}}",
      productId: "{{productId}}",
      quantityOrdered: 20,
      unitCost: 30,
    },
    LabSaleDto: {
      productId: "{{productId}}",
      quantitySold: 2,
      unitPriceAtSale: 45,
      locationId: "{{locationId}}",
      idempotencyKey: "lab-sale-{{$guid}}",
    },
    LabUserDto: {
      fullName: "Lab Clerk {{runId}}",
      email: "lab-clerk-{{runId}}@example.test",
      role: "Clerk",
      isActive: true,
      password: "{{newUserPassword}}",
    },
    LabUserPatchDto: { isActive: false },
  };
  function raw(value) {
    return JSON.stringify(value, null, 2).replace(
      /"\{\{(productId|supplierId|locationId|destinationId|orderItemId|orderId)\}\}"/g,
      "{{$1}}",
    );
  }
  function routePath(route) {
    const resource = route.path.replace(/^\/v1/, "");
    const kind =
      resource.startsWith("/products") || resource.startsWith("/inventory")
        ? "productId"
        : resource.startsWith("/suppliers")
          ? "supplierId"
          : resource.startsWith("/users")
            ? "userId"
            : resource.startsWith("/audits")
              ? "auditId"
              : resource.startsWith("/purchase-orders")
                ? "orderId"
                : resource.startsWith("/alerts")
                  ? "alertId"
                  : resource.startsWith("/notifications")
                    ? "notificationId"
                    : "reportId";
    return route.path
      .replace(":id", "{{" + kind + "}}")
      .replace(":barcode", "{{barcode}}");
  }
  function request(
    name,
    method,
    url,
    body,
    status,
    script = [],
    noauth = false,
  ) {
    return {
      name,
      request: {
        method,
        header: body
          ? [{ key: "Content-Type", value: "application/json" }]
          : [],
        auth: noauth ? { type: "noauth" } : undefined,
        url: "{{baseUrl}}" + url,
        ...(body
          ? {
              body: {
                mode: "raw",
                raw: raw(body),
                options: { raw: { language: "json" } },
              },
            }
          : {}),
      },
      event: [
        {
          listen: "test",
          script: {
            type: "text/javascript",
            exec: [
              `pm.test('Expected status', () => pm.response.to.have.status(${status}));`,
              ...script,
            ],
          },
        },
      ],
    };
  }
  const workflow = [
    request(
      "01 Login",
      "POST",
      "/auth/login",
      sampleBodies.LoginDto,
      200,
      ["pm.collectionVariables.set('token', pm.response.json().accessToken);"],
      true,
    ),
    request("02 Current user", "GET", "/auth/me", null, 200),
    request(
      "03 Create supplier",
      "POST",
      "/suppliers",
      sampleBodies.SupplierDto,
      201,
      ["pm.collectionVariables.set('supplierId',pm.response.json().id);"],
    ),
    request(
      "04 Create product",
      "POST",
      "/products",
      { ...sampleBodies.ProductDto, active: false },
      201,
      [
        "const p=pm.response.json();pm.collectionVariables.set('productId',p.id);pm.collectionVariables.set('barcode',p.barcode);",
      ],
    ),
    request("05 Read product", "GET", "/products/{{productId}}", null, 200, [
      "pm.test('Product persisted',()=>pm.expect(pm.response.json().id).to.eql(Number(pm.collectionVariables.get('productId'))));",
    ]),
    request(
      "06 Update product",
      "PUT",
      "/products/{{productId}}",
      { ...sampleBodies.ProductDto, name: "Updated Postman Product {{runId}}", active: false },
      200,
    ),
    request(
      "07 Delete unused product",
      "DELETE",
      "/products/{{productId}}",
      null,
      200,
    ),
    request("08 Confirm deleted", "GET", "/products/{{productId}}", null, 404),
    request(
      "09 Delete unused supplier",
      "DELETE",
      "/suppliers/{{supplierId}}",
      null,
      200,
    ),
    request(
      "10 Protected route without JWT",
      "GET",
      "/products",
      null,
      401,
      [],
      true,
    ),
    request(
      "11 Invalid product input",
      "POST",
      "/products",
      { ...sampleBodies.ProductDto, cost: -1 },
      400,
    ),
  ];
  const folders = {};
  for (const r of routes) {
    const body = r.body ? sampleBodies[r.body] : undefined;
    const status = r.method === "POST" && !r.public ? 201 : 200;
    (folders[r.tag] ??= []).push(
      request(
        r.method + " " + r.path,
        r.method,
        routePath(r),
        body,
        status,
        r.path === "/auth/login"
          ? [
              "pm.collectionVariables.set('token',pm.response.json().accessToken);",
            ]
          : [],
        r.public,
      ),
    );
  }
  const collection = {
    info: {
      name: "SmartShelf - complete API collection",
      description: `${routes.length} backend routes. Start with the CRUD demonstration folder. Then configure IDs for the endpoint reference folders; they are examples, not a destructive unattended runner. Supply credentials in your local Postman environment. See docs/API.md.`,
      schema:
        "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
    },
    auth: {
      type: "bearer",
      bearer: [{ key: "token", value: "{{token}}", type: "string" }],
    },
    variable: [
      { key: "baseUrl", value: base },
      { key: "token", value: "" },
      ...[
        "productId",
        "supplierId",
        "locationId",
        "destinationId",
        "orderItemId",
        "orderId",
        "auditId",
        "userId",
        "alertId",
        "notificationId",
        "reportId",
        "barcode",
      ].map((key) => ({ key, value: "" })),
    ],
    event: [
      {
        listen: "prerequest",
        script: {
          type: "text/javascript",
          exec: [
            "if(pm.info.requestName==='03 Create supplier'||!pm.collectionVariables.get('runId'))pm.collectionVariables.set('runId',String(Date.now()));",
            "pm.collectionVariables.set('today',new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Manila',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()));",
          ],
        },
      },
    ],
    item: [
      {
        name: "START HERE - login and complete CRUD demonstration",
        item: workflow,
      },
      ...Object.entries(folders).map(([name, item]) => ({
        name: "Reference - " + name,
        item,
      })),
    ],
  };
  await fs.writeFile(
    "postman/SmartShelf.postman_collection.json",
    JSON.stringify(collection, null, 2),
  );
  require('./postman-exports.cjs').writeExports(collection);
  await fs.writeFile(
    "postman/SmartShelf.postman_environment.json",
    JSON.stringify(
      {
        name: "SmartShelf local - fill credentials privately",
        values: [
          { key: "email", value: "", enabled: true },
          { key: "password", value: "", type: "secret", enabled: true },
          { key: "newUserPassword", value: "", type: "secret", enabled: true },
        ],
        _postman_variable_scope: "environment",
      },
      null,
      2,
    ),
  );
  const md = [
    "# SmartShelf REST API",
    `\n${routes.length} implemented method/path combinations. Base path: \`/api\`. Live Swagger: \`${base}/docs\`. Lab 05 resources are under \`/api/v1\`; the existing website's unversioned endpoints remain compatible.`,
    `\nAll business routes require a bearer JWT. Role labels: manager, purchasing, clerk. POST returns 201 except login (200); GET/PUT/PATCH/DELETE return 200. Errors: 400 validation/business input; 401 absent/invalid/expired JWT or inactive user; 403 role restriction; 404 missing record; 409 duplicate/history/state/stock conflict; 429 login rate limit; 500 unexpected error.`,
    "\n## Endpoint inventory",
    "\n| Method | Path | Roles | Request DTO |",
    "|---|---|---|---|",
    ...routes.map(
      (r) =>
        `| ${r.method} | \`${r.path}\` | ${r.public ? "Public" : r.roles.join(", ")} | ${r.body || "—"} |`,
    ),
    "\n## Request examples",
    "\nFor exact Lab 04 field mappings, inventory aggregation, actor identity, secure account provisioning, and PO status mappings, see LAB-ALIGNMENT.md. All 22 proposed Lab 05 endpoints are implemented, plus four useful resource routes. Lab list responses are arrays with page/limit support. Supply a unique idempotencyKey for retried stock, sale, and receipt requests. If omitted, a key is generated for that single request; resending without the same key is a new operation.",
    ...Object.entries(sampleBodies).map(
      ([name, body]) => `\n### ${name}\n\n\`\`\`json\n${raw(body)}\n\`\`\``,
    ),
    "\n## Response examples",
    "\nSee `response-examples.json` for actual responses captured from the running application. Login returns `{accessToken, expiresIn:3600, user:{id,name,email,role}}`. Tokens are deliberately omitted from deliverables. Lists for products/suppliers/balances/movements return `{items,total,page,limit}`. The remaining list routes return arrays capped at 100. Report downloads return an attachment containing JSON.",
    "\n## Query parameters",
    "\nCatalog lists support `search`, `page`, `limit` (1–100), `active` (`true` or `false`). Products additionally accept `sort=name|sku|createdAt`, `direction=ASC|DESC`, `categoryId`. Balances accept search and locationId. Movements accept locationId/from/to and pagination; movement dates are interpreted as UTC, while report date boundaries use the configured business timezone.",
    "\n## Postman execution",
    "\nImport the collection and environment. Fill email/password locally. Run the START HERE folder for a complete harmless-to-existing-records CRUD sequence on newly created sample records. Re-run with a fresh runId if interrupted. Reference folders include every backend endpoint, but require IDs and valid state transitions; do not run every reference request blindly. Create/choose a supplier, associated product, and two locations; intake stock, transfer, audit, create a draft order, submit it, approve as manager, retrieve item IDs, then receive with a fresh idempotency key. User creation requires a private newUserPassword of 12–72 characters. Settings changes affect automation; SMS defaults to mock.",
    "\n## State and safety rules",
    "\nProducts and suppliers referenced by history cannot be deleted; archive by setting active=false through their PUT endpoint. Supplier/product PUT bodies are full editable representations. Order PUT is draft-only. Receipt lines must belong to the order and cannot exceed outstanding units. Global stock/transfer operation keys and receipt keys reject duplicates with 409. A transfer key covers both movement legs. Audit posting requires an unchanged count snapshot. Purchasing officers cannot approve orders; only managers can. Clerks can receive approved orders.",
    "\n## Errors",
    '\n```json\n{"statusCode":409,"message":"Insufficient stock or quantity exceeds supported range","timestamp":"<actual UTC timestamp>"}\n```',
    "\nA failed SMS does not roll back inventory. Failed notification retries require manager access. A `sending` attempt older than 60 seconds may be retried manually after checking the provider; this can duplicate an interrupted provider delivery. Accepted Twilio requests are not proof of final delivery.",
  ];
  await fs.writeFile("docs/API.md", md.join("\n"));
  console.log(
    `Generated OpenAPI, ${routes.length}-route inventory, response examples, and Postman collection. No credentials exported.`,
  );
}
main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
