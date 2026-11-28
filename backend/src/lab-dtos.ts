import {
  IsString,
  MinLength,
  MaxLength,
  IsNumber,
  IsInt,
  Min,
  Max,
  IsOptional,
  IsArray,
  ArrayUnique,
  IsIn,
  IsEmail,
  IsBoolean,
} from "class-validator";
import { Type } from "class-transformer";
import { PartialType } from "@nestjs/swagger";
export class LabProductDto {
  @IsString() @MinLength(1) @MaxLength(64) sku: string;
  @IsString() @MinLength(1) @MaxLength(64) barcode: string;
  @IsString() @MinLength(1) @MaxLength(150) productName: string;
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(9999999999) unitPrice: number;
  @IsInt() @Min(0) @Max(1000000000) reorderLevel: number;
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9999999999)
  unitCost?: number;
  @IsOptional() @IsInt() @Min(1) @Max(1000000000) targetStock?: number;
  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  supplierIds?: number[];
}
export class LabProductPatchDto extends PartialType(LabProductDto) {}
export class LabSupplierDto {
  @IsString() @MinLength(1) @MaxLength(150) supplierName: string;
  @IsOptional() @IsString() @MaxLength(120) contactPerson?: string;
  @IsOptional() @IsString() @MaxLength(40) phone?: string;
  @IsOptional() @IsString() @MaxLength(190) email?: string;
  @IsOptional() @IsString() @MaxLength(300) address?: string;
  @IsOptional() @IsBoolean() isActive?: boolean;
}
export class LabSupplierPatchDto extends PartialType(LabSupplierDto) {}
export class LabUserDto {
  @IsString() @MinLength(1) @MaxLength(120) fullName: string;
  @IsEmail() email: string;
  @IsIn(["Manager", "Clerk", "PurchasingOfficer"]) role:
    | "Manager"
    | "Clerk"
    | "PurchasingOfficer";
  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsOptional() @IsString() @MinLength(12) @MaxLength(72) password?: string;
}
export class LabUserPatchDto extends PartialType(LabUserDto) {}
export class LabListDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page: number = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit: number =
    20;
  @IsOptional() @IsString() @MaxLength(100) search?: string;
  @IsOptional()
  @IsIn([
    "productName",
    "sku",
    "unitPrice",
    "reorderLevel",
    "name",
    "createdAt",
  ])
  sort: string = "createdAt";
  @IsOptional() @IsIn(["ASC", "DESC"]) direction: "ASC" | "DESC" = "DESC";
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) productId?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) purchaseOrderId?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) locationId?: number;
  @IsOptional()
  @IsIn(["Draft", "Ordered", "Received", "Cancelled"])
  orderStatus?: string;
}
export class LabMovementDto {
  @IsInt() @Min(1) productId: number;
  @IsOptional() @IsInt() @Min(1) userId?: number;
  @IsIn(["IN", "OUT", "ADJUSTMENT"]) movementType: "IN" | "OUT" | "ADJUSTMENT";
  @IsInt() @Min(-1000000000) @Max(1000000000) quantityChange: number;
  @IsOptional() @IsString() @MaxLength(500) remarks?: string;
  @IsOptional() @IsInt() @Min(1) locationId?: number;
  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(80)
  idempotencyKey?: string;
}
export class LabOrderDto {
  @IsInt() @Min(1) supplierId: number;
  @IsOptional() @IsInt() @Min(1) createdByUserId?: number;
  @IsOptional() @IsIn(["Draft"]) orderStatus?: "Draft";
  @IsOptional() @IsInt() @Min(1) locationId?: number;
}
export class LabOrderStatusDto {
  @IsIn(["Ordered", "Received", "Cancelled"]) orderStatus:
    | "Ordered"
    | "Received"
    | "Cancelled";
  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(80)
  idempotencyKey?: string;
}
export class LabOrderItemDto {
  @IsInt() @Min(1) purchaseOrderId: number;
  @IsInt() @Min(1) productId: number;
  @IsInt() @Min(1) @Max(1000000000) quantityOrdered: number;
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(9999999999) unitCost: number;
}
export class LabSaleDto {
  @IsInt() @Min(1) productId: number;
  @IsOptional() @IsInt() @Min(1) processedByUserId?: number;
  @IsInt() @Min(1) @Max(1000000000) quantitySold: number;
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9999999999)
  unitPriceAtSale: number;
  @IsOptional() @IsInt() @Min(1) locationId?: number;
  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(80)
  idempotencyKey?: string;
}
