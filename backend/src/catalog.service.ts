import {
  Injectable,
  Inject,
  BadRequestException,
  NotFoundException,
  ConflictException,
  UnauthorizedException,
} from "@nestjs/common";
import { DataSource, In } from "typeorm";
import { JwtService } from "@nestjs/jwt";
import { compare, hash } from "bcryptjs";
import {
  User,
  Product,
  Supplier,
  Category,
  Location,
  Balance,
  Movement,
  Settings,
} from "./entities";
import {
  LoginDto,
  ProductDto,
  SupplierDto,
  ListDto,
  UserDto,
  UserPatchDto,
  NamedDto,
  SettingsDto,
} from "./dtos";
@Injectable()
export class CatalogService {
  constructor(
    @Inject(DataSource) readonly db: DataSource,
    @Inject(JwtService) private jwt: JwtService,
  ) {}
  async login(d: LoginDto) {
    const u = await this.db
      .getRepository(User)
      .createQueryBuilder("u")
      .addSelect("u.passwordHash")
      .where("LOWER(u.email)=:email", { email: d.email.toLowerCase() })
      .getOne();
    if (!u?.active || !(await compare(d.password, u.passwordHash)))
      throw new UnauthorizedException("Invalid email or password");
    return {
      accessToken: this.jwt.sign(
        { sub: u.id, userId: u.id, role: u.role },
        { issuer: "smartshelf", audience: "smartshelf-web", expiresIn: "1h" },
      ),
      expiresIn: 3600,
      user: { id: u.id, name: u.name, email: u.email, role: u.role },
    };
  }
  async users() {
    return this.db.getRepository(User).find({ order: { name: "ASC" } });
  }
  async createUser(d: UserDto) {
    const { password, ...rest } = d;
    const saved = await this.db.getRepository(User).save({
      ...rest,
      email: d.email.toLowerCase(),
      passwordHash: await hash(password, 12),
      active: true,
    });
    const { passwordHash, ...safe } = saved;
    return safe;
  }
  async updateUser(id: number, d: UserPatchDto, actor: User) {
    return this.db.transaction(async (em) => {
      const users = await em
        .getRepository(User)
        .createQueryBuilder("u")
        .setLock("pessimistic_write")
        .orderBy("u.id")
        .getMany();
      const u = users.find((x) => x.id === id);
      if (!u) throw new NotFoundException("User not found");
      if (
        u.role === "manager" &&
        ((d.role && d.role !== "manager") || d.active === false) &&
        users.filter((x) => x.active && x.role === "manager").length <= 1
      )
        throw new ConflictException("Keep at least one active manager");
      if (actor.id === id && d.active === false)
        throw new ConflictException("You cannot deactivate yourself");
      const { password, ...rest } = d;
      Object.assign(u, rest);
      if (password) u.passwordHash = await hash(password, 12);
      await em.save(u);
      const { passwordHash, ...safe } = u;
      return safe;
    });
  }
  async listProducts(q: ListDto) {
    const b = this.db
      .getRepository(Product)
      .createQueryBuilder("p")
      .leftJoinAndSelect("p.category", "category")
      .leftJoinAndSelect("p.suppliers", "suppliers");
    if (q.search)
      b.andWhere("(p.name LIKE :s OR p.sku LIKE :s OR p.barcode LIKE :s)", {
        s: `%${q.search}%`,
      });
    if (q.active) b.andWhere("p.active=:a", { a: q.active === "true" });
    if (q.categoryId) b.andWhere("category.id=:c", { c: q.categoryId });
    const [items, total] = await b
      .orderBy(`p.${q.sort}`, q.direction)
      .skip((q.page - 1) * q.limit)
      .take(q.limit)
      .getManyAndCount();
    return { items, total, page: q.page, limit: q.limit };
  }
  async product(id: number) {
    const p = await this.db
      .getRepository(Product)
      .findOne({ where: { id }, relations: { category: true } });
    if (!p) throw new NotFoundException("Product not found");
    return p;
  }
  async barcode(code: string) {
    const p = await this.db.getRepository(Product).findOne({
      where: { barcode: code, active: true },
      relations: { category: true },
    });
    if (!p) throw new NotFoundException("Unknown or inactive barcode");
    return p;
  }
  async saveProduct(d: ProductDto, id?: number) {
    if (d.targetStock <= d.reorderThreshold)
      throw new BadRequestException(
        "Target stock must exceed reorder threshold",
      );
    const suppliers = await this.db
      .getRepository(Supplier)
      .findBy({ id: In(d.supplierIds) });
    if (suppliers.length !== d.supplierIds.length)
      throw new BadRequestException("Unknown supplier");
    const category = d.categoryId
      ? await this.db.getRepository(Category).findOneBy({ id: d.categoryId })
      : null;
    if (d.categoryId && !category)
      throw new BadRequestException("Unknown category");
    const { supplierIds, categoryId, ...values } = d;
    const p = id ? await this.product(id) : new Product();
    Object.assign(p, values, {
      cost: d.cost.toFixed(2),
      price: d.price.toFixed(2),
      suppliers,
      category,
    });
    return this.db.getRepository(Product).save(p);
  }
  async deleteProduct(id: number) {
    return this.db.transaction(async (em) => {
      const p = await em
        .getRepository(Product)
        .createQueryBuilder("p")
        .where("p.id=:id", { id })
        .setLock("pessimistic_write")
        .getOne();
      if (!p) throw new NotFoundException("Product not found");
      if (
        await em.getRepository(Movement).count({ where: { product: { id } } })
      )
        throw new ConflictException(
          "Product has inventory history; set active=false instead",
        );
      await em.getRepository(Balance).delete({ product: { id } });
      await em.remove(p);
      return { deleted: true };
    });
  }
  async suppliers(q: ListDto) {
    const b = this.db.getRepository(Supplier).createQueryBuilder("s");
    if (q.search)
      b.where("(s.name LIKE :search OR s.contactPerson LIKE :search)", {
        search: `%${q.search}%`,
      });
    if (q.active) b.andWhere("s.active=:a", { a: q.active === "true" });
    const [items, total] = await b
      .orderBy("s.name", "ASC")
      .skip((q.page - 1) * q.limit)
      .take(q.limit)
      .getManyAndCount();
    return { items, total, page: q.page, limit: q.limit };
  }
  async supplier(id: number) {
    const s = await this.db.getRepository(Supplier).findOneBy({ id });
    if (!s) throw new NotFoundException("Supplier not found");
    const products = await this.db
      .getRepository(Product)
      .createQueryBuilder("p")
      .innerJoin("p.suppliers", "s", "s.id=:id", { id })
      .getMany();
    return { ...s, products };
  }
  async saveSupplier(d: SupplierDto, id?: number) {
    const old = id
      ? await this.db.getRepository(Supplier).findOneBy({ id })
      : null;
    if (id && !old) throw new NotFoundException("Supplier not found");
    return this.db
      .getRepository(Supplier)
      .save(Object.assign(old || new Supplier(), d));
  }
  async deleteSupplier(id: number) {
    const s = await this.db.getRepository(Supplier).findOneBy({ id });
    if (!s) throw new NotFoundException("Supplier not found");
    const linked = await this.db
      .getRepository(Product)
      .createQueryBuilder("p")
      .innerJoin("p.suppliers", "s", "s.id=:id", { id })
      .getCount();
    if (linked)
      throw new ConflictException(
        "Supplier is linked to products; set active=false instead",
      );
    await this.db.getRepository(Supplier).remove(s);
    return { deleted: true };
  }
  categories() {
    return this.db.getRepository(Category).find({ order: { name: "ASC" } });
  }
  async createCategory(d: NamedDto) {
    return this.db.getRepository(Category).save({ name: d.name });
  }
  locations() {
    return this.db.getRepository(Location).find({ order: { name: "ASC" } });
  }
  async createLocation(d: NamedDto) {
    return this.db
      .getRepository(Location)
      .save({ name: d.name, kind: d.kind || "store" });
  }
  async settings() {
    let s = await this.db.getRepository(Settings).findOneBy({ id: 1 });
    if (!s)
      s = await this.db.getRepository(Settings).save({
        id: 1,
        recipients: [],
        autoPurchaseOrders: false,
        smsEnabled: false,
        urgentAt: 0,
      });
    return {
      ...s,
      smsMode: process.env.SMS_MODE || "mock",
      storageMode: process.env.STORAGE_MODE || "local",
      timezone: process.env.BUSINESS_TIMEZONE || "Asia/Manila",
    };
  }
  async updateSettings(d: SettingsDto) {
    await this.settings();
    await this.db.getRepository(Settings).update(1, d);
    return this.settings();
  }
}
