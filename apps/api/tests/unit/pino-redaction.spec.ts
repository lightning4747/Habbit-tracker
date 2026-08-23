import { describe, it, expect } from "vitest";
import pino from "pino";
import { pinoLoggerConfig } from "../../src/infra/logger/pino-logger.config";

describe("Pino Sensitive Data Redaction", () => {
  it("should redact password, token, authorization, and hash fields from logs", () => {
    let logOutput = "";
    const destination = {
      write(msg: string) {
        logOutput += msg;
      },
    };

    const pinoOptions = {
      ...(pinoLoggerConfig.pinoHttp as any),
      timestamp: false,
    };

    const logger = pino(pinoOptions, destination);

    logger.info({
      user: {
        id: "u1",
        email: "user@example.com",
        password: "superSecretPassword123!",
        passwordHash: "$argon2id$v=19$m=65536,t=3,p=4$hash",
        refreshToken: "refresh-token-secret-value",
        refreshTokenHash: "refresh-hash-value",
        token: "access-jwt-token",
        resetToken: "reset-token-secret",
      },
      req: {
        headers: {
          authorization: "Bearer secret-jwt-token",
          cookie: "refreshToken=secret-cookie-value",
        },
      },
      publicMessage: "Hello World",
    });

    const parsedLog = JSON.parse(logOutput);

    expect(parsedLog.user.email).toBe("user@example.com");
    expect(parsedLog.publicMessage).toBe("Hello World");

    // Sensitive field verifications
    expect(parsedLog.user.password).toBe("[REDACTED]");
    expect(parsedLog.user.passwordHash).toBe("[REDACTED]");
    expect(parsedLog.user.refreshToken).toBe("[REDACTED]");
    expect(parsedLog.user.refreshTokenHash).toBe("[REDACTED]");
    expect(parsedLog.user.token).toBe("[REDACTED]");
    expect(parsedLog.user.resetToken).toBe("[REDACTED]");
    expect(parsedLog.req.headers.authorization).toBe("[REDACTED]");
    expect(parsedLog.req.headers.cookie).toBe("[REDACTED]");
  });
});
