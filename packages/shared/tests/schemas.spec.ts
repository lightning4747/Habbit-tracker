import { describe, it, expect } from "vitest";
import {
  CreateHabitSchema,
  RegisterUserSchema,
  CreateGoalSchema,
  DateRangeQuerySchema,
} from "../src/index";

describe("Shared Zod DTO Validation Schemas", () => {
  it("should validate RegisterUserSchema payloads", () => {
    expect(
      RegisterUserSchema.safeParse({ email: "invalid", password: "123" })
        .success,
    ).toBe(false);
    expect(
      RegisterUserSchema.safeParse({
        email: "user@example.com",
        password: "Password123!",
      }).success,
    ).toBe(true);
  });

  it("should validate CreateHabitSchema payloads", () => {
    const validDaily = {
      name: "Read Books",
      scheduleType: "daily",
      scheduleConfig: {},
    };
    expect(CreateHabitSchema.safeParse(validDaily).success).toBe(true);

    const validWeekly = {
      name: "Gym",
      scheduleType: "weekly",
      scheduleConfig: { targetCount: 3 },
    };
    expect(CreateHabitSchema.safeParse(validWeekly).success).toBe(true);

    // Invalid weekly configurations must fail validation
    expect(
      CreateHabitSchema.safeParse({
        name: "Gym",
        scheduleType: "weekly",
        scheduleConfig: {},
      }).success,
    ).toBe(false);

    expect(
      CreateHabitSchema.safeParse({
        name: "Gym",
        scheduleType: "weekly",
        scheduleConfig: { targetCount: 10 },
      }).success,
    ).toBe(false);

    expect(
      CreateHabitSchema.safeParse({
        name: "Gym",
        scheduleType: "weekly",
        scheduleConfig: { targetCount: 0 },
      }).success,
    ).toBe(false);
  });

  it("should validate DateRangeQuerySchema date formatting YYYY-MM-DD", () => {
    expect(
      DateRangeQuerySchema.safeParse({
        startDate: "2026/08/22",
        endDate: "2026-08-22",
      }).success,
    ).toBe(false);
    expect(
      DateRangeQuerySchema.safeParse({
        startDate: "2026-13-22",
        endDate: "2026-08-28",
      }).success,
    ).toBe(false);
    expect(
      DateRangeQuerySchema.safeParse({
        startDate: "2026-08-32",
        endDate: "2026-08-28",
      }).success,
    ).toBe(false);
    expect(
      DateRangeQuerySchema.safeParse({
        startDate: "2026-08-22",
        endDate: "2026-08-28",
      }).success,
    ).toBe(true);
  });
});
