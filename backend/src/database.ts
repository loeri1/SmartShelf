import "reflect-metadata";
import "dotenv/config";
import { DataSource, MigrationInterface, QueryRunner } from "typeorm";
import { entities } from "./entities";
// The initial migration uses TypeORM's schema builder once. synchronize remains disabled at runtime.
export class InitialSchema1760000000000 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.connection.driver.createSchemaBuilder().build();
  }
  async down(): Promise<void> {
    throw new Error(
      "Automatic destructive rollback disabled; restore a verified backup.",
    );
  }
}
export class OperationKeys1760000001000 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.connection.driver.createSchemaBuilder().build();
  }
  async down(): Promise<void> {
    throw new Error("Restore a verified backup to roll back.");
  }
}
export class LabSales1795737600000 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.query(`CREATE TABLE IF NOT EXISTS sales (
      id INT NOT NULL AUTO_INCREMENT,
      createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      productId INT NOT NULL, processedById INT NOT NULL, locationId INT NOT NULL, movementId INT NOT NULL,
      quantitySold INT UNSIGNED NOT NULL, unitPriceAtSale DECIMAL(14,2) NOT NULL, saleDate DATETIME(3) NOT NULL,
      PRIMARY KEY (id), UNIQUE KEY UQ_sales_movement (movementId),
      CONSTRAINT FK_sales_product FOREIGN KEY (productId) REFERENCES products(id) ON DELETE RESTRICT,
      CONSTRAINT FK_sales_user FOREIGN KEY (processedById) REFERENCES users(id) ON DELETE RESTRICT,
      CONSTRAINT FK_sales_location FOREIGN KEY (locationId) REFERENCES locations(id) ON DELETE RESTRICT,
      CONSTRAINT FK_sales_movement FOREIGN KEY (movementId) REFERENCES stock_movements(id) ON DELETE RESTRICT
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
    await q.query(`INSERT INTO sales (createdAt,updatedAt,productId,processedById,locationId,movementId,quantitySold,unitPriceAtSale,saleDate)
      SELECT m.createdAt,m.updatedAt,m.productId,m.actorId,m.locationId,m.id,-m.delta,m.unitPrice,m.createdAt
      FROM stock_movements m LEFT JOIN sales s ON s.movementId=m.id WHERE m.kind='sale' AND m.delta<0 AND s.id IS NULL`);
  }
  async down(): Promise<void> {
    throw new Error(
      "Sales history is preserved. Restore a verified backup to roll back.",
    );
  }
}
export const database = new DataSource({
  type: "mysql",
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 3306),
  username: process.env.DB_USERNAME || "smartshelf",
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE || "smartshelf",
  charset: "utf8mb4",
  timezone: "Z",
  entities,
  migrations: [
    InitialSchema1760000000000,
    OperationKeys1760000001000,
    LabSales1795737600000,
  ],
  synchronize: false,
  logging: false,
  extra: { connectionLimit: 10 },
  supportBigNumbers: true,
});

export async function initializeDatabase() {
  await database.initialize();
  // mysql2's timezone option controls Date serialization, not MySQL's session clock.
  // Queue UTC setup before any query on each newly opened pooled connection.
  const pool = (database.driver as any).pool;
  pool.on("connection", (connection: any) =>
    connection.query("SET time_zone = '+00:00'"),
  );
  await database.query("SET time_zone = '+00:00'");
  return database;
}
