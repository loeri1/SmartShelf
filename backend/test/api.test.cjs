const { test } = require("node:test");
const assert = require("node:assert/strict");
require("dotenv").config();
const base = process.env.TEST_API_URL;
test(
  "real MySQL API workflows and authorization",
  { skip: !base },
  async (t) => {
    let token = "",
      clerkToken = "",
      purchasingToken = "";
    const suffix = Date.now();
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
      const data = await r.json();
      evidence.push({ method, path, status: r.status });
      assert.equal(r.status, status, JSON.stringify({ path, data }));
      return data;
    }
    await call("GET", "products", undefined, 401, "");
    await call("GET", "products", undefined, 401, "invalid");
    await call(
      "POST",
      "auth/login",
      { email: "nobody@example.test", password: "wrong" },
      401,
      "",
    );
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
    await call("GET", "auth/me");
    const jwt = require("@nestjs/jwt");
    const expired = new jwt.JwtService({ secret: process.env.JWT_SECRET }).sign(
      { sub: login.user.id },
      { expiresIn: -1, issuer: "smartshelf", audience: "smartshelf-web" },
    );
    await call("GET", "products", undefined, 401, expired);
    const clerk = await call(
      "POST",
      "users",
      {
        name: "Test Clerk",
        email: `clerk${suffix}@example.test`,
        password: "Test-only-password-2026",
        role: "clerk",
      },
      201,
    );
    const buyer = await call(
      "POST",
      "users",
      {
        name: "Test Buyer",
        email: `buyer${suffix}@example.test`,
        password: "Test-only-password-2026",
        role: "purchasing",
      },
      201,
    );
    clerkToken = (
      await call(
        "POST",
        "auth/login",
        { email: clerk.email, password: "Test-only-password-2026" },
        200,
        "",
      )
    ).accessToken;
    purchasingToken = (
      await call(
        "POST",
        "auth/login",
        { email: buyer.email, password: "Test-only-password-2026" },
        200,
        "",
      )
    ).accessToken;
    await call("GET", "users");
    await call("PATCH", `users/${clerk.id}`, { name: "Test Clerk Updated" });
    await call("GET", "users", undefined, 403, clerkToken);
    const supplier = await call(
      "POST",
      "suppliers",
      { name: `Test Supplier ${suffix}` },
      201,
    );
    await call("GET", "suppliers");
    await call("GET", `suppliers/${supplier.id}`);
    await call("PUT", `suppliers/${supplier.id}`, {
      name: `Test Supplier Updated ${suffix}`,
    });
    const category = await call(
      "POST",
      "categories",
      { name: `Test Category ${suffix}` },
      201,
    );
    await call("GET", "categories");
    const loc = await call(
        "POST",
        "locations",
        { name: `Test Warehouse ${suffix}`, kind: "warehouse" },
        201,
      ),
      dest = await call(
        "POST",
        "locations",
        { name: `Test Store ${suffix}`, kind: "store" },
        201,
      );
    await call("GET", "locations");
    const payload = {
      name: `Test Product ${suffix}`,
      sku: `TEST-${suffix}`,
      barcode: `TESTBC-${suffix}`,
      cost: 10,
      price: 20,
      reorderThreshold: 5,
      targetStock: 30,
      categoryId: category.id,
      supplierIds: [supplier.id],
    };
    await call("POST", "products", payload, 403, clerkToken);
    await call("POST", "products", { ...payload, cost: -1 }, 400);
    const product = await call("POST", "products", payload, 201);
    await call("DELETE", `suppliers/${supplier.id}`, undefined, 409);
    await call("GET", "products");
    await call("GET", `products/${product.id}`);
    await call("GET", `products/barcode/${product.barcode}`);
    await call("GET", "products/barcode/unknown-test", undefined, 404);
    await call("POST", "products", payload, 409);
    await call("PUT", `products/${product.id}`, {
      ...payload,
      name: payload.name + " Updated",
    });
    await call("GET", "products?sort=passwordHash", undefined, 400);
    const movement = {
      productId: product.id,
      locationId: loc.id,
      kind: "intake",
      quantity: 20,
      reason: "Test intake",
      idempotencyKey: `intake-${suffix}`,
    };
    await call("POST", "inventory/movements", movement, 201, clerkToken);
    await call("POST", "inventory/movements", movement, 409);
    await call(
      "POST",
      "inventory/movements",
      {
        ...movement,
        kind: "sale",
        quantity: 30,
        idempotencyKey: `oversell-${suffix}`,
      },
      409,
    );
    await call(
      "POST",
      "inventory/movements",
      {
        ...movement,
        kind: "sale",
        quantity: 3,
        idempotencyKey: `sale-${suffix}`,
      },
      201,
    );
    await call(
      "POST",
      "inventory/movements",
      {
        ...movement,
        kind: "stock_out",
        quantity: 1,
        idempotencyKey: `out-${suffix}`,
      },
      201,
    );
    await call(
      "POST",
      "inventory/movements",
      {
        ...movement,
        kind: "adjustment",
        quantity: -1,
        idempotencyKey: `adjust-${suffix}`,
      },
      400,
      clerkToken,
    );
    await call(
      "POST",
      "inventory/movements",
      {
        ...movement,
        kind: "adjustment",
        quantity: -1,
        idempotencyKey: `adjust-${suffix}`,
      },
      201,
    );
    const transfer = {
      productId: product.id,
      sourceId: loc.id,
      destinationId: dest.id,
      quantity: 5,
      reason: "Test transfer",
      idempotencyKey: `transfer-${suffix}`,
    };
    await call("POST", "inventory/transfers", transfer, 201);
    await call("POST", "inventory/transfers", transfer, 409);
    await call(
      "POST",
      "inventory/transfers",
      { ...transfer, quantity: 100, idempotencyKey: `bad-transfer-${suffix}` },
      409,
    );
    const balances = await call("GET", "inventory/balances?limit=100");
    assert.equal(
      balances.items
        .filter((b) => b.product.id === product.id)
        .reduce((s, b) => s + b.quantity, 0),
      15,
    );
    await call("GET", "inventory/movements");
    const audit = await call(
      "POST",
      "audits",
      {
        locationId: dest.id,
        reason: "Test physical count",
        items: [{ productId: product.id, counted: 4 }],
      },
      201,
      clerkToken,
    );
    await call("GET", "audits");
    await call("GET", `audits/${audit.id}`);
    await call("POST", `audits/${audit.id}/post`, {}, 403, clerkToken);
    await call("POST", `audits/${audit.id}/post`, {}, 201);
    await call("POST", `audits/${audit.id}/post`, {}, 409);
    const stale = await call(
      "POST",
      "audits",
      {
        locationId: dest.id,
        reason: "Test stale count",
        items: [{ productId: product.id, counted: 4 }],
      },
      201,
    );
    await call(
      "POST",
      "inventory/movements",
      {
        ...movement,
        locationId: dest.id,
        quantity: 1,
        idempotencyKey: `stale-${suffix}`,
      },
      201,
    );
    await call("POST", `audits/${stale.id}/post`, {}, 409);
    const orderPayload = {
      supplierId: supplier.id,
      locationId: loc.id,
      items: [{ productId: product.id, quantity: 10, unitCost: 10 }],
    };
    const order = await call(
      "POST",
      "purchase-orders",
      orderPayload,
      201,
      purchasingToken,
    );
    await call("GET", "purchase-orders");
    await call("GET", `purchase-orders/${order.id}`);
    await call("PUT", `purchase-orders/${order.id}`, orderPayload);
    await call("PATCH", `purchase-orders/${order.id}/status`, {
      status: "submitted",
    });
    await call(
      "PATCH",
      `purchase-orders/${order.id}/status`,
      { status: "approved" },
      409,
      purchasingToken,
    );
    await call("PATCH", `purchase-orders/${order.id}/status`, {
      status: "approved",
    });
    const fresh = await call("GET", `purchase-orders/${order.id}`);
    const receipt = {
      idempotencyKey: `receipt-${suffix}`,
      items: [{ itemId: fresh.items[0].id, quantity: 4 }],
    };
    await call(
      "POST",
      `purchase-orders/${order.id}/receipts`,
      receipt,
      201,
      clerkToken,
    );
    await call("POST", `purchase-orders/${order.id}/receipts`, receipt, 409);
    await call(
      "POST",
      `purchase-orders/${order.id}/receipts`,
      {
        idempotencyKey: `overreceipt-${suffix}`,
        items: [{ itemId: fresh.items[0].id, quantity: 7 }],
      },
      409,
    );
    await call(
      "POST",
      `purchase-orders/${order.id}/receipts`,
      {
        idempotencyKey: `receipt2-${suffix}`,
        items: [{ itemId: fresh.items[0].id, quantity: 6 }],
      },
      201,
    );
    assert.equal(
      (await call("GET", `purchase-orders/${order.id}`)).status,
      "received",
    );
    await call("GET", `purchase-orders/${order.id}/receipts`);
    await call("DELETE", `purchase-orders/${order.id}`, undefined, 409);
    const draft = await call("POST", "purchase-orders", orderPayload, 201);
    await call("DELETE", `purchase-orders/${draft.id}`);
    const cancelled = await call("POST", "purchase-orders", orderPayload, 201);
    await call("PATCH", `purchase-orders/${cancelled.id}/status`, {
      status: "cancelled",
    });
    await call(
      "POST",
      `purchase-orders/${cancelled.id}/receipts`,
      { ...receipt, idempotencyKey: `cancel-${suffix}` },
      409,
    );
    await call("GET", "settings");
    await call("PUT", "settings", {
      autoPurchaseOrders: true,
      smsEnabled: true,
      urgentAt: 1,
      recipients: ["+639000000000"],
    });
    const currentBalances = await call("GET", "inventory/balances?limit=100");
    for (const b of currentBalances.items.filter(
      (b) => b.product.id === product.id && b.quantity > 0,
    ))
      await call(
        "POST",
        "inventory/movements",
        {
          ...movement,
          locationId: b.location.id,
          kind: "stock_out",
          quantity: b.quantity,
          idempotencyKey: "deplete-" + suffix + "-" + b.id,
        },
        201,
      );
    await call("POST", "alerts/scan", {}, 201);
    const lowAlerts = await call("GET", "alerts");
    const low = lowAlerts.find(
      (a) => a.product.id === product.id && a.status !== "resolved",
    );
    assert.ok(low?.urgent);
    await call("PATCH", "alerts/" + low.id + "/acknowledge", {});
    const notes = await call("GET", "notifications");
    assert.ok(
      notes.some((n) => n.alert.id === low.id && n.status === "mocked"),
    );
    await call("POST", "alerts/scan", {}, 201);
    const repeatAlerts = await call("GET", "alerts");
    assert.equal(
      repeatAlerts.filter(
        (a) => a.product.id === product.id && a.status !== "resolved",
      ).length,
      1,
    );
    const autoOrders = await call("GET", "purchase-orders");
    assert.equal(
      autoOrders.filter(
        (o) =>
          o.automatic &&
          o.items.some((i) => i.product.id === product.id) &&
          o.status === "draft",
      ).length,
      1,
    );
    const concurrent = await Promise.all(
      [1, 2].map(async (n) => {
        const r = await fetch(base + "/inventory/movements", {
          method: "POST",
          headers: {
            Authorization: "Bearer " + token,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...movement,
            kind: "sale",
            quantity: 1,
            idempotencyKey: "concurrent-zero-" + suffix + "-" + n,
          }),
        });
        return r.status;
      }),
    );
    assert.deepEqual(concurrent, [409, 409]);
    await call(
      "POST",
      "inventory/movements",
      { ...movement, quantity: 10, idempotencyKey: "recover-" + suffix },
      201,
    );
    const recovered = await call("GET", "alerts");
    assert.equal(recovered.find((a) => a.id === low.id).status, "resolved");
    const concurrentSales = await Promise.all(
      [1, 2].map(async (n) => {
        const r = await fetch(base + "/inventory/movements", {
          method: "POST",
          headers: {
            Authorization: "Bearer " + token,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...movement,
            kind: "sale",
            quantity: 8,
            idempotencyKey: "concurrent-sales-" + suffix + "-" + n,
          }),
        });
        return r.status;
      }),
    );
    assert.deepEqual(concurrentSales.sort(), [201, 409]);
    await call("PUT", "settings", {
      autoPurchaseOrders: false,
      smsEnabled: false,
      urgentAt: 0,
      recipients: [],
    });
    const mysql = require("mysql2/promise");
    const sql = await mysql.createConnection({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT),
      user: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_DATABASE,
    });
    try {
      const [rows] = await sql.query(
        "SELECT SUM(quantity) AS quantity FROM stock_balances WHERE productId=?",
        [product.id],
      );
      assert.equal(Number(rows[0].quantity), 2);
      const [notes] = await sql.query(
        "SELECT n.id FROM notification_attempts n JOIN alerts a ON a.id=n.alertId WHERE a.productId=? ORDER BY n.id LIMIT 1",
        [product.id],
      );
      if (notes.length) {
        await sql.query(
          "UPDATE notification_attempts SET status=? WHERE id=?",
          ["failed", notes[0].id],
        );
        const retry = await call(
          "POST",
          "notifications/" + notes[0].id + "/retry",
          {},
          201,
        );
        assert.equal(retry.status, "mocked");
      }
    } finally {
      await sql.end();
    }
    await call("POST", "alerts/scan", {}, 201);
    const alerts = await call("GET", "alerts");
    if (alerts.some((a) => a.status === "open"))
      await call(
        "PATCH",
        `alerts/${alerts.find((a) => a.status === "open").id}/acknowledge`,
        {},
      );
    await call("GET", "notifications");
    await call("POST", "notifications/999999/retry", {}, 404);
    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Manila",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
    for (const kind of ["valuation", "turnover", "audit"]) {
      const report = await call(
        "POST",
        "reports",
        { kind, from: today, to: today },
        201,
      );
      const res = await fetch(base + `/reports/${report.id}/download`, {
        headers: { Authorization: "Bearer " + token },
      });
      assert.equal(res.status, 200);
      const body = await res.json();
      const reportRow = body.rows.find((r) => r.productId === product.id);
      assert.ok(reportRow);
      assert.equal(reportRow.costOfGoodsSold, 110);
      assert.equal(reportRow.salesRevenue, 220);
      assert.equal(reportRow.closingQuantity, 2);
    }
    await call("GET", "reports");
    await call("GET", "reports", undefined, 403, clerkToken);
    await call("GET", "dashboard");
    await call("DELETE", `products/${product.id}`, undefined, 409);

    const unused = await call(
      "POST",
      "products",
      {
        ...payload,
        sku: `DELETE-${suffix}`,
        barcode: `DELETEBC-${suffix}`,
        name: "Delete test",
        active: false,
      },
      201,
    );
    await call("DELETE", `products/${unused.id}`);
    await call("GET", `products/${unused.id}`, undefined, 404);
    const unusedSupplier = await call(
      "POST",
      "suppliers",
      { name: "Delete test" },
      201,
    );
    await call("DELETE", `suppliers/${unusedSupplier.id}`);
    await call("GET", `suppliers/${unusedSupplier.id}`, undefined, 404);
    await call("PATCH", `users/${clerk.id}`, { active: false });
    await call("GET", "products", undefined, 401, clerkToken);
    require("node:fs").writeFileSync(
      "../docs/api-test-evidence.json",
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
      `${evidence.length} HTTP requests validated against real MySQL`,
    );
  },
);
