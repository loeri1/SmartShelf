import {
  Injectable,
  Inject,
  NotFoundException,
  ConflictException,
} from "@nestjs/common";
import { Cron } from "@nestjs/schedule";
import { DataSource } from "typeorm";
import {
  Product,
  Balance,
  Alert,
  Notification,
  Settings,
  PurchaseOrder,
  User,
  Location,
  Supplier,
} from "./entities";
import { InventoryService } from "./inventory.service";
import { PurchasingService } from "./purchasing.service";
import { SmsAdapter } from "./integrations";
@Injectable()
export class AlertsService {
  constructor(
    @Inject(DataSource) private db: DataSource,
    @Inject(InventoryService) private inv: InventoryService,
    @Inject(PurchasingService) private purchasing: PurchasingService,
    @Inject(SmsAdapter) private sms: SmsAdapter,
  ) {}
  list() {
    return this.db.manager.find(Alert, {
      relations: { product: true },
      order: { id: "DESC" },
      take: 100,
    });
  }
  notifications() {
    return this.db.manager.find(Notification, {
      relations: { alert: { product: true } },
      order: { id: "DESC" },
      take: 100,
    });
  }
  @Cron("*/1 * * * *") async scheduled() {
    try {
      await this.scan();
      await this.deliverPending();
    } catch (e) {
      console.error(
        "Alert maintenance failed",
        e instanceof Error ? e.message : "unknown",
      );
    }
  }
  async scan() {
    const products = await this.db.manager.findBy(Product, { active: true });
    for (const row of products) {
      await this.db.transaction(async (em) => {
        const [p] = await this.inv.lockProducts(em, [row.id]);
        const balances = await em.find(Balance, {
          where: { product: { id: p.id } },
        });
        const quantity = balances.reduce((s, b) => s + b.quantity, 0);
        const open = await em
          .getRepository(Alert)
          .createQueryBuilder("a")
          .where("a.productId=:id AND a.status!=:resolved", {
            id: p.id,
            resolved: "resolved",
          })
          .getOne();
        const settings = await em.findOneBy(Settings, { id: 1 });
        if (quantity >= p.reorderThreshold) {
          if (open) {
            open.status = "resolved";
            await em.save(open);
          }
          return;
        }
        let alert = open;
        const urgent = quantity <= (settings?.urgentAt ?? 0);
        if (!alert) {
          alert = await em.save(
            Alert,
            em.create(Alert, { product: p, quantity, urgent, status: "open" }),
          );
          if (urgent && settings?.smsEnabled)
            for (const recipient of settings.recipients)
              await em.save(
                Notification,
                em.create(Notification, {
                  alert,
                  recipient,
                  mode: process.env.SMS_MODE || "mock",
                  status: "pending",
                  detail: "",
                }),
              );
        } else {
          const escalated = urgent && !alert.urgent;
          alert.quantity = quantity;
          alert.urgent = urgent;
          await em.save(alert);
          if (escalated && settings?.smsEnabled)
            for (const recipient of settings.recipients)
              await em.save(
                Notification,
                em.create(Notification, {
                  alert,
                  recipient,
                  mode: process.env.SMS_MODE || "mock",
                  status: "pending",
                  detail: "",
                }),
              );
        }
        if (settings?.autoPurchaseOrders) {
          const active = await em
            .getRepository(PurchaseOrder)
            .createQueryBuilder("o")
            .innerJoin("o.items", "i")
            .where("i.productId=:id AND o.status IN (:...states)", {
              id: p.id,
              states: ["draft", "submitted", "approved", "partially_received"],
            })
            .getCount();
          if (!active) {
            const suppliers = await em
              .createQueryBuilder()
              .relation(Product, "suppliers")
              .of(p)
              .loadMany<Supplier>();
            const supplier = suppliers
              .filter((s) => s.active)
              .sort((a, b) => a.id - b.id)[0];
            const actor = await em.findOneBy(User, {
              role: "manager",
              active: true,
            });
            const location = await em.findOne(Location, {
              where: { active: true },
              order: { id: "ASC" },
            });
            if (supplier && actor && location)
              await this.purchasing.draft(
                em,
                {
                  supplierId: supplier.id,
                  locationId: location.id,
                  items: [
                    {
                      productId: p.id,
                      quantity: p.targetStock - quantity,
                      unitCost: Number(p.cost),
                    },
                  ],
                },
                actor,
                true,
              );
          }
        }
      });
    }
    return this.list();
  }
  async deliverPending() {
    const pending = await this.db.manager.find(Notification, {
      where: { status: "pending" },
      relations: { alert: { product: true } },
      take: 30,
    });
    for (const n of pending) {
      const claim = await this.db
        .createQueryBuilder()
        .update(Notification)
        .set({ status: "sending" })
        .where("id=:id AND status=:status", { id: n.id, status: "pending" })
        .execute();
      if (!claim.affected) continue;
      const a = n.alert;
      const result = await this.sms.send(
        n.recipient,
        `SmartShelf: ${a.product.name} (${a.product.sku}) has ${a.quantity} units. Restock required.`,
      );
      await this.db.manager.update(Notification, n.id, result);
    }
  }
  async acknowledge(id: number) {
    const a = await this.db.manager.findOneBy(Alert, { id });
    if (!a) throw new NotFoundException("Alert not found");
    if (a.status === "resolved")
      throw new ConflictException("Alert is already resolved");
    a.status = "acknowledged";
    return this.db.manager.save(a);
  }
  async retry(id: number) {
    const n = await this.db.manager.findOneBy(Notification, { id });
    if (!n) throw new NotFoundException("Notification not found");
    if (!["failed", "sending"].includes(n.status))
      throw new ConflictException(
        "Only failed or interrupted sends may be retried",
      );
    if (n.status === "sending" && Date.now() - n.updatedAt.getTime() < 60000)
      throw new ConflictException("Send may still be in progress");
    await this.db.manager.update(Notification, id, {
      status: "pending",
      detail:
        "Manual retry requested; interrupted sends may duplicate provider delivery",
    });
    await this.deliverPending();
    return this.db.manager.findOneBy(Notification, { id });
  }
}
