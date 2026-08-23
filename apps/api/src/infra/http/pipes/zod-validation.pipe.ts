import { PipeTransform, Injectable, BadRequestException } from "@nestjs/common";
import { ZodSchema, ZodError, ZodIssue } from "zod";

@Injectable()
export class ZodValidationPipe implements PipeTransform {
  constructor(private schema?: ZodSchema) {}

  transform(value: unknown) {
    if (!this.schema) {
      return value;
    }
    try {
      return this.schema.parse(value);
    } catch (error: any) {
      if (error instanceof ZodError) {
        const details = error.errors.map((err: ZodIssue) => ({
          field: err.path.join("."),
          message: err.message,
        }));
        throw new BadRequestException({
          code: "VALIDATION_ERROR",
          message: "Invalid request payload",
          details,
        });
      }
      throw new BadRequestException("Validation failed");
    }
  }
}
