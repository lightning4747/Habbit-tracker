import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { ScheduleModule } from "@nestjs/schedule";
import { LoggerModule } from "nestjs-pino";
import { DatabaseModule } from "./infra/database/database.module.js";
import { HealthModule } from "./modules/health/health.module.js";
import { pinoLoggerConfig } from "./infra/logger/pino-logger.config.js";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [".env", "../../.env"],
    }),
    LoggerModule.forRoot(pinoLoggerConfig),
    DatabaseModule,
    ScheduleModule.forRoot(),
    HealthModule,
  ],
})
export class AppModule {}
