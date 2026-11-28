import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  ManyToMany,
  JoinTable,
  OneToMany,
  Unique,
  Index,
  Relation,
} from "typeorm";

export type Role = "manager" | "purchasing" | "clerk";
export abstract class Base {
  @PrimaryGeneratedColumn() id: number;
  @CreateDateColumn({
    type: "datetime",
    precision: 3,
    default: () => "CURRENT_TIMESTAMP(3)",
  })
  createdAt: Date;
  @UpdateDateColumn({
    type: "datetime",
    precision: 3,
    default: () => "CURRENT_TIMESTAMP(3)",
    onUpdate: "CURRENT_TIMESTAMP(3)",
  })
  updatedAt: Date;
}
@Entity("users")
export class User extends Base {
  @Column({ type: "varchar", length: 120 }) name: string;
  @Column({ type: "varchar", length: 190, unique: true }) email: string;
  @Column({ type: "varchar", length: 255, select: false }) passwordHash: string;
  @Column({ type: "enum", enum: ["manager", "purchasing", "clerk"] })
  role: Role;
  @Column({ type: "boolean", default: true }) active: boolean;
}
@Entity("categories")
export class Category extends Base {
  @Column({ type: "varchar", length: 100, unique: true }) name: string;
}
@Entity("suppliers")
export class Supplier extends Base {
  @Column({ type: "varchar", length: 150 }) name: string;
  @Column({ type: "varchar", length: 120, default: "" }) contactPerson: string;
  @Column({ type: "varchar", length: 190, default: "" }) email: string;
  @Column({ type: "varchar", length: 40, default: "" }) phone: string;
  @Column({ type: "varchar", length: 300, default: "" }) address: string;
  @Column({ type: "boolean", default: true }) active: boolean;
}
@Entity("products")
export class Product extends Base {
  @Column({ type: "varchar", length: 150 }) name: string;
  @Column({ type: "varchar", length: 500, default: "" }) description: string;
  @Column({ type: "varchar", length: 64, unique: true }) sku: string;
  @Column({ type: "varchar", length: 64, unique: true }) barcode: string;
  @Column({ type: "varchar", length: 30, default: "piece" }) unit: string;
  @Column({ type: "decimal", precision: 14, scale: 2 }) cost: string;
  @Column({ type: "decimal", precision: 14, scale: 2 }) price: string;
  @Column({ type: "int", unsigned: true, default: 5 }) reorderThreshold: number;
  @Column({ type: "int", unsigned: true, default: 30 }) targetStock: number;
  @Column({ type: "boolean", default: true }) active: boolean;
  @ManyToOne(() => Category, { nullable: true, onDelete: "RESTRICT" })
  category: Relation<Category> | null;
  @ManyToMany(() => Supplier, { eager: true })
  @JoinTable({ name: "product_suppliers" })
  suppliers: Relation<Supplier[]>;
}
@Entity("locations")
export class Location extends Base {
  @Column({ type: "varchar", length: 100, unique: true }) name: string;
  @Column({ type: "varchar", length: 30, default: "store" }) kind: string;
  @Column({ type: "boolean", default: true }) active: boolean;
}
@Entity("stock_balances")
@Unique(["product", "location"])
export class Balance extends Base {
  @ManyToOne(() => Product, { nullable: false, onDelete: "RESTRICT" })
  product: Relation<Product>;
  @ManyToOne(() => Location, { nullable: false, onDelete: "RESTRICT" })
  location: Relation<Location>;
  @Column({ type: "int", unsigned: true, default: 0 }) quantity: number;
}
@Entity("stock_movements")
@Index(["createdAt"])
export class Movement extends Base {
  @ManyToOne(() => Product, { nullable: false, onDelete: "RESTRICT" })
  product: Relation<Product>;
  @ManyToOne(() => Location, { nullable: false, onDelete: "RESTRICT" })
  location: Relation<Location>;
  @ManyToOne(() => User, { nullable: false, onDelete: "RESTRICT" })
  actor: Relation<User>;
  @Column({ type: "varchar", length: 30 }) kind: string;
  @Column({ type: "int" }) delta: number;
  @Column({ type: "int", unsigned: true }) balanceAfter: number;
  @Column({ type: "decimal", precision: 14, scale: 2 }) unitCost: string;
  @Column({ type: "decimal", precision: 14, scale: 2, default: 0 })
  unitPrice: string;
  @Column({ type: "varchar", length: 500 }) reason: string;
  @Column({ type: "varchar", length: 100 }) reference: string;
}
@Entity("operation_keys")
export class OperationKey extends Base {
  @Column({ type: "varchar", length: 100, unique: true }) key: string;
  @ManyToOne(() => User, { nullable: false, onDelete: "RESTRICT" })
  actor: Relation<User>;
}
// Lab 04 Sales is an explicit record linked one-to-one to its stock-out ledger entry.
@Entity("sales")
@Unique(["movement"])
export class Sale extends Base {
  @ManyToOne(() => Product, { nullable: false, onDelete: "RESTRICT" })
  product: Relation<Product>;
  @ManyToOne(() => User, { nullable: false, onDelete: "RESTRICT" })
  processedBy: Relation<User>;
  @ManyToOne(() => Location, { nullable: false, onDelete: "RESTRICT" })
  location: Relation<Location>;
  @ManyToOne(() => Movement, { nullable: false, onDelete: "RESTRICT" })
  movement: Relation<Movement>;
  @Column({ type: "int", unsigned: true }) quantitySold: number;
  @Column({ type: "decimal", precision: 14, scale: 2 }) unitPriceAtSale: string;
  @Column({ type: "datetime", precision: 3 }) saleDate: Date;
}
export type OrderStatus =
  | "draft"
  | "submitted"
  | "approved"
  | "partially_received"
  | "received"
  | "cancelled";
