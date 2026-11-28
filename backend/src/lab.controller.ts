import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  Req,
  Inject,
  ParseIntPipe,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Roles } from "./security";
import { LabService } from "./lab.service";
import { CatalogService } from "./catalog.service";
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

@ApiBearerAuth()
@ApiTags("Lab 04-05 aligned API")
@Controller("v1")
export class LabController {
  constructor(
    @Inject(LabService) private service: LabService,
    @Inject(CatalogService) private catalog: CatalogService,
  ) {}
  @Get("products") products(@Query() q: LabListDto) {
    return this.service.products(q);
  }
  @Get("products/:id") product(@Param("id", ParseIntPipe) id: number) {
    return this.service.product(id);
  }
  @Roles("manager") @Post("products") createProduct(@Body() d: LabProductDto) {
    return this.service.saveProduct(d);
  }
  @Roles("manager") @Put("products/:id") replaceProduct(
    @Param("id", ParseIntPipe) id: number,
    @Body() d: LabProductDto,
  ) {
    return this.service.saveProduct(d, id);
  }
  @Roles("manager") @Patch("products/:id") patchProduct(
    @Param("id", ParseIntPipe) id: number,
    @Body() d: LabProductPatchDto,
  ) {
    return this.service.saveProduct(d, id);
  }
  @Roles("manager") @Delete("products/:id") deleteProduct(
    @Param("id", ParseIntPipe) id: number,
  ) {
    return this.catalog.deleteProduct(id);
  }
  @Get("suppliers") suppliers(@Query() q: LabListDto) {
    return this.service.suppliers(q);
  }
  @Get("suppliers/:id") supplier(@Param("id", ParseIntPipe) id: number) {
    return this.service.supplier(id);
  }
  @Roles("manager", "purchasing") @Post("suppliers") createSupplier(
    @Body() d: LabSupplierDto,
  ) {
    return this.service.saveSupplier(d);
  }
  @Roles("manager", "purchasing") @Patch("suppliers/:id") patchSupplier(
    @Param("id", ParseIntPipe) id: number,
    @Body() d: LabSupplierPatchDto,
  ) {
    return this.service.saveSupplier(d, id);
  }
  @Roles("manager", "purchasing") @Delete("suppliers/:id") deleteSupplier(
    @Param("id", ParseIntPipe) id: number,
  ) {
    return this.catalog.deleteSupplier(id);
  }
  @Get("inventory") inventory(@Query() q: LabListDto) {
    return this.service.inventoryRows(q);
  }
  @Get("inventory/:id") async inventoryRecord(
    @Param("id", ParseIntPipe) id: number,
  ) {
    return (await this.service.inventoryRows(new LabListDto(), id))[0];
  }
  @Roles("manager", "clerk") @Post("stock-movements") movement(
    @Body() d: LabMovementDto,
    @Req() req: any,
  ) {
    return this.service.movement(d, req.user);
  }
  @Get("stock-movements") movements(@Query() q: LabListDto) {
    return this.service.movements(q);
  }
  @Roles("manager", "purchasing") @Post("purchase-orders") createOrder(
    @Body() d: LabOrderDto,
    @Req() req: any,
  ) {
    return this.service.createOrder(d, req.user);
  }
  @Roles("manager", "purchasing") @Get("purchase-orders") orders(
    @Query() q: LabListDto,
  ) {
    return this.service.orders(q);
  }
  @Roles("manager", "purchasing") @Get("purchase-orders/:id") order(
    @Param("id", ParseIntPipe) id: number,
  ) {
    return this.service.order(id);
  }
  @Roles("manager", "purchasing") @Patch("purchase-orders/:id") orderStatus(
    @Param("id", ParseIntPipe) id: number,
    @Body() d: LabOrderStatusDto,
    @Req() req: any,
  ) {
    return this.service.orderStatus(id, d, req.user);
  }
  @Roles("manager", "purchasing") @Post("purchase-order-items") addOrderItem(
    @Body() d: LabOrderItemDto,
  ) {
    return this.service.addOrderItem(d);
  }
  @Roles("manager", "purchasing") @Get("purchase-order-items") orderItems(
    @Query() q: LabListDto,
  ) {
    return this.service.orderItems(q);
  }
  @Roles("manager", "clerk") @Post("sales") sale(
    @Body() d: LabSaleDto,
    @Req() req: any,
  ) {
    return this.service.sale(d, req.user);
  }
  @Roles("manager") @Get("sales") sales(@Query() q: LabListDto) {
    return this.service.sales(q);
  }
  @Roles("manager") @Get("users") users(@Query() q: LabListDto) {
    return this.service.users(q);
  }
  @Roles("manager") @Post("users") user(@Body() d: LabUserDto) {
    return this.service.createUser(d);
  }
  @Roles("manager") @Patch("users/:id") patchUser(
    @Param("id", ParseIntPipe) id: number,
    @Body() d: LabUserPatchDto,
    @Req() req: any,
  ) {
    return this.service.patchUser(id, d, req.user);
  }
}
