const { test } = require("node:test");
const assert = require("node:assert/strict");
require("dotenv").config();
const base = process.env.TEST_API_URL;
test(
  "Labs 04-06 contract and safe integration with the existing website",
  { skip: !base },
  async (t) => {
    const tag = Date.now() + "lab";
    let token = "";
    const evidence = [];
    async function call(method, path, body, status = 200, auth = token) {
      const r = await fetch(base + "/" + path, {
        method,
        headers: {
          ...(auth ? { Authorization: "Bearer " + auth } : {}),
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      const d = await r.json();
      evidence.push({ method, path, status: r.status });
      assert.equal(r.status, status, JSON.stringify({ path, d }));
      return d;
    }
    const login = await call(
      "POST",
      "auth/login",
      {
        email: process.env.INITIAL_MANAGER_EMAIL,
        password: process.env.INITIAL_MANAGER_PASSWORD,
      },
      200,
      "",
    );
    token = login.accessToken;
    const claims = JSON.parse(
      Buffer.from(token.split(".")[1], "base64url").toString(),
    );
    assert.equal(claims.userId, login.user.id);
    assert.equal(claims.role, "manager");
    const clerk = await call(
      "POST",
      "v1/users",
      {
        fullName: "Lab test clerk",
        email: "labclerk-" + tag + "@example.test",
        role: "Clerk",
      },
      201,
    );
    assert.equal(clerk.role, "Clerk");
    assert.ok(clerk.initialPassword);
    assert.equal(clerk.passwordHash, undefined);
    const clerkLogin = await call(
      "POST",
      "auth/login",
      { email: clerk.email, password: clerk.initialPassword },
      200,
      "",
    );
    const ct = clerkLogin.accessToken;
    await call("GET", "v1/users");
    await call("PATCH", "v1/users/" + clerk.userId, {
      fullName: "Lab test updated clerk",
    });
    const supplier = await call(
      "POST",
      "v1/suppliers",
      {
        supplierName: "Lab supplier " + tag,
        contactPerson: "Sample contact",
        phone: "09171234567",
        email: "sample@example.test",
        address: "Sample Cavite address",
      },
      201,
    );
    await call("GET", "v1/suppliers");
    await call("GET", "v1/suppliers/" + supplier.supplierId);
    const supplierPatch = await call(
      "PATCH",
      "v1/suppliers/" + supplier.supplierId,
      { phone: "09170000000" },
    );
    assert.equal(supplierPatch.supplierName, supplier.supplierName);
    const productBody = {
      sku: "LAB-" + tag,
      barcode: "LABBC-" + tag,
      productName: "Lab Notebook " + tag,
      unitPrice: 45,
      reorderLevel: 10,
    };
    await call("POST", "v1/products", productBody, 403, ct);
    const product = await call("POST", "v1/products", productBody, 201);
    assert.equal(product.productName, productBody.productName);
    assert.equal(product.unitPrice, 45);
    const p = await call("GET", "products/" + product.productId);
    assert.equal(p.name, product.productName);
    assert.equal(Number(p.price), 45);
    await call("GET", "v1/products?search=" + encodeURIComponent(tag));
    await call("GET", "v1/products/" + product.productId);
    await call("PUT", "v1/products/" + product.productId, {
      ...productBody,
      productName: "Lab Notebook A5 " + tag,
      unitPrice: 48,
      reorderLevel: 12,
    });
    const patched = await call("PATCH", "v1/products/" + product.productId, {
      unitPrice: 50,
    });
    assert.equal(patched.productName, "Lab Notebook A5 " + tag);
    assert.equal(patched.unitPrice, 50);
    assert.equal(patched.reorderLevel, 12);
    await call("POST", "v1/products", productBody, 409);
    await call(
      "PATCH",
      "v1/products/" + product.productId,
      { unitPrice: -1 },
      400,
    );
    const locations = await call("GET", "locations");
    assert.ok(locations.length);
    const inBody = {
      productId: product.productId,
      userId: clerk.userId,
      movementType: "IN",
      quantityChange: 20,
      remarks: "Lab delivery",
      locationId: locations[0].id,
      idempotencyKey: "lab-in-" + tag,
    };
    await call(
      "POST",
      "v1/stock-movements",
      { ...inBody, userId: login.user.id },
      403,
      ct,
    );
    const movement = await call("POST", "v1/stock-movements", inBody, 201, ct);
    assert.equal(movement.movementType, "IN");
    assert.equal(movement.quantityChange, 20);
    assert.equal(movement.userId, clerk.userId);
    await call("POST", "v1/stock-movements", inBody, 409, ct);
    await call("GET", "v1/stock-movements?productId=" + product.productId);
    await call("GET", "v1/inventory?productId=" + product.productId);
    let inv = await call("GET", "v1/inventory/" + product.productId);
    assert.equal(inv.quantityOnHand, 20);
    const saleBody = {
      productId: product.productId,
      processedByUserId: clerk.userId,
      quantitySold: 2,
      unitPriceAtSale: 45,
      locationId: locations[0].id,
      idempotencyKey: "lab-sale-" + tag,
    };
    const sale = await call("POST", "v1/sales", saleBody, 201, ct);
    assert.equal(sale.quantitySold, 2);
    assert.equal(sale.unitPriceAtSale, 45);
    await call("POST", "v1/sales", saleBody, 409, ct);
    await call(
      "POST",
      "v1/sales",
      { ...saleBody, quantitySold: 100, idempotencyKey: "lab-over-" + tag },
      409,
      ct,
    );
    await call("GET", "v1/sales", undefined, 403, ct);
    const sales = await call("GET", "v1/sales?productId=" + product.productId);
    assert.equal(sales.length, 1);
    inv = await call("GET", "v1/inventory/" + product.productId);
    assert.equal(inv.quantityOnHand, 18);
    const order = await call(
      "POST",
      "v1/purchase-orders",
      {
        supplierId: supplier.supplierId,
        createdByUserId: login.user.id,
        orderStatus: "Draft",
        locationId: locations[0].id,
      },
      201,
    );
    await call(
      "PATCH",
      "v1/purchase-orders/" + order.purchaseOrderId,
      { orderStatus: "Ordered" },
      409,
    );
    const item = await call(
      "POST",
      "v1/purchase-order-items",
      {
        purchaseOrderId: order.purchaseOrderId,
        productId: product.productId,
        quantityOrdered: 5,
        unitCost: 30,
      },
      201,
    );
    assert.equal(item.quantityOrdered, 5);
    await call(
      "GET",
      "v1/purchase-order-items?purchaseOrderId=" + order.purchaseOrderId,
    );
    await call("GET", "v1/purchase-orders");
    await call("GET", "v1/purchase-orders/" + order.purchaseOrderId);
    const ordered = await call(
      "PATCH",
      "v1/purchase-orders/" + order.purchaseOrderId,
      { orderStatus: "Ordered" },
    );
    assert.equal(ordered.orderStatus, "Ordered");
    assert.equal(ordered.workflowStatus, "approved");
    await call(
      "POST",
      "v1/purchase-order-items",
      {
        purchaseOrderId: order.purchaseOrderId,
        productId: product.productId,
        quantityOrdered: 2,
        unitCost: 30,
      },
      409,
    );
    const received = await call(
      "PATCH",
      "v1/purchase-orders/" + order.purchaseOrderId,
      { orderStatus: "Received", idempotencyKey: "lab-receipt-" + tag },
    );
    assert.equal(received.orderStatus, "Received");
    await call(
      "PATCH",
      "v1/purchase-orders/" + order.purchaseOrderId,
      { orderStatus: "Received", idempotencyKey: "lab-receipt-" + tag },
      409,
    );
    inv = await call("GET", "v1/inventory/" + product.productId);
    assert.equal(inv.quantityOnHand, 23);
    // An old website sale must also create a row visible through the lab Sales resource.
    await call(
      "POST",
      "inventory/movements",
      {
        productId: product.productId,
        locationId: locations[0].id,
        kind: "sale",
        quantity: 1,
        reason: "Existing website sale",
        idempotencyKey: "legacy-sale-" + tag,
      },
      201,
    );
    const both = await call("GET", "v1/sales?productId=" + product.productId);
    assert.equal(both.length, 2);
    assert.deepEqual(
      both.map((s) => s.unitPriceAtSale).sort((a, b) => a - b),
      [45, 50],
    );
    await call("DELETE", "v1/products/" + product.productId, undefined, 409);
    await call("DELETE", "v1/suppliers/" + supplier.supplierId, undefined, 409);
    const unused = await call(
      "POST",
      "v1/products",
      {
        ...productBody,
        sku: "DELETE-" + tag,
        barcode: "DELETEBC-" + tag,
        productName: "Unused test",
      },
      201,
    );
    await call("DELETE", "v1/products/" + unused.productId);
    await call("GET", "v1/products/" + unused.productId, undefined, 404);
    const unusedSupplier = await call(
      "POST",
      "v1/suppliers",
      { supplierName: "Unused supplier " + tag },
      201,
    );
    await call("DELETE", "v1/suppliers/" + unusedSupplier.supplierId);
    await call("PATCH", "v1/users/" + clerk.userId, { isActive: false });
    await call("GET", "v1/products", undefined, 401, ct);
    await call("GET", "v1/products", undefined, 401, "");
    const err = await call("GET", "v1/products/999999", undefined, 404);
    assert.equal(err.success, false);
    assert.ok(Array.isArray(err.errors));
    const mysql = require("mysql2/promise");
    const db = await mysql.createConnection({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT),
      user: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_DATABASE,
    });
    try {
      const [[counts]] = await db.query(
        "SELECT COUNT(*) AS sales FROM sales WHERE productId=?",
        [product.productId],
      );
      assert.equal(Number(counts.sales), 2);
      const [[balance]] = await db.query(
        "SELECT SUM(quantity) AS total FROM stock_balances WHERE productId=?",
        [product.productId],
      );
      assert.equal(Number(balance.total), 22);
    } finally {
      await db.end();
    }
    require("node:fs").writeFileSync(
      "../docs/lab-api-test-evidence.json",
      JSON.stringify(
        {
          recordedAt: new Date().toISOString(),
          requests: evidence.length,
          evidence,
        },
        null,
        2,
      ),
    );
    t.diagnostic(
      evidence.length + " lab-aligned HTTP requests verified against MySQL",
    );
  },
);
