const { test } = require("node:test");
const assert = require("node:assert/strict");
const { nextQuantity } = require("../dist/inventory.service");
const { remaining } = require("../dist/purchasing.service");
const { midnight, nextDate, cents, money } = require("../dist/reports.service");
const { SmsAdapter, ReportStorage } = require("../dist/integrations");
test("stock rejects overselling, invalid values, and overflow", () => {
  assert.equal(nextQuantity(10, -10), 0);
  assert.equal(nextQuantity(5, 7), 12);
  for (const d of [-11, 0.5, NaN, 2147483647])
    assert.throws(() => nextQuantity(10, d));
});
test("receipts enforce outstanding quantities", () => {
  assert.equal(remaining(20, 5, 10), 5);
  assert.equal(remaining(20, 5, 15), 0);
  assert.throws(() => remaining(20, 5, 16));
  assert.throws(() => remaining(20, 5, 0));
});
test("business date boundaries are Manila midnight, including month rollover", () => {
  assert.equal(
    midnight("2026-11-01", "Asia/Manila").toISOString(),
    "2026-10-31T16:00:00.000Z",
  );
  assert.equal(nextDate("2026-12-31"), "2027-01-01");
  assert.throws(() => midnight("2026-02-30"));
});
test("money uses integer cent conversion", () => {
  assert.equal(cents("12.35"), 1235);
  assert.equal(money(1235 * 3), 37.05);
});
test("mock SMS never calls the network", async () => {
  process.env.SMS_MODE = "mock";
  const original = global.fetch;
  global.fetch = () => {
    throw new Error("Unexpected network call");
  };
  try {
    assert.equal(
      (await new SmsAdapter().send("+639123456789", "Test")).status,
      "mocked",
    );
  } finally {
    global.fetch = original;
  }
});
test("local report storage round trips without AWS", async () => {
  process.env.STORAGE_MODE = "local";
  process.env.STORAGE_DIRECTORY = "storage/test-reports";
  const store = new ReportStorage();
  const result = await store.put("unit-test.json", '{"ok":true}');
  assert.equal(result.storage, "local");
  assert.equal(await store.get("unit-test.json", "local"), '{"ok":true}');
});