@Entity("purchase_orders")
export class PurchaseOrder extends Base {
  @ManyToOne(() => Supplier, { nullable: false, onDelete: "RESTRICT" })
  supplier: Relation<Supplier>;
  @ManyToOne(() => Location, { nullable: false, onDelete: "RESTRICT" })
  location: Relation<Location>;
  @ManyToOne(() => User, { nullable: false, onDelete: "RESTRICT" })
  creator: Relation<User>;
  @Column({
    type: "enum",
    enum: [
      "draft",
      "submitted",
      "approved",
      "partially_received",
      "received",
      "cancelled",
    ],
    default: "draft",
  })
  status: OrderStatus;
  @Column({ type: "boolean", default: false }) automatic: boolean;
  @OneToMany(() => OrderItem, (i) => i.order, { cascade: ["insert"] })
  items: Relation<OrderItem[]>;
}
@Entity("purchase_order_items")
@Unique(["order", "product"])
export class OrderItem extends Base {
  @ManyToOne(() => PurchaseOrder, (o) => o.items, {
    nullable: false,
    onDelete: "CASCADE",
  })
  order: Relation<PurchaseOrder>;
  @ManyToOne(() => Product, { nullable: false, onDelete: "RESTRICT" })
  product: Relation<Product>;
  @Column({ type: "int", unsigned: true }) quantity: number;
  @Column({ type: "int", unsigned: true, default: 0 }) received: number;
  @Column({ type: "decimal", precision: 14, scale: 2 }) unitCost: string;
}
@Entity("receipts")
export class Receipt extends Base {
  @Column({ type: "varchar", length: 80, unique: true }) idempotencyKey: string;
  @ManyToOne(() => PurchaseOrder, { nullable: false, onDelete: "RESTRICT" })
  order: Relation<PurchaseOrder>;
  @ManyToOne(() => User, { nullable: false, onDelete: "RESTRICT" })
  actor: Relation<User>;
  @OneToMany(() => ReceiptItem, (i) => i.receipt, { cascade: ["insert"] })
  items: Relation<ReceiptItem[]>;
}
@Entity("receipt_items")
export class ReceiptItem extends Base {
  @ManyToOne(() => Receipt, (r) => r.items, {
    nullable: false,
    onDelete: "CASCADE",
  })
  receipt: Relation<Receipt>;
  @ManyToOne(() => OrderItem, { nullable: false, onDelete: "RESTRICT" })
  orderItem: Relation<OrderItem>;
  @Column({ type: "int", unsigned: true }) quantity: number;
}
@Entity("audit_sessions")
export class Audit extends Base {
  @ManyToOne(() => Location, { nullable: false, onDelete: "RESTRICT" })
  location: Relation<Location>;
  @ManyToOne(() => User, { nullable: false, onDelete: "RESTRICT" })
  creator: Relation<User>;
  @Column({ type: "varchar", length: 20, default: "open" }) status:
    | "open"
    | "posted";
  @Column({ type: "varchar", length: 500 }) reason: string;
  @OneToMany(() => AuditItem, (i) => i.audit, { cascade: ["insert"] })
  items: Relation<AuditItem[]>;
}
@Entity("audit_items")
@Unique(["audit", "product"])
export class AuditItem extends Base {
  @ManyToOne(() => Audit, (a) => a.items, {
    nullable: false,
    onDelete: "CASCADE",
  })
  audit: Relation<Audit>;
  @ManyToOne(() => Product, { nullable: false, onDelete: "RESTRICT" })
  product: Relation<Product>;
  @Column({ type: "int", unsigned: true }) expected: number;
  @Column({ type: "int", unsigned: true }) counted: number;
}
@Entity("alerts")
export class Alert extends Base {
  @ManyToOne(() => Product, { nullable: false, onDelete: "RESTRICT" })
  product: Relation<Product>;
  @Column({ type: "varchar", length: 20, default: "open" }) status:
    | "open"
    | "acknowledged"
    | "resolved";
  @Column({ type: "int", unsigned: true }) quantity: number;
  @Column({ type: "boolean", default: false }) urgent: boolean;
}
@Entity("notification_attempts")
export class Notification extends Base {
  @ManyToOne(() => Alert, { nullable: false, onDelete: "RESTRICT" })
  alert: Relation<Alert>;
  @Column({ type: "varchar", length: 40 }) recipient: string;
  @Column({ type: "varchar", length: 20 }) mode: string;
  @Column({ type: "varchar", length: 30 }) status: string;
  @Column({ type: "varchar", length: 500, default: "" }) detail: string;
}
@Entity("reports")
export class Report extends Base {
  @Column({ type: "varchar", length: 30 }) kind: string;
  @Column({ type: "varchar", length: 10 }) from: string;
  @Column({ type: "varchar", length: 10 }) to: string;
  @ManyToOne(() => Location, { nullable: true, onDelete: "RESTRICT" })
  location: Relation<Location> | null;
  @Column({ type: "varchar", length: 20 }) storage: string;
  @Column({ type: "varchar", length: 255 }) key: string;
  @Column({ type: "varchar", length: 500, default: "" }) archiveError: string;
  @Column({ type: "json" }) summary: Record<string, unknown>;
}
@Entity("settings")
export class Settings extends Base {
  @Column({ type: "boolean", default: false }) autoPurchaseOrders: boolean;
  @Column({ type: "boolean", default: false }) smsEnabled: boolean;
  @Column({ type: "int", unsigned: true, default: 0 }) urgentAt: number;
  @Column({ type: "json" }) recipients: string[];
}
export const entities = [
  User,
  Category,
  Supplier,
  Product,
  Location,
  Balance,
  Movement,
  OperationKey,
  Sale,
  PurchaseOrder,
  OrderItem,
  Receipt,
  ReceiptItem,
  Audit,
  AuditItem,
  Alert,
  Notification,
  Report,
  Settings,
];
