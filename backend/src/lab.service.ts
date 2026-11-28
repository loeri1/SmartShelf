import {
  Injectable,
  Inject,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from "@nestjs/common";
import { DataSource, EntityManager } from "typeorm";
import { randomBytes, randomUUID } from "node:crypto";
import {
  Product,
  Supplier,
  User,
  Location,
  Balance,
  Movement,
  Sale,
  PurchaseOrder,
  OrderItem,
  OperationKey,
} from "./entities";
import { CatalogService } from "./catalog.service";
import { InventoryService } from "./inventory.service";
import { PurchasingService } from "./purchasing.service";
import { AlertsService } from "./alerts.service";
import {
  LabProductDto,
  LabProductPatchDto,
  LabSupplierDto,
  LabSupplierPatchDto,
  LabListDto,
  LabUserDto,
  LabUserPatchDto,
  LabMovementDto,
  LabSaleDto,
  LabOrderDto,
  LabOrderItemDto,
  LabOrderStatusDto,
} from "./lab-dtos";

export const labRole = (role: string) =>
  ({ manager: "Manager", clerk: "Clerk", purchasing: "PurchasingOfficer" })[
    role
  ] || role;
const internalRole = (role: string) =>
  ({ Manager: "manager", Clerk: "clerk", PurchasingOfficer: "purchasing" })[
    role
  ] as User["role"];
export const labProduct = (p: Product) => ({
  productId: p.id,
  sku: p.sku,
  barcode: p.barcode,
  productName: p.name,
  unitPrice: Number(p.price),
  reorderLevel: p.reorderThreshold,
  unitCost: Number(p.cost),
  targetStock: p.targetStock,
  isActive: p.active,
  supplierIds: p.suppliers?.map((s) => s.id) || [],
});
export const labSupplier = (s: Supplier) => ({
  supplierId: s.id,
  supplierName: s.name,
  contactPerson: s.contactPerson,
  phone: s.phone,
  email: s.email,
  address: s.address,
  isActive: s.active,
});
export const labUser = (u: User) => ({
  userId: u.id,
  fullName: u.name,
  email: u.email,
  role: labRole(u.role),
  isActive: u.active,
});
export const labSale = (s: Sale) => ({
  saleId: s.id,
  productId: s.product.id,
  processedByUserId: s.processedBy.id,
  quantitySold: s.quantitySold,
  unitPriceAtSale: Number(s.unitPriceAtSale),
  saleDate: s.saleDate,
  locationId: s.location.id,
  movementId: s.movement.id,
  productName: s.product.name,
});
export const labMovement = (m: Movement) => ({
  movementId: m.id,
  productId: m.product.id,
  userId: m.actor.id,
  movementType: ["adjustment", "audit"].includes(m.kind)
    ? "ADJUSTMENT"
    : m.delta < 0
      ? "OUT"
      : "IN",
  quantityChange: ["adjustment", "audit"].includes(m.kind)
    ? m.delta
    : Math.abs(m.delta),
  movementDate: m.createdAt,
  remarks: m.reason,
  locationId: m.location.id,
  movementKind: m.kind,
});
export const labOrder = (o: PurchaseOrder) => ({
  purchaseOrderId: o.id,
  supplierId: o.supplier.id,
  createdByUserId: o.creator.id,
  orderDate: o.createdAt.toISOString().slice(0, 10),
  orderStatus:
    o.status === "draft"
      ? "Draft"
      : o.status === "received"
        ? "Received"
        : o.status === "cancelled"
          ? "Cancelled"
          : "Ordered",
  workflowStatus: o.status,
  locationId: o.location.id,
});
export const labOrderItem = (i: OrderItem) => ({
  purchaseOrderItemId: i.id,
  purchaseOrderId: i.order.id,
  productId: i.product.id,
  quantityOrdered: i.quantity,
  unitCost: Number(i.unitCost),
  quantityReceived: i.received,
});

@Injectable()
export class LabService {
  constructor(
    @Inject(DataSource) private db: DataSource,
    @Inject(CatalogService) private catalog: CatalogService,
    @Inject(InventoryService) private inventory: InventoryService,
    @Inject(PurchasingService) private purchasing: PurchasingService,
    @Inject(AlertsService) private alerts: AlertsService,
  ) {}
  private actor(id: number | undefined, user: User) {
    if (id !== undefined && id !== user.id)
      throw new ForbiddenException(
        "The acting user must match the authenticated account",
      );
  }
  private async defaultLocation(em: EntityManager, id?: number) {
    if (id) return this.inventory.location(em, id);
    const l = await em.findOne(Location, {
      where: { active: true },
      order: { id: "ASC" },
    });
    if (!l) throw new ConflictException("Create an active location first");
    return l;
  }
  private async refresh() {
    try {
      await this.alerts.scan();
    } catch (e) {
      console.error(
        "Lab API alert refresh failed",
        e instanceof Error ? e.message : "unknown",
      );
    }
  }
  async products(q: LabListDto) {
    const b = this.db.getRepository(Product).createQueryBuilder("p").leftJoinAndSelect('p.suppliers','suppliers');
    if (q.search)
      b.andWhere("(p.name LIKE :s OR p.sku LIKE :s OR p.barcode LIKE :s)", {
        s: `%${q.search}%`,
      });
    const fields: Record<string, string> = {
      productName: "name",
      unitPrice: "price",
      reorderLevel: "reorderThreshold",
      sku: "sku",
      name: "name",
      createdAt: "createdAt",
    };
    const found = await b
      .orderBy("p." + fields[q.sort], q.direction)
      .skip((q.page - 1) * q.limit)
      .take(q.limit)
      .getMany();
    return found.map(labProduct);
  }
  async product(id: number) {
    return labProduct(await this.catalog.product(id));
  }
  async saveProduct(d: LabProductDto | LabProductPatchDto, id?: number) {
    const old = id ? await this.catalog.product(id) : null;
    const reorder = d.reorderLevel ?? old?.reorderThreshold ?? 0;
    const target =
      d.targetStock ?? old?.targetStock ?? Math.max(30, reorder + 1);
    return labProduct(
      await this.catalog.saveProduct(
        {
          name: d.productName ?? old?.name!,
          sku: d.sku ?? old?.sku!,
          barcode: d.barcode ?? old?.barcode!,
          price: d.unitPrice ?? Number(old?.price ?? 0),
          cost: d.unitCost ?? Number(old?.cost ?? 0),
          reorderThreshold: reorder,
          targetStock: target,
          supplierIds: d.supplierIds ?? old?.suppliers.map((s) => s.id) ?? [],
          categoryId: old?.category?.id,
          description: old?.description,
          unit: old?.unit ?? "piece",
          active: d.isActive ?? old?.active ?? true,
        },
        id,
      ),
    );
  }
  async suppliers(q: LabListDto) {
    return (
      await this.catalog.suppliers({
        page: q.page,
        limit: q.limit,
        search: q.search,
        sort: "name",
        direction: q.direction,
      })
    ).items.map(labSupplier);
  }
  async supplier(id: number) {
    return labSupplier(await this.catalog.supplier(id));
  }
  async saveSupplier(d: LabSupplierDto | LabSupplierPatchDto, id?: number) {
    const old = id ? await this.catalog.supplier(id) : null;
    return labSupplier(
      await this.catalog.saveSupplier(
        {
          name: d.supplierName ?? old?.name!,
          contactPerson: d.contactPerson ?? old?.contactPerson,
          phone: d.phone ?? old?.phone,
          email: d.email ?? old?.email,
          address: d.address ?? old?.address,
          active: d.isActive ?? old?.active ?? true,
        },
        id,
      ),
    );
  }
  async inventoryRows(q: LabListDto, id?: number) {
    const b = this.db
      .getRepository(Product)
      .createQueryBuilder("p")
      .leftJoin(Balance, "b", "b.productId=p.id")
      .select("p.id", "inventoryId")
      .addSelect("p.id", "productId")
      .addSelect("COALESCE(SUM(b.quantity),0)", "quantityOnHand")
      .addSelect("COALESCE(MAX(b.updatedAt),p.updatedAt)", "lastUpdated")
      .groupBy("p.id");
    if (id || q.productId) b.andWhere("p.id=:id", { id: id || q.productId });
    const rows = await b
      .orderBy("p.id", "ASC")
      .offset((q.page - 1) * q.limit)
      .limit(q.limit)
      .getRawMany();
    if (id && !rows.length)
      throw new NotFoundException("Inventory record not found");
    return rows.map((r) => ({
      ...r,
      inventoryId: Number(r.inventoryId),
      productId: Number(r.productId),
      quantityOnHand: Number(r.quantityOnHand),
    }));
  }
  async movements(q: LabListDto) {
    const b = this.db
      .getRepository(Movement)
      .createQueryBuilder("m")
      .leftJoinAndSelect("m.product", "product")
      .leftJoinAndSelect("m.actor", "actor")
      .leftJoinAndSelect("m.location", "location");
    if (q.productId) b.andWhere("product.id=:id", { id: q.productId });
    return (
      await b
        .orderBy("m.id", "DESC")
        .skip((q.page - 1) * q.limit)
        .take(q.limit)
        .getMany()
    ).map(labMovement);
  }
  async movement(d: LabMovementDto, user: User) {
    this.actor(d.userId, user);
    if (d.movementType === "ADJUSTMENT" && user.role !== "manager")
      throw new ForbiddenException("Only managers may adjust stock");
    const l = await this.defaultLocation(this.db.manager, d.locationId);
    const m = await this.inventory.stock(
      {
        productId: d.productId,
        locationId: l.id,
        kind:
          d.movementType === "IN"
            ? "intake"
            : d.movementType === "OUT"
              ? "stock_out"
              : "adjustment",
        quantity: d.quantityChange,
        reason: d.remarks || "Lab stock movement",
        idempotencyKey: d.idempotencyKey || randomUUID(),
      },
      user,
    );
    await this.refresh();
    return labMovement(m);
  }
  async sales(q: LabListDto) {
    const b = this.db
      .getRepository(Sale)
      .createQueryBuilder("s")
      .leftJoinAndSelect("s.product", "product")
      .leftJoinAndSelect("s.processedBy", "processedBy")
      .leftJoinAndSelect("s.location", "location")
      .leftJoinAndSelect("s.movement", "movement");
    if (q.productId) b.andWhere("product.id=:id", { id: q.productId });
    if (q.locationId) b.andWhere("location.id=:id", { id: q.locationId });
    return (
      await b
        .orderBy("s.id", "DESC")
        .skip((q.page - 1) * q.limit)
        .take(q.limit)
        .getMany()
    ).map(labSale);
  }
  async sale(d: LabSaleDto, user: User) {
    this.actor(d.processedByUserId, user);
    const s = await this.db.transaction(async (em) => {
      const [p] = await this.inventory.lockProducts(em, [d.productId]);
      const l = await this.defaultLocation(em, d.locationId);
      const reference = "stock:" + (d.idempotencyKey || randomUUID());
      await em.insert(OperationKey, { key: reference, actor: user });
      const m = await this.inventory.change(
        em,
        p,
        l,
        -d.quantitySold,
        "sale",
        user,
        "Recorded sale",
        reference,
        undefined,
        d.unitPriceAtSale.toFixed(2),
      );
      return em.findOneOrFail(Sale, {
        where: { movement: { id: m.id } },
        relations: {
          product: true,
          processedBy: true,
          location: true,
          movement: true,
        },
      });
    });
    await this.refresh();
    return labSale(s);
  }
  async users(q: LabListDto) {
    return (
      await this.db
        .getRepository(User)
        .find({
          order: { id: "ASC" },
          skip: (q.page - 1) * q.limit,
          take: q.limit,
        })
    ).map(labUser);
  }
  async createUser(d: LabUserDto) {
    const password = d.password || randomBytes(18).toString("base64url");
    const u = await this.catalog.createUser({
      name: d.fullName,
      email: d.email,
      password,
      role: internalRole(d.role),
    });
    if (d.isActive === false)
      await this.db.getRepository(User).update(u.id, { active: false });
    return {
      ...labUser({ ...u, active: d.isActive ?? true } as User),
      ...(!d.password ? { initialPassword: password } : {}),
    };
  }
  async patchUser(id: number, d: LabUserPatchDto, user: User) {
    if (d.email !== undefined)
      throw new BadRequestException(
        "Email changes require a dedicated account-identity workflow",
      );
    return labUser(
      (await this.catalog.updateUser(
        id,
        {
          ...(d.fullName !== undefined ? { name: d.fullName } : {}),
          ...(d.role !== undefined ? { role: internalRole(d.role) } : {}),
          ...(d.isActive !== undefined ? { active: d.isActive } : {}),
          ...(d.password ? { password: d.password } : {}),
        },
        user,
      )) as User,
    );
  }
  async order(id: number) {
    return labOrder(await this.purchasing.get(id));
  }
  async orders(q: LabListDto) {
    const b = this.db
      .getRepository(PurchaseOrder)
      .createQueryBuilder("o")
      .leftJoinAndSelect("o.supplier", "supplier")
      .leftJoinAndSelect("o.creator", "creator")
      .leftJoinAndSelect("o.location", "location");
    const states: Record<string, string[]> = {
      Draft: ["draft"],
      Ordered: ["submitted", "approved", "partially_received"],
      Received: ["received"],
      Cancelled: ["cancelled"],
    };
    if (q.orderStatus)
      b.andWhere("o.status IN (:...states)", { states: states[q.orderStatus] });
    return (
      await b
        .orderBy("o.id", "DESC")
        .skip((q.page - 1) * q.limit)
        .take(q.limit)
        .getMany()
    ).map(labOrder);
  }
  async createOrder(d: LabOrderDto, user: User) {
    this.actor(d.createdByUserId, user);
    const supplier = await this.db
      .getRepository(Supplier)
      .findOneBy({ id: d.supplierId, active: true });
    if (!supplier) throw new NotFoundException("Active supplier not found");
    const location = await this.defaultLocation(this.db.manager, d.locationId);
    const o = await this.db
      .getRepository(PurchaseOrder)
      .save({
        supplier,
        location,
        creator: user,
        status: "draft",
        automatic: false,
      });
    return labOrder(o);
  }
  async orderItems(q: LabListDto) {
    const b = this.db
      .getRepository(OrderItem)
      .createQueryBuilder("i")
      .leftJoinAndSelect("i.order", "order")
      .leftJoinAndSelect("i.product", "product");
    if (q.purchaseOrderId)
      b.andWhere("order.id=:id", { id: q.purchaseOrderId });
    return (
      await b
        .orderBy("i.id", "ASC")
        .skip((q.page - 1) * q.limit)
        .take(q.limit)
        .getMany()
    ).map(labOrderItem);
  }
  async addOrderItem(d: LabOrderItemDto) {
    return this.db.transaction(async (em) => {
      const order = await em
        .getRepository(PurchaseOrder)
        .createQueryBuilder("o")
        .where("o.id=:id", { id: d.purchaseOrderId })
        .setLock("pessimistic_write")
        .getOne();
      if (!order) throw new NotFoundException("Purchase order not found");
      if (order.status !== "draft")
        throw new ConflictException("Add items only to a draft order");
      const full = await em.findOneOrFail(PurchaseOrder, {
        where: { id: order.id },
        relations: { supplier: true },
      });
      const [product] = await this.inventory.lockProducts(em, [d.productId]);
      const linked = await em
        .createQueryBuilder()
        .relation(Product, "suppliers")
        .of(product)
        .loadMany<Supplier>();
      if (!linked.some((s) => s.id === full.supplier.id))
        await em
          .createQueryBuilder()
          .relation(Product, "suppliers")
          .of(product)
          .add(full.supplier.id);
      const item = await em.save(
        OrderItem,
        em.create(OrderItem, {
          order,
          product,
          quantity: d.quantityOrdered,
          unitCost: d.unitCost.toFixed(2),
          received: 0,
        }),
      );
      return labOrderItem(item);
    });
  }
  async orderStatus(id: number, d: LabOrderStatusDto, user: User) {
    if (d.orderStatus === "Cancelled")
      await this.purchasing.transition(id, { status: "cancelled" }, user);
    else if (d.orderStatus === "Ordered")
      await this.db.transaction(async (em) => {
        const o = await em
          .getRepository(PurchaseOrder)
          .createQueryBuilder("o")
          .where("o.id=:id", { id })
          .setLock("pessimistic_write")
          .getOne();
        if (!o) throw new NotFoundException("Purchase order not found");
        if (!["draft", "submitted"].includes(o.status))
          throw new ConflictException("Order is already processed");
        if (!(await em.count(OrderItem, { where: { order: { id } } })))
          throw new ConflictException("Add order items before ordering");
        o.status = user.role === "manager" ? "approved" : "submitted";
        await em.save(o);
      });
    else {
      if (user.role !== "manager")
        throw new ForbiddenException(
          "Receiving requires a manager or the dedicated clerk receiving workflow",
        );
      const o = await this.purchasing.get(id);
      if (!["approved", "partially_received"].includes(o.status))
        throw new ConflictException(
          "Only approved outstanding orders can be received",
        );
      await this.purchasing.receive(
        id,
        {
          idempotencyKey: d.idempotencyKey || randomUUID(),
          items: o.items
            .filter((i) => i.received < i.quantity)
            .map((i) => ({ itemId: i.id, quantity: i.quantity - i.received })),
        },
        user,
      );
      await this.refresh();
    }
    return this.order(id);
  }
}
