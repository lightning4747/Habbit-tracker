import { describe, it, expect, vi } from "vitest";
import {
  ArgumentsHost,
  BadRequestException,
  NotFoundException,
} from "@nestjs/common";
import { HttpExceptionFilter } from "../../src/infra/http/filters/http-exception.filter";

describe("HttpExceptionFilter", () => {
  const filter = new HttpExceptionFilter();

  it("should format HttpException into standard API error response", () => {
    const mockJson = vi.fn();
    const mockStatus = vi.fn().mockReturnValue({ json: mockJson });
    const mockHost = {
      switchToHttp: () => ({
        getResponse: () => ({ status: mockStatus }),
      }),
    } as unknown as ArgumentsHost;

    filter.catch(new NotFoundException("Habit not found"), mockHost);

    expect(mockStatus).toHaveBeenCalledWith(404);
    expect(mockJson).toHaveBeenCalledWith({
      success: false,
      error: {
        code: "NOT_FOUND",
        message: "Habit not found",
      },
    });
  });

  it("should format validation errors with detailed fields", () => {
    const mockJson = vi.fn();
    const mockStatus = vi.fn().mockReturnValue({ json: mockJson });
    const mockHost = {
      switchToHttp: () => ({
        getResponse: () => ({ status: mockStatus }),
      }),
    } as unknown as ArgumentsHost;

    const validationException = new BadRequestException({
      code: "VALIDATION_ERROR",
      message: "Invalid request payload",
      details: [{ field: "email", message: "Invalid email address format" }],
    });

    filter.catch(validationException, mockHost);

    expect(mockStatus).toHaveBeenCalledWith(400);
    expect(mockJson).toHaveBeenCalledWith({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid request payload",
        details: [{ field: "email", message: "Invalid email address format" }],
      },
    });
  });
});
