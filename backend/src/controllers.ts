import {
  Controller,
  Get,
  Post,
  Patch,
  Put,
  Delete,
  Body,
  Param,
  Query,
  Req,
  Res,
  ParseIntPipe,
  Inject,
  HttpCode,
  HttpException,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Response } from "express";
import { CatalogService } from "./catalog.service";
import { InventoryService } from "./inventory.service";
import { PurchasingService } from "./purchasing.service";
import { AlertsService } from "./alerts.service";
import { ReportsService } from "./reports.service";
import { Public, Roles } from "./security";
import { LabController } from "./lab.controller";
import {
  LoginDto,
  UserDto,
  UserPatchDto,
  ProductDto,
  SupplierDto,
  NamedDto,
  ListDto,
  StockDto,
  TransferDto,
  AuditDto,
  OrderDto,
  StatusDto,
  ReceiveDto,
  ReportDto,
  SettingsDto,
} from "./dtos";
@ApiTags("Authentication")
@Controller("auth")
export class AuthController {
  private attempts = new Map<string, { count: number; until: number }>();
  constructor(@Inject(CatalogService) private service: CatalogService) {}
  @Public() @Post("login") @HttpCode(200) login(
    @Body() d: LoginDto,
    @Req() req: any,
  ) {
    const now = Date.now();
    for (const [key, value] of this.attempts)
      if (value.until < now) this.attempts.delete(key);
    const key = req.ip || "local";
    const entry = this.attempts.get(key) || {
      count: 0,
      until: now + 15 * 60000,
    };
    if (++entry.count > 30)
      throw new HttpException(
        "Too many login attempts. Try again in 15 minutes.",
        429,
      );
    this.attempts.set(key, entry);
    return this.service.login(d);
  }
  @ApiBearerAuth() @Get("me") me(@Req() req: any) {
    return req.user;
  }
}
@ApiBearerAuth()
@ApiTags("Catalog")
@Controller()
export class CatalogController {
  constructor(@Inject(CatalogService) private service: CatalogService) {}
  @Get("products") products(@Query() q: ListDto) {
    return this.service.listProducts(q);
  }
  @Get("products/barcode/:barcode") barcode(@Param("barcode") barcode: string) {
    return this.service.barcode(barcode);
  }
  @Get("products/:id") product(@Param("id", ParseIntPipe) id: number) {
    return this.service.product(id);
  }
  @Roles("manager") @Post("products") createProduct(@Body() d: ProductDto) {
    return this.service.saveProduct(d);
  }
  @Roles("manager") @Put("products/:id") updateProduct(
    @Param("id", ParseIntPipe) id: number,
    @Body() d: ProductDto,
  ) {
    return this.service.saveProduct(d, id);
  }
  @Roles("manager") @Delete("products/:id") deleteProduct(
    @Param("id", ParseIntPipe) id: number,
  ) {
    return this.service.deleteProduct(id);
  }
  @Get("suppliers") suppliers(@Query() q: ListDto) {
    return this.service.suppliers(q);
  }
  @Get("suppliers/:id") supplier(@Param("id", ParseIntPipe) id: number) {
    return this.service.supplier(id);
  }
  @Roles("manager", "purchasing") @Post("suppliers") createSupplier(
    @Body() d: SupplierDto,
  ) {
    return this.service.saveSupplier(d);
  }
  @Roles("manager", "purchasing") @Put("suppliers/:id") updateSupplier(
    @Param("id", ParseIntPipe) id: number,
    @Body() d: SupplierDto,
  ) {
    return this.service.saveSupplier(d, id);
  }
  @Roles("manager", "purchasing") @Delete("suppliers/:id") deleteSupplier(
    @Param("id", ParseIntPipe) id: number,
  ) {
    return this.service.deleteSupplier(id);
  }
  @Get("categories") categories() {
    return this.service.categories();
  }
  @Roles("manager") @Post("categories") category(@Body() d: NamedDto) {
    return this.service.createCategory(d);
  }
  @Get("locations") locations() {
    return this.service.locations();
  }
  @Roles("manager") @Post("locations") location(@Body() d: NamedDto) {
    return this.service.createLocation(d);
  }
  @Roles("manager") @Get("users") users() {
    return this.service.users();
  }
  @Roles("manager") @Post("users") createUser(@Body() d: UserDto) {
    return this.service.createUser(d);
  }
  @Roles("manager") @Patch("users/:id") updateUser(
    @Param("id", ParseIntPipe) id: number,
    @Body() d: UserPatchDto,
    @Req() req: any,
  ) {
    return this.service.updateUser(id, d, req.user);
  }
  @Roles("manager") @Get("settings") settings() {
    return this.service.settings();
  }
  @Roles("manager") @Put("settings") updateSettings(@Body() d: SettingsDto) {
    return this.service.updateSettings(d);
  }
}
@ApiBearerAuth()
@ApiTags("Inventory")
@Controller()
export class InventoryController {
  constructor(
    @Inject(InventoryService) private service: InventoryService,
    @Inject(AlertsService) private alerts: AlertsService,
  ) {}
  private async refresh() {
    try {
      await this.alerts.scan();
    } catch (e) {
      console.error(
        "Post-commit alert refresh failed",
        e instanceof Error ? e.message : "unknown",
      );
    }
  }
  @Get("inventory/balances") balances(@Query() q: ListDto) {
    return this.service.balances(q);
  }
  @Get("inventory/movements") movements(@Query() q: ListDto) {
    return this.service.movements(q);
  }
  @Roles("manager", "clerk") @Post("inventory/movements") async stock(
    @Body() d: StockDto,
    @Req() req: any,
  ) {
    const result = await this.service.stock(d, req.user);
    await this.refresh();
    return result;
  }
  @Roles("manager", "clerk") @Post("inventory/transfers") async transfer(
    @Body() d: TransferDto,
    @Req() req: any,
  ) {
    const result = await this.service.transfer(d, req.user);
    await this.refresh();
    return result;
  }
  @Get("audits") audits() {
    return this.service.audits();
  }
  @Get("audits/:id") audit(@Param("id", ParseIntPipe) id: number) {
    return this.service.audit(id);
  }
  @Roles("manager", "clerk") @Post("audits") createAudit(
    @Body() d: AuditDto,
    @Req() req: any,
  ) {
    return this.service.createAudit(d, req.user);
  }
  @Roles("manager") @Post("audits/:id/post") async postAudit(
    @Param("id", ParseIntPipe) id: number,
    @Req() req: any,
  ) {
    const result = await this.service.postAudit(id, req.user);
    await this.refresh();
    return result;
  }
}
@ApiBearerAuth()
@ApiTags("Purchasing")
@Controller("purchase-orders")
export class PurchasingController {
  constructor(@Inject(PurchasingService) private service: PurchasingService) {}
  @Get() list() {
    return this.service.list();
  }
  @Get(":id") get(@Param("id", ParseIntPipe) id: number) {
    return this.service.get(id);
  }
  @Roles("manager", "purchasing") @Post() create(
    @Body() d: OrderDto,
    @Req() req: any,
  ) {
    return this.service.create(d, req.user);
  }
  @Roles("manager", "purchasing") @Put(":id") update(
    @Param("id", ParseIntPipe) id: number,
    @Body() d: OrderDto,
    @Req() req: any,
  ) {
    return this.service.update(id, d, req.user);
  }
  @Roles("manager", "purchasing") @Patch(":id/status") status(
    @Param("id", ParseIntPipe) id: number,
    @Body() d: StatusDto,
    @Req() req: any,
  ) {
    return this.service.transition(id, d, req.user);
  }
  @Roles("manager", "purchasing") @Delete(":id") remove(
    @Param("id", ParseIntPipe) id: number,
  ) {
    return this.service.remove(id);
  }
  @Roles("manager", "clerk") @Post(":id/receipts") receive(
    @Param("id", ParseIntPipe) id: number,
    @Body() d: ReceiveDto,
    @Req() req: any,
  ) {
    return this.service.receive(id, d, req.user);
  }
  @Get(":id/receipts") receipts(@Param("id", ParseIntPipe) id: number) {
    return this.service.receipts(id);
  }
}
@ApiBearerAuth()
@ApiTags("Operations")
@Controller()
export class OperationsController {
  constructor(
    @Inject(AlertsService) private alerts: AlertsService,
    @Inject(ReportsService) private reports: ReportsService,
  ) {}
  @Get("dashboard") dashboard() {
    return this.reports.dashboard();
  }
  @Get("alerts") list() {
    return this.alerts.list();
  }
  @Roles("manager", "purchasing") @Post("alerts/scan") async scan() {
    const r = await this.alerts.scan();
    await this.alerts.deliverPending();
    return r;
  }
  @Roles("manager", "purchasing") @Patch("alerts/:id/acknowledge") acknowledge(
    @Param("id", ParseIntPipe) id: number,
  ) {
    return this.alerts.acknowledge(id);
  }
  @Roles("manager") @Get("notifications") notifications() {
    return this.alerts.notifications();
  }
  @Roles("manager") @Post("notifications/:id/retry") retry(
    @Param("id", ParseIntPipe) id: number,
  ) {
    return this.alerts.retry(id);
  }
  @Roles("manager", "purchasing") @Get("reports") listReports() {
    return this.reports.list();
  }
  @Roles("manager", "purchasing") @Post("reports") report(
    @Body() d: ReportDto,
  ) {
    return this.reports.generate(d);
  }
  @Roles("manager", "purchasing") @Get("reports/:id/download") async download(
    @Param("id", ParseIntPipe) id: number,
    @Res() res: Response,
  ) {
    const r = await this.reports.download(id);
    res.type("application/json").attachment(r.key).send(r.body);
  }
}
export const controllers = [
  AuthController,
  CatalogController,
  InventoryController,
  PurchasingController,
  OperationsController,
  LabController,
];
