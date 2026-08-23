import { Params } from "nestjs-pino";

export const pinoLoggerConfig: Params = {
  pinoHttp: {
    level: process.env.NODE_ENV === "production" ? "info" : "debug",
    redact: {
      paths: [
        "req.headers.authorization",
        "req.headers.cookie",
        "*.password",
        "*.passwordHash",
        "*.refreshToken",
        "*.refreshTokenHash",
        "*.token",
        "*.resetToken",
        "password",
        "passwordHash",
        "refreshToken",
        "refreshTokenHash",
        "token",
        "resetToken",
      ],
      censor: "[REDACTED]",
    },
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url,
          headers: req.headers,
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  },
};
