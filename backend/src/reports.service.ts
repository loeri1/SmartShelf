import {
  Injectable,
  Inject,
  BadRequestException,
  NotFoundException,
} from "@nestjs/common";
import { Cron } from "@nestjs/schedule";
import { DataSource } from "typeorm";
import { randomUUID } from "node:crypto";
import {
  Product,
  Movement,
  Report,
  Location,
  PurchaseOrder,
  Supplier,
  Alert,
} from "./entities";
import { ReportDto } from "./dtos";
import { ReportStorage } from "./integrations";
export function money(cents: number) {
  return Math.round(cents) / 100;
}
export function cents(value: string | number) {
  return Math.round(Number(value) * 100);
}
export function dateInZone(
  d: Date,
  zone = process.env.BUSINESS_TIMEZONE || "Asia/Manila",
) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}
export function midnight(
  date: string,
  zone = process.env.BUSINESS_TIMEZONE || "Asia/Manila",
) {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    Number.isNaN(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date
  )
    throw new BadRequestException("Invalid calendar date");
  const target = Date.parse(date + "T00:00:00Z");
  let guess = target;
  for (let i = 0; i < 3; i++) {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat("en-GB", {
        timeZone: zone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
      })
        .formatToParts(new Date(guess))
        .map((p) => [p.type, p.value]),
    );
    const shown = Date.UTC(
      +parts.year,
      +parts.month - 1,
      +parts.day,
      +parts.hour,
      +parts.minute,
      +parts.second,
    );
    guess += target - shown;
  }
  return new Date(guess);
}
export function nextDate(date: string) {
  return new Date(Date.parse(date + "T00:00:00Z") + 86400000)
    .toISOString()
    .slice(0, 10);
}
@Injectable()
export class ReportsService {
  constructor(
    @Inject(DataSource) private db: DataSource,
    @Inject(ReportStorage) private storage: ReportStorage,
  ) {}
  list() {
    return this.db.manager.find(Report, {
      relations: { location: true },
      order: { id: "DESC" },
      take: 100,
    });
  }
  async generate(d: ReportDto) {
    const start = midnight(d.from),
      end = midnight(nextDate(d.to));
    if (start >= end || end.getTime() - start.getTime() > 366 * 86400000)
      throw new BadRequestException(
        "Choose an ordered period of at most 366 days",
      );
    if (d.to > dateInZone(new Date()))
      throw new BadRequestException("Report end cannot be in the future");
    const location = d.locationId
      ? await this.db.manager.findOneBy(Location, { id: d.locationId })
      : null;
    if (d.locationId && !location)
      throw new NotFoundException("Location not found");
    const data = await this.db.transaction("REPEATABLE READ", async (em) => {
      const products = await em.find(Product);
      const b = em
        .getRepository(Movement)
        .createQueryBuilder("m")
        .leftJoinAndSelect("m.product", "product")
        .leftJoinAndSelect("m.location", "location")
        .leftJoinAndSelect("m.actor", "actor")
        .where("m.createdAt<:end", { end });
      if (d.locationId)
        b.andWhere("location.id=:location", { location: d.locationId });
      const moves = await b.orderBy("m.id", "ASC").getMany();
      const rows = products.map((p) => {
        const ms = moves.filter((m) => m.product.id === p.id);
        const opening = ms
          .filter((m) => m.createdAt < start)
          .reduce((s, m) => s + m.delta, 0);
        const closing = ms.reduce((s, m) => s + m.delta, 0);
        const sales = ms.filter(
          (m) => m.createdAt >= start && m.kind === "sale",
        );
        const cogs = sales.reduce(
          (s, m) => s + -m.delta * cents(m.unitCost),
          0,
        );
        const revenue = sales.reduce(
          (s, m) => s + -m.delta * cents(m.unitPrice),
          0,
        );
        const openingValue = opening * cents(p.cost),
          closingValue = closing * cents(p.cost),
          average = (openingValue + closingValue) / 2;
        return {
          productId: p.id,
          sku: p.sku,
          name: p.name,
          openingQuantity: opening,
          closingQuantity: closing,
          standardUnitCost: Number(p.cost),
          openingValue: money(openingValue),
          closingValue: money(closingValue),
          costOfGoodsSold: money(cogs),
          salesRevenue: money(revenue),
          turnover: average > 0 ? Number((cogs / average).toFixed(4)) : null,
        };
      });
      return {
        rows,
        movements:
          d.kind === "audit"
            ? moves.filter((m) => m.createdAt >= start)
            : undefined,
      };
    });
    const summary = {
      closingValue:
        data.rows.reduce((s, r) => s + cents(r.closingValue), 0) / 100,
      costOfGoodsSold:
        data.rows.reduce((s, r) => s + cents(r.costOfGoodsSold), 0) / 100,
      products: data.rows.length,
    };
    const key = `${d.kind}-${d.from}-${randomUUID()}.json`;
    const body = JSON.stringify(
      {
        kind: d.kind,
        from: d.from,
        to: d.to,
        generatedAt: new Date().toISOString(),
        timezone: process.env.BUSINESS_TIMEZONE || "Asia/Manila",
        location: location?.name || "All locations",
        methodology:
          "Standard-cost valuation: historical quantities reconstructed from movements, priced at product cost at generation. Turnover = period sale COGS / mean opening and closing standard-cost inventory; null if denominator is zero. Sales preserve transaction-time unit cost and price. Transfers cancel across all locations. Not FIFO or financial accounting.",
        summary,
        ...data,
      },
      null,
      2,
    );
    const archived = await this.storage.put(key, body);
    return this.db.manager.save(
      Report,
      this.db
        .getRepository(Report)
        .create({
          kind: d.kind,
          from: d.from,
          to: d.to,
          location,
          key,
          summary,
          ...archived,
        }),
    );
  }
  async download(id: number) {
    const r = await this.db.manager.findOneBy(Report, { id });
    if (!r) throw new NotFoundException("Report not found");
    return { key: r.key, body: await this.storage.get(r.key, r.storage) };
  }
  @Cron("0 * * * *") async scheduled() {
    try {
      const local = dateInZone(new Date());
      if (!local.endsWith("-01")) return;
      const to = new Date(Date.parse(local + "T00:00:00Z") - 86400000)
          .toISOString()
          .slice(0, 10),
        from = to.slice(0, 7) + "-01";
      for (const kind of ["valuation", "turnover", "audit"] as const) {
        if (
          !(await this.db.manager.exists(Report, {
            where: { kind, from, to, location: undefined },
          }))
        )
          await this.generate({ kind, from, to });
      }
    } catch (e) {
      console.error(
        "Monthly report job failed",
        e instanceof Error ? e.message : "unknown",
      );
    }
  }
  async dashboard() {
    return this.db.transaction("REPEATABLE READ", async (em) => {
      const products = await em.find(Product, { where: { active: true } }),
        suppliers = await em.countBy(Supplier, { active: true });
      const quantities = await em
        .getRepository(Movement)
        .createQueryBuilder("m")
        .select("m.productId", "productId")
        .addSelect("SUM(m.delta)", "quantity")
        .groupBy("m.productId")
        .getRawMany();
      const stocks = products.map((p) => ({
        ...p,
        quantity: Number(
          quantities.find((q) => +q.productId === p.id)?.quantity || 0,
        ),
      }));
      const recent = await em.find(Movement, {
        relations: { product: true, location: true, actor: true },
        order: { id: "DESC" },
        take: 7,
      });
      const pendingOrders = await em
        .getRepository(PurchaseOrder)
        .createQueryBuilder("o")
        .where("o.status IN (:...s)", {
          s: ["draft", "submitted", "approved", "partially_received"],
        })
        .getCount();
      const thirtyDays = new Date(Date.now() - 30 * 86400000);
      const sales = await em
        .getRepository(Movement)
        .createQueryBuilder("m")
        .where("m.kind=:kind AND m.createdAt>=:start", {
          kind: "sale",
          start: thirtyDays,
        })
        .getMany();
      const trend = new Map<
        string,
        { date: string; units: number; revenue: number }
      >();
      for (const m of sales) {
        const date = dateInZone(m.createdAt);
        const row = trend.get(date) || { date, units: 0, revenue: 0 };
        row.units -= m.delta;
        row.revenue += -m.delta * cents(m.unitPrice);
        trend.set(date, row);
      }
      return {
        activeProducts: products.length,
        activeSuppliers: suppliers,
        totalUnits: stocks.reduce((s, p) => s + p.quantity, 0),
        inventoryValue:
          stocks.reduce((s, p) => s + p.quantity * cents(p.cost), 0) / 100,
        lowStock: stocks.filter((p) => p.quantity < p.reorderThreshold),
        outOfStock: stocks.filter((p) => p.quantity === 0).length,
        pendingOrders,
        recentMovements: recent,
        salesTrend: [...trend.values()]
          .sort((a, b) => a.date.localeCompare(b.date))
          .map((r) => ({ ...r, revenue: r.revenue / 100 })),
        openAlerts: await em
          .getRepository(Alert)
          .createQueryBuilder("a")
          .where("a.status!=:resolved", { resolved: "resolved" })
          .getCount(),
        integration: {
          sms: process.env.SMS_MODE || "mock",
          storage: process.env.STORAGE_MODE || "local",
        },
      };
    });
  }
}
