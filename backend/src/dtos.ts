import {
  IsString,
  IsEmail,
  MinLength,
  MaxLength,
  IsIn,
  IsOptional,
  IsBoolean,
  IsInt,
  Min,
  Max,
  IsNumber,
  IsArray,
  ArrayMinSize,
  ArrayUnique,
  ValidateNested,
  Matches,
  IsDateString,
} from "class-validator";
import { Type } from "class-transformer";
export class LoginDto {
  @IsEmail() email: string;
  @IsString() @MinLength(1) password: string;
}
export class UserDto {
  @IsString() @MinLength(1) @MaxLength(120) name: string;
  @IsEmail() email: string;
  @IsString() @MinLength(12) @MaxLength(72) password: string;
  @IsIn(["manager", "clerk", "purchasing"]) role:
    "manager" | "clerk" | "purchasing";
}
export class UserPatchDto {
  @IsOptional() @IsString() @MinLength(1) @MaxLength(120) name?: string;
  @IsOptional() @IsIn(["manager", "clerk", "purchasing"]) role?:
    "manager" | "clerk" | "purchasing";
  @IsOptional() @IsBoolean() active?: boolean;
  @IsOptional() @IsString() @MinLength(12) @MaxLength(72) password?: string;
}
export class SupplierDto {
  @IsString() @MinLength(1) @MaxLength(150) name: string;
  @IsOptional() @IsString() @MaxLength(120) contactPerson?: string;
  @IsOptional() @IsString() @MaxLength(190) email?: string;
  @IsOptional() @IsString() @MaxLength(40) phone?: string;
  @IsOptional() @IsString() @MaxLength(300) address?: string;
  @IsOptional() @IsBoolean() active?: boolean;
}
export class ProductDto {
  @IsString() @MinLength(1) @MaxLength(150) name: string;
  @IsString() @MinLength(1) @MaxLength(64) sku: string;
  @IsString() @MinLength(1) @MaxLength(64) barcode: string;
  @IsOptional() @IsString() @MaxLength(500) description?: string;
  @IsOptional() @IsString() @MaxLength(30) unit?: string;
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(9999999999) cost: number;
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(9999999999) price: number;
  @IsInt() @Min(0) @Max(1000000000) reorderThreshold: number;
  @IsInt() @Min(1) @Max(1000000000) targetStock: number;
  @IsOptional() @IsInt() @Min(1) categoryId?: number;
  @IsArray()
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  supplierIds: number[];
  @IsOptional() @IsBoolean() active?: boolean;
}
export class NamedDto {
  @IsString() @MinLength(1) @MaxLength(100) name: string;
  @IsOptional() @IsIn(["store", "warehouse", "shelf"]) kind?: string;
}
export class ListDto {
  @IsOptional() @IsString() @MaxLength(100) search?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page: number = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit: number =
    20;
  @IsOptional() @IsIn(["name", "sku", "createdAt"]) sort: string = "createdAt";
  @IsOptional() @IsIn(["ASC", "DESC"]) direction: "ASC" | "DESC" = "DESC";
  @IsOptional() @IsIn(["true", "false"]) active?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) categoryId?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) locationId?: number;
  @IsOptional() @IsDateString() from?: string;
  @IsOptional() @IsDateString() to?: string;
}
export class StockDto {
  @IsInt() @Min(1) productId: number;
  @IsInt() @Min(1) locationId: number;
  @IsIn(["intake", "sale", "stock_out", "adjustment"]) kind:
    "intake" | "sale" | "stock_out" | "adjustment";
  @IsInt() @Min(-1000000000) @Max(1000000000) quantity: number;
  @IsString() @MinLength(3) @MaxLength(500) reason: string;
  @IsString() @MinLength(8) @MaxLength(80) idempotencyKey: string;
}
export class TransferDto {
  @IsInt() @Min(1) productId: number;
  @IsInt() @Min(1) sourceId: number;
  @IsInt() @Min(1) destinationId: number;
  @IsInt() @Min(1) @Max(1000000000) quantity: number;
  @IsString() @MinLength(3) @MaxLength(500) reason: string;
  @IsString() @MinLength(8) @MaxLength(80) idempotencyKey: string;
}
export class OrderLineDto {
  @IsInt() @Min(1) productId: number;
  @IsInt() @Min(1) @Max(1000000000) quantity: number;
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(9999999999) unitCost: number;
}
export class OrderDto {
  @IsInt() @Min(1) supplierId: number;
  @IsInt() @Min(1) locationId: number;
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => OrderLineDto)
  items: OrderLineDto[];
}
export class StatusDto {
  @IsIn(["submitted", "approved", "cancelled"]) status:
    "submitted" | "approved" | "cancelled";
}
export class ReceiveLineDto {
  @IsInt() @Min(1) itemId: number;
  @IsInt() @Min(1) @Max(1000000000) quantity: number;
}
export class ReceiveDto {
  @IsString() @MinLength(8) @MaxLength(80) idempotencyKey: string;
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ReceiveLineDto)
  items: ReceiveLineDto[];
}
export class AuditLineDto {
  @IsInt() @Min(1) productId: number;
  @IsInt() @Min(0) @Max(1000000000) counted: number;
}
export class AuditDto {
  @IsInt() @Min(1) locationId: number;
  @IsString() @MinLength(3) @MaxLength(500) reason: string;
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => AuditLineDto)
  items: AuditLineDto[];
}
export class ReportDto {
  @IsIn(["valuation", "turnover", "audit"]) kind:
    "valuation" | "turnover" | "audit";
  @Matches(/^\d{4}-\d{2}-\d{2}$/) from: string;
  @Matches(/^\d{4}-\d{2}-\d{2}$/) to: string;
  @IsOptional() @IsInt() @Min(1) locationId?: number;
}
export class SettingsDto {
  @IsBoolean() autoPurchaseOrders: boolean;
  @IsBoolean() smsEnabled: boolean;
  @IsInt() @Min(0) @Max(1000000) urgentAt: number;
  @IsArray()
  @ArrayUnique()
  @Matches(/^\+[1-9]\d{7,14}$/, { each: true })
  recipients: string[];
}
