import { describe, it, expect } from 'vitest';
import { DailyScheduleStrategy, WeeklyScheduleStrategy } from '../../src/domain/schedule/ScheduleStrategy';

describe('Schedule Strategy Logic', () => {
  describe('DailyScheduleStrategy', () => {
    const strategy = new DailyScheduleStrategy();

    it('should expect occurrence on any target date', () => {
      expect(strategy.isOccurrenceExpected(new Date())).toBe(true);
    });

    it('should calculate 100% fulfillment on 1 or more completions', () => {
      expect(strategy.calculateFulfillmentRatio(0)).toBe(0);
      expect(strategy.calculateFulfillmentRatio(1)).toBe(100);
      expect(strategy.calculateFulfillmentRatio(2)).toBe(100);
    });
  });

  describe('WeeklyScheduleStrategy', () => {
    it('should enforce valid target count limits (1 to 7)', () => {
      expect(() => new WeeklyScheduleStrategy(0)).toThrow();
      expect(() => new WeeklyScheduleStrategy(8)).toThrow();
      expect(new WeeklyScheduleStrategy(3).targetCount).toBe(3);
    });

    it('should calculate proportional fulfillment ratio up to max 100%', () => {
      const strategy = new WeeklyScheduleStrategy(3);
      expect(strategy.calculateFulfillmentRatio(0)).toBe(0);
      expect(strategy.calculateFulfillmentRatio(1)).toBeCloseTo(33.33, 1);
      expect(strategy.calculateFulfillmentRatio(2)).toBeCloseTo(66.66, 1);
      expect(strategy.calculateFulfillmentRatio(3)).toBe(100);
      // Extra completions should not exceed 100% per functional requirements
      expect(strategy.calculateFulfillmentRatio(4)).toBe(100);
    });
  });
});
