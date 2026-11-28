import "reflect-metadata";
import "dotenv/config";
import { Module, ValidationPipe } from "@nestjs/common";
import { NestFactory, APP_GUARD } from "@nestjs/core";
import { JwtModule } from "@nestjs/jwt";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ScheduleModule } from "@nestjs/schedule";
import { SwaggerModule, DocumentBuilder } from "@nestjs/swagger";
import helmet from "helmet";
import { registerApiSchemas } from "./api-schemas";
import { database, initializeDatabase } from "./database";
import { controllers } from "./controllers";
import { LabService } from "./lab.service";
import { CatalogService } from "./catalog.service";
import { InventoryService } from "./inventory.service";
import { PurchasingService } from "./purchasing.service";
import { AlertsService } from "./alerts.service";
import { ReportsService } from "./reports.service";
import { SmsAdapter, ReportStorage } from "./integrations";
import { AccessGuard, ApiErrors } from "./security";
const secret = process.env.JWT_SECRET;
if (!secret || secret.length < 32 || secret.startsWith("replace-"))
  throw new Error(
    "Set JWT_SECRET to a random secret of at least 32 characters",
  );
new Intl.DateTimeFormat("en", {
  timeZone: process.env.BUSINESS_TIMEZONE || "Asia/Manila",
});
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: () => database.options,
      dataSourceFactory: () => initializeDatabase(),
    }),
    JwtModule.register({ secret, signOptions: { algorithm: "HS256" } }),
    ScheduleModule.forRoot(),
  ],
  controllers,
  providers: [
    CatalogService,
    InventoryService,
    PurchasingService,
    AlertsService,
    ReportsService,
    LabService,
    SmsAdapter,
    ReportStorage,
    { provide: APP_GUARD, useClass: AccessGuard },
  ],
})
export class AppModule {}
export async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.use(helmet());
  app.enableCors({
    origin: process.env.FRONTEND_ORIGIN || "http://localhost:5173",
  });
  app.setGlobalPrefix("api");
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new ApiErrors());
  const dtoModels = registerApiSchemas();
  const doc = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle("SmartShelf API")
      .setVersion("1.0")
      .addBearerAuth()
      .build(),
    { extraModels: dtoModels },
  );
  SwaggerModule.setup("api/docs", app, doc);
  const server = await app.listen(
    Number(process.env.PORT || 3000),
    "127.0.0.1",
  );
  console.log(
    `SmartShelf API: http://127.0.0.1:${process.env.PORT || 3000}/api/docs`,
  );
  return { app, server };
}
if (require.main === module)
  bootstrap().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
