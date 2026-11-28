import {
  Injectable,
  Inject,
  BadRequestException,
  ConflictException,
  NotFoundException,
} from "@nestjs/common";
import { DataSource, EntityManager } from "typeorm";
import {
  PurchaseOrder,
  OrderItem,
  Receipt,
  ReceiptItem,
  Supplier,
  User,
} from "./entities";
import { OrderDto, StatusDto, ReceiveDto } from "./dtos";
import { InventoryService } from "./inventory.service";
export function remaining(ordered: number, received: number, incoming: number) {
  if (incoming <= 0 || received + incoming > ordered)
    throw new ConflictException("Receipt exceeds outstanding quantity");
  return ordered - received - incoming;
}
@Injectable()
export class PurchasingService {
  constructor(
    @Inject(DataSource) private db: DataSource,
    @Inject(InventoryService) private inventory: InventoryService,
  ) {}
  async list() {
    const orders = await this.db.manager.find(PurchaseOrder, {
      relations: {
        supplier: true,
        location: true,
        creator: true,
        items: { product: true },
      },
      order: { id: "DESC" },
      take: 100,
    });
    return orders.map((o) => ({
      ...o,
      total:
        o.items.reduce(
          (s, i) => s + Math.round(Number(i.unitCost) * 100) * i.quantity,
          0,
        ) / 100,
    }));
  }
  async get(id: number) {
    const o = await this.db.manager.findOne(PurchaseOrder, {
      where: { id },
      relations: {
        supplier: true,
        location: true,
        creator: true,
        items: { product: true },
      },
    });
    if (!o) throw new NotFoundException("Purchase order not found");
    return {
      ...o,
      total:
        o.items.reduce(
          (s, i) => s + Math.round(Number(i.unitCost) * 100) * i.quantity,
          0,
        ) / 100,
    };
  }
  async draft(em: EntityManager, d: OrderDto, actor: User, automatic = false) {
    if (new Set(d.items.map((i) => i.productId)).size !== d.items.length)
      throw new BadRequestException("Duplicate order product");
    const supplier = await em.findOneBy(Supplier, {
      id: d.supplierId,
      active: true,
    });
    if (!supplier) throw new NotFoundException("Active supplier not found");
    const location = await this.inventory.location(em, d.locationId);
    const products = await this.inventory.lockProducts(
      em,
      d.items.map((i) => i.productId),
    );
    const items: OrderItem[] = [];
    for (const line of d.items) {
      const p = products.find((p) => p.id === line.productId)!;
      const related = await em
        .createQueryBuilder()
        .relation("Product", "suppliers")
        .of(p)
        .loadMany<Supplier>();
      if (!related.some((s) => s.id === supplier.id))
        throw new BadRequestException(
          "Every product must be supplied by the selected supplier",
        );
      items.push(
        em.create(OrderItem, {
          product: p,
          quantity: line.quantity,
          received: 0,
          unitCost: line.unitCost.toFixed(2),
        }),
      );
    }
    return em.save(
      PurchaseOrder,
      em.create(PurchaseOrder, {
        supplier,
        location,
        creator: actor,
        status: "draft",
        automatic,
        items,
      }),
    );
  }
  create(d: OrderDto, actor: User) {
    return this.db.transaction((em) => this.draft(em, d, actor));
  }
  async update(id: number, d: OrderDto, actor: User) {
    return this.db.transaction(async (em) => {
      const old = await this.lock(em, id);
      if (old.status !== "draft")
        throw new ConflictException("Only drafts may be edited");
      await em.delete(OrderItem, { order: { id } });
      const temp = await this.draft(em, d, actor);
      const items = await em.find(OrderItem, {
        where: { order: { id: temp.id } },
      });
      await em.update(OrderItem, { order: { id: temp.id } }, { order: old });
      await em.delete(PurchaseOrder, temp.id);
      old.supplier = temp.supplier;
      old.location = temp.location;
      await em.save(old);
      return {
        id: old.id,
        status: old.status,
        items: items.map((i) => ({ ...i, order: undefined })),
      };
    });
  }
  private async lock(em: EntityManager, id: number) {
    const o = await em
      .getRepository(PurchaseOrder)
      .createQueryBuilder("o")
      .where("o.id=:id", { id })
      .setLock("pessimistic_write")
      .getOne();
    if (!o) throw new NotFoundException("Purchase order not found");
    return o;
  }
  async transition(id: number, d: StatusDto, actor: User) {
    return this.db.transaction(async (em) => {
      const o = await this.lock(em, id);
      if (
        d.status === "submitted" &&
        !(await em.count(OrderItem, { where: { order: { id } } }))
      )
        throw new ConflictException("Add order items before submitting");
      const allowed =
        (d.status === "submitted" && o.status === "draft") ||
        (d.status === "approved" &&
          o.status === "submitted" &&
          actor.role === "manager") ||
        (d.status === "cancelled" &&
          ["draft", "submitted", "approved"].includes(o.status));
      if (!allowed)
        throw new ConflictException(
          "Invalid or unauthorized status transition",
        );
      o.status = d.status;
      return em.save(o);
    });
  }
  async remove(id: number) {
    return this.db.transaction(async (em) => {
      const o = await this.lock(em, id);
      if (o.status !== "draft")
        throw new ConflictException("Only drafts may be deleted");
      await em.remove(o);
      return { deleted: true };
    });
  }
  async receive(id: number, d: ReceiveDto, actor: User) {
    if (!d.items.length)
      throw new BadRequestException("Include at least one receipt item");
    if (new Set(d.items.map((i) => i.itemId)).size !== d.items.length)
      throw new BadRequestException("Duplicate receipt item");
    return this.db.transaction(async (em) => {
      const o = await this.lock(em, id);
      if (
        await em.exists(Receipt, {
          where: { idempotencyKey: d.idempotencyKey },
        })
      )
        throw new ConflictException("Receipt key already used");
      if (!["approved", "partially_received"].includes(o.status))
        throw new ConflictException("Order must be approved and outstanding");
      const full = await em.findOneOrFail(PurchaseOrder, {
        where: { id },
        relations: { items: { product: true }, location: true },
      });
      await this.inventory.lockProducts(
        em,
        full.items.map((i) => i.product.id),
      );
      const receiptItems: ReceiptItem[] = [];
      for (const line of d.items) {
        const item = full.items.find((i) => i.id === line.itemId);
        if (!item)
          throw new BadRequestException("Item does not belong to this order");
        remaining(item.quantity, item.received, line.quantity);
        item.received += line.quantity;
        await em.save(item);
        await this.inventory.change(
          em,
          item.product,
          full.location,
          line.quantity,
          "receiving",
          actor,
          `Receive PO-${id}`,
          `receipt:${d.idempotencyKey}`,
          item.unitCost,
        );
        receiptItems.push(
          em.create(ReceiptItem, { orderItem: item, quantity: line.quantity }),
        );
      }
      o.status = full.items.every((i) => i.received === i.quantity)
        ? "received"
        : "partially_received";
      await em.save(o);
      const receipt = await em.save(
        Receipt,
        em.create(Receipt, {
          order: o,
          actor,
          idempotencyKey: d.idempotencyKey,
          items: receiptItems,
        }),
      );
      return { receiptId: receipt.id, orderId: id, status: o.status };
    });
  }
  receipts(id: number) {
    return this.db.manager.find(Receipt, {
      where: { order: { id } },
      relations: { actor: true, items: { orderItem: { product: true } } },
      order: { id: "DESC" },
    });
  }
}
