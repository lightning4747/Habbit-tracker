import { UsePipes, applyDecorators } from "@nestjs/common";
import { ZodSchema } from "zod";
import { ZodValidationPipe } from "../pipes/zod-validation.pipe.js";

export function Validate(schema: ZodSchema) {
  return applyDecorators(UsePipes(new ZodValidationPipe(schema)));
}
