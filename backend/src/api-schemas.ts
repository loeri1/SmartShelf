import "reflect-metadata";
import { ApiProperty } from "@nestjs/swagger";
import { getMetadataStorage } from "class-validator";
import * as dto from "./dtos";
import * as labDto from "./lab-dtos";

// Reuse DTO validation metadata so Swagger's request fields cannot silently disappear.
export function registerApiSchemas() {
  const nested: Record<string, any> = {
    OrderDto: dto.OrderLineDto,
    ReceiveDto: dto.ReceiveLineDto,
    AuditDto: dto.AuditLineDto,
  };
  for (const [name, ctor] of Object.entries({ ...dto, ...labDto })) {
    if (typeof ctor !== "function") continue;
    const metadata = getMetadataStorage().getTargetValidationMetadatas(
      ctor,
      "",
      false,
      false,
    );
    for (const key of new Set(metadata.map((m) => m.propertyName))) {
      const rules = metadata.filter((m) => m.propertyName === key),
        type = Reflect.getMetadata("design:type", ctor.prototype, key);
      const options: any = {
        required: !rules.some((m) => m.name === "isOptional"),
        type: type === Array ? nested[name] || Number : type || String,
      };
      if (type === Array) options.isArray = true;
      if (key === "recipients") options.type = String;
      const enumeration = rules.find((m) => m.name === "isIn");
      if (enumeration) options.enum = enumeration.constraints?.[0];
      const minimum = rules.find((m) => m.name === "min"),
        maximum = rules.find((m) => m.name === "max");
      if (minimum) options.minimum = minimum.constraints?.[0];
      if (maximum) options.maximum = maximum.constraints?.[0];
      if (rules.some((m) => m.name === "isInt")) options.type = Number;
      if (rules.some((m) => m.name === "isEmail")) options.format = "email";
      if (key === "password") options.format = "password";
      ApiProperty(options)(ctor.prototype, key);
    }
  }
  return [...Object.values(dto), ...Object.values(labDto)];
}
