import { database, initializeDatabase } from "./database";
import {
  User,
  Settings,
  Category,
  Supplier,
  Location,
  Product,
  Balance,
  Movement,
} from "./entities";
import { hash } from "bcryptjs";
import { writeFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
async function seed() {
  const email = process.env.INITIAL_MANAGER_EMAIL,
    password = process.env.INITIAL_MANAGER_PASSWORD;
  if (
    !email ||
    !password ||
    password.length < 12 ||
    password.startsWith("replace-")
  )
    throw new Error(
      "Set INITIAL_MANAGER_EMAIL and a strong INITIAL_MANAGER_PASSWORD (12+ characters)",
    );
  let manager = await database.manager.findOneBy(User, {
    email: email.toLowerCase(),
  });
  if (!manager)
    manager = await database.manager.save(
      User,
      database.getRepository(User).create({
        name: "Store Manager",
        email: email.toLowerCase(),
        passwordHash: await hash(password, 12),
        role: "manager",
        active: true,
      }),
    );
  if (!(await database.manager.exists(Settings, { where: { id: 1 } })))
    await database.manager.save(Settings, {
      id: 1,
      recipients: [],
      autoPurchaseOrders: false,
      smsEnabled: false,
      urgentAt: 0,
    });
  if (
    process.env.SEED_DEMO === "true" &&
    !(await database.manager.count(Product))
  ) {
    await database.transaction(async (em) => {
      const category = await em.save(Category, { name: "Demo pantry" });
      const supplier = await em.save(Supplier, {
        name: "Demo: Northstar Distribution",
        contactPerson: "Sample contact",
        email: "supplier@example.test",
        phone: "",
        address: "Sample address",
        active: true,
      });
      const warehouse = await em.save(Location, {
          name: "Demo: Main warehouse",
          kind: "warehouse",
        }),
        store = await em.save(Location, {
          name: "Demo: Store floor",
          kind: "store",
        });
      for (const [index, name] of [
        "Arabica Coffee 250g",
        "Oat Milk 1L",
        "Sea Salt Crackers",
        "Wildflower Honey",
        "Jasmine Rice 1kg",
        "Green Tea 20 bags",
      ].entries()) {
        const p = await em.save(
          Product,
          em.create(Product, {
            name: `Demo: ${name}`,
            sku: `DEMO-${1001 + index}`,
            barcode: `480000000${1001 + index}`,
            description: "Sample data for local demonstration",
            unit: "piece",
            cost: (65 + index * 30).toFixed(2),
            price: (99 + index * 40).toFixed(2),
            reorderThreshold: 8,
            targetStock: 40,
            active: true,
            category,
            suppliers: [supplier],
          }),
        );
        for (const [l, qty] of [
          [warehouse, 20 + index * 3],
          [store, index === 1 ? 2 : 10 + index],
        ] as const) {
          await em.save(Balance, { product: p, location: l, quantity: qty });
          await em.save(Movement, {
            product: p,
            location: l,
            actor: manager!,
            kind: "intake",
            delta: qty,
            balanceAfter: qty,
            unitCost: p.cost,
            unitPrice: "0",
            reason: "Clearly labeled sample opening inventory",
            reference: `seed:${p.id}:${l.id}`,
          });
        }
      }
    });
  }
  console.log(
    "Seed complete. No credentials printed. Demo data only added when SEED_DEMO=true.",
  );
}
async function exportSql() {
  const tables = await database.query("SHOW TABLES");
  let text =
    "-- SmartShelf MySQL export. Generated from the actual configured database.\nSET FOREIGN_KEY_CHECKS=0;\n";
  const escape = (value: any) =>
    value === null
      ? "NULL"
      : typeof value === "number"
        ? String(value)
        : `'${String(
            value instanceof Date
              ? value.toISOString().slice(0, 23).replace("T", " ")
              : typeof value === "object"
                ? JSON.stringify(value)
                : value,
          )
            .replace(/\\/g, "\\\\")
            .replace(/'/g, "''")
            .replace(/\u0000/g, "\\0")}'`;
  for (const row of tables) {
    const table = String(Object.values(row)[0]);
    const ddl = await database.query(
      "SHOW CREATE TABLE `" + table.replace(/`/g, "``") + "`",
    );
    text += "\n" + Object.values(ddl[0])[1] + ";\n";
    const rows = await database.query(
      "SELECT * FROM `" + table.replace(/`/g, "``") + "`",
    );
    for (const record of rows) {
      if (table === "users") {
        record.name = "Redacted user " + record.id;
        record.email = "redacted-" + record.id + "@example.test";
        record.passwordHash = "DISABLED-EXPORT-PLACEHOLDER";
        record.active = 0;
      }
      text +=
        "INSERT INTO `" +
        table +
        "` (" +
        Object.keys(record)
          .map((k) => "`" + k + "`")
          .join(",") +
        ") VALUES (" +
        Object.values(record).map(escape).join(",") +
        ");\n";
    }
  }
  text +=
    "SET FOREIGN_KEY_CHECKS=1;\n-- Users redacted and disabled for privacy; IDs preserved for foreign keys. Run db:seed after import. For a full backup use mysqldump securely.\n";
  await mkdir(resolve("../database"), { recursive: true });
  await writeFile(resolve("../database/smartshelf.sql"), text);
  console.log(
    "Export written to database/smartshelf.sql (users redacted and disabled).",
  );
}
async function main() {
  await initializeDatabase();
  try {
    if (process.argv[2] === "migrate") {
      await database.runMigrations({ transaction: "none" });
      console.log("Migrations applied");
    } else if (process.argv[2] === "seed") await seed();
    else if (process.argv[2] === "export") await exportSql();
    else throw new Error("Use migrate, seed, or export");
  } finally {
    await database.destroy();
  }
}
main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
