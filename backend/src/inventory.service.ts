import {
  Injectable,
  Inject,
  BadRequestException,
  ConflictException,
  NotFoundException,
} from "@nestjs/common";
import { DataSource, EntityManager } from "typeorm";
import {
  Product,
  Location,
  Balance,
  Movement,
  User,
  Audit,
  AuditItem,
  OperationKey,
  Sale,
} from "./entities";
import { StockDto, TransferDto, AuditDto, ListDto } from "./dtos";
export function nextQuantity(current: number, delta: number) {
  if (
    !Number.isSafeInteger(delta) ||
    !Number.isSafeInteger(current + delta) ||
    current + delta < 0 ||
    current + delta > 2147483647
  )
    throw new ConflictException(
      "Insufficient stock or quantity exceeds supported range",
    );
  return current + delta;
}
@Injectable()
export class InventoryService {
  constructor(@Inject(DataSource) readonly db: DataSource) {}
  async lockProducts(em: EntityManager, ids: number[]) {
    const sorted = [...new Set(ids)].sort((a, b) => a - b);
    const result: Product[] = [];
    for (const id of sorted) {
      const p = await em
        .getRepository(Product)
        .createQueryBuilder("p")
        .where("p.id=:id", { id })
        .setLock("pessimistic_write")
        .getOne();
      if (!p || !p.active)
        throw new NotFoundException(`Active product ${id} not found`);
      result.push(p);
    }
    return result;
  }
  async location(em: EntityManager, id: number) {
    const l = await em.findOneBy(Location, { id, active: true });
    if (!l) throw new NotFoundException("Active location not found");
    return l;
  }
  async balance(em: EntityManager, p: Product, l: Location) {
    let b = await em.findOne(Balance, {
      where: { product: { id: p.id }, location: { id: l.id } },
    });
    if (!b)
      b = await em.save(
        Balance,
        em.create(Balance, { product: p, location: l, quantity: 0 }),
      );
    return b;
  }
  async change(
    em: EntityManager,
    p: Product,
    l: Location,
    delta: number,
    kind: string,
    actor: User,
    reason: string,
    reference: string,
    cost?: string,
    salePrice?: string,
  ) {
    const b = await this.balance(em, p, l);
    b.quantity = nextQuantity(b.quantity, delta);
    await em.save(b);
    const movement = await em.save(
      Movement,
      em.create(Movement, {
        product: p,
        location: l,
        actor,
        delta,
        kind,
        balanceAfter: b.quantity,
        unitCost: cost || p.cost,
        unitPrice: kind === "sale" ? (salePrice ?? p.price) : "0.00",
        reason,
        reference,
      }),
    );
    if (kind === "sale")
      await em.save(
        Sale,
        em.create(Sale, {
          product: p,
          processedBy: actor,
          location: l,
          movement,
          quantitySold: -delta,
          unitPriceAtSale: movement.unitPrice,
          saleDate: movement.createdAt,
        }),
      );
    return movement;
  }
  async stock(d: StockDto, actor: User) {
    if ((d.kind !== "adjustment" && d.quantity <= 0) || d.quantity === 0)
      throw new BadRequestException(
        "Quantity must be positive; adjustment may be signed",
      );
    if (d.kind === "adjustment" && actor.role !== "manager")
      throw new BadRequestException("Only managers may adjust stock");
    return this.db.transaction(async (em) => {
      const [p] = await this.lockProducts(em, [d.productId]);
      const reference = `stock:${d.idempotencyKey}`;
      await em.insert(OperationKey, { key: reference, actor });
      if (await em.exists(Movement, { where: { reference } }))
        throw new ConflictException("This operation key has already been used");
      const l = await this.location(em, d.locationId);
      const delta = ["sale", "stock_out"].includes(d.kind)
        ? -d.quantity
        : d.quantity;
      return this.change(em, p, l, delta, d.kind, actor, d.reason, reference);
    });
  }
  async transfer(d: TransferDto, actor: User) {
    if (d.sourceId === d.destinationId)
      throw new BadRequestException(
        "Choose different source and destination locations",
      );
    return this.db.transaction(async (em) => {
      const [p] = await this.lockProducts(em, [d.productId]);
      const reference = `transfer:${d.idempotencyKey}`;
      await em.insert(OperationKey, { key: reference, actor });
      if (await em.exists(Movement, { where: { reference } }))
        throw new ConflictException("This transfer key has already been used");
      const source = await this.location(em, d.sourceId),
        destination = await this.location(em, d.destinationId);
      const out = await this.change(
        em,
        p,
        source,
        -d.quantity,
        "transfer_out",
        actor,
        d.reason,
        reference,
      );
      const into = await this.change(
        em,
        p,
        destination,
        d.quantity,
        "transfer_in",
        actor,
        d.reason,
        reference,
      );
      return { reference, movements: [out, into] };
    });
  }
  async balances(q: ListDto) {
    const b = this.db
      .getRepository(Balance)
      .createQueryBuilder("b")
      .leftJoinAndSelect("b.product", "product")
      .leftJoinAndSelect("b.location", "location");
    if (q.locationId) b.andWhere("location.id=:id", { id: q.locationId });
    if (q.search)
      b.andWhere("(product.name LIKE :s OR product.sku LIKE :s)", {
        s: `%${q.search}%`,
      });
    const [items, total] = await b
      .orderBy("product.name", "ASC")
      .skip((q.page - 1) * q.limit)
      .take(q.limit)
      .getManyAndCount();
    return { items, total, page: q.page, limit: q.limit };
  }
  async movements(q: ListDto) {
    const b = this.db
      .getRepository(Movement)
      .createQueryBuilder("m")
      .leftJoinAndSelect("m.product", "product")
      .leftJoinAndSelect("m.location", "location")
      .leftJoinAndSelect("m.actor", "actor");
    if (q.locationId) b.andWhere("location.id=:id", { id: q.locationId });
    if (q.from) b.andWhere("m.createdAt>=:from", { from: q.from });
    if (q.to)
      b.andWhere("m.createdAt<DATE_ADD(:to,INTERVAL 1 DAY)", { to: q.to });
    const [items, total] = await b
      .orderBy("m.id", "DESC")
      .skip((q.page - 1) * q.limit)
      .take(q.limit)
      .getManyAndCount();
    return { items, total, page: q.page, limit: q.limit };
  }
  async audits() {
    return this.db.manager.find(Audit, {
      relations: { location: true, creator: true, items: { product: true } },
      order: { id: "DESC" },
      take: 100,
    });
  }
  async audit(id: number) {
    const a = await this.db.manager.findOne(Audit, {
      where: { id },
      relations: { location: true, creator: true, items: { product: true } },
    });
    if (!a) throw new NotFoundException("Audit not found");
    return a;
  }
  async createAudit(d: AuditDto, actor: User) {
    if (new Set(d.items.map((i) => i.productId)).size !== d.items.length)
      throw new BadRequestException("Duplicate audit product");
    return this.db.transaction(async (em) => {
      const products = await this.lockProducts(
        em,
        d.items.map((i) => i.productId),
      );
      const l = await this.location(em, d.locationId);
      const items: AuditItem[] = [];
      for (const line of d.items) {
        const p = products.find((p) => p.id === line.productId)!;
        const b = await this.balance(em, p, l);
        items.push(
          em.create(AuditItem, {
            product: p,
            expected: b.quantity,
            counted: line.counted,
          }),
        );
      }
      return em.save(
        Audit,
        em.create(Audit, {
          location: l,
          creator: actor,
          reason: d.reason,
          status: "open",
          items,
        }),
      );
    });
  }
  async postAudit(id: number, actor: User) {
    return this.db.transaction(async (em) => {
      const a = await em
        .getRepository(Audit)
        .createQueryBuilder("a")
        .where("a.id=:id", { id })
        .setLock("pessimistic_write")
        .getOne();
      if (!a) throw new NotFoundException("Audit not found");
      if (a.status !== "open")
        throw new ConflictException("Audit already posted");
      const full = await em.findOneOrFail(Audit, {
        where: { id },
        relations: { items: { product: true }, location: true },
      });
      await this.lockProducts(
        em,
        full.items.map((i) => i.product.id),
      );
      for (const i of full.items) {
        const b = await this.balance(em, i.product, full.location);
        if (b.quantity !== i.expected)
          throw new ConflictException(
            "Stock changed after counting; create a fresh audit",
          );
        if (i.counted !== i.expected)
          await this.change(
            em,
            i.product,
            full.location,
            i.counted - i.expected,
            "audit",
            actor,
            full.reason,
            `audit:${id}`,
          );
      }
      a.status = "posted";
      await em.save(a);
      return em.findOneOrFail(Audit, {
        where: { id },
        relations: { location: true, creator: true, items: { product: true } },
      });
    });
  }
}
