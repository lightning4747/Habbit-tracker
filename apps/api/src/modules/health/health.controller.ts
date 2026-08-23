import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  ServiceUnavailableException,
} from "@nestjs/common";
import pg from "pg";
import { DATABASE_POOL } from "../../infra/database/database.tokens.js";

@Controller("health")
export class HealthController {
  constructor(@Inject(DATABASE_POOL) private readonly pool: pg.Pool) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  getLiveness() {
    return { status: "ok" };
  }

  @Get("readiness")
  @HttpCode(HttpStatus.OK)
  async getReadiness() {
    try {
      await this.pool.query("SELECT 1");
      return {
        status: "ready",
        database: "connected",
      };
    } catch {
      throw new ServiceUnavailableException({
        code: "SERVICE_UNAVAILABLE",
        message: "Database connection check failed",
        details: [{ message: "Database is disconnected" }],
      });
    }
  }
}
