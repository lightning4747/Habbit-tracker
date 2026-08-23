import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { Test, TestingModule } from "@nestjs/testing";
import { INestApplication, ServiceUnavailableException } from "@nestjs/common";
import request from "supertest";
import { HealthController } from "../../src/modules/health/health.controller";
import { DATABASE_POOL } from "../../src/infra/database/database.tokens";
import { HttpExceptionFilter } from "../../src/infra/http/filters/http-exception.filter";

describe("Health Endpoints (E2E / Integration)", () => {
  let app: INestApplication;
  let mockPool: { query: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    mockPool = {
      query: vi.fn(),
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: DATABASE_POOL,
          useValue: mockPool,
        },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix("api");
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it("GET /api/health should return 200 OK with liveness status", async () => {
    const response = await request(app.getHttpServer()).get("/api/health");
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok" });
  });

  it("GET /api/health/readiness should return 200 OK when database is connected", async () => {
    mockPool.query.mockResolvedValueOnce({ rows: [{ "?column?": 1 }] });

    const response = await request(app.getHttpServer()).get(
      "/api/health/readiness",
    );
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      status: "ready",
      database: "connected",
    });
    expect(mockPool.query).toHaveBeenCalledWith("SELECT 1");
  });

  it("GET /api/health/readiness should return 503 Service Unavailable when database query fails", async () => {
    mockPool.query.mockRejectedValueOnce(new Error("Connection refused"));

    const response = await request(app.getHttpServer()).get(
      "/api/health/readiness",
    );
    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      success: false,
      error: {
        code: "SERVICE_UNAVAILABLE",
        message: "Database connection check failed",
        details: [{ message: "Database is disconnected" }],
      },
    });
  });
});
