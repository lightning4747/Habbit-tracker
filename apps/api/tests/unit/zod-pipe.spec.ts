import { describe, it, expect } from "vitest";
import { BadRequestException } from "@nestjs/common";
import { z } from "zod";
import { ZodValidationPipe } from "../../src/infra/http/pipes/zod-validation.pipe";

describe("ZodValidationPipe", () => {
  const schema = z.object({
    name: z.string().min(3),
    age: z.number().int().positive(),
  });

  const pipe = new ZodValidationPipe(schema);

  it("should pass valid data through untouched", () => {
    const input = { name: "Alice", age: 25 };
    expect(pipe.transform(input)).toEqual(input);
  });

  it("should throw BadRequestException with formatted field errors on invalid data", () => {
    const input = { name: "Al", age: -5 };
    expect(() => pipe.transform(input)).toThrow(BadRequestException);

    try {
      pipe.transform(input);
    } catch (err: any) {
      expect(err).toBeInstanceOf(BadRequestException);
      const res = err.getResponse();
      expect(res).toEqual({
        code: "VALIDATION_ERROR",
        message: "Invalid request payload",
        details: [
          {
            field: "name",
            message: "String must contain at least 3 character(s)",
          },
          { field: "age", message: "Number must be greater than 0" },
        ],
      });
    }
  });
});
