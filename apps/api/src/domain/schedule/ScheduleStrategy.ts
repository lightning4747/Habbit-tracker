export interface ScheduleStrategy {
  readonly type: 'daily' | 'weekly';
  isOccurrenceExpected(targetDate: Date): boolean;
  calculateFulfillmentRatio(completionsCount: number): number;
}

export class DailyScheduleStrategy implements ScheduleStrategy {
  readonly type = 'daily' as const;

  isOccurrenceExpected(_targetDate: Date): boolean {
    return true;
  }

  calculateFulfillmentRatio(completionsCount: number): number {
    return completionsCount >= 1 ? 100.0 : 0.0;
  }
}

export class WeeklyScheduleStrategy implements ScheduleStrategy {
  readonly type = 'weekly' as const;

  constructor(public readonly targetCount: number) {
    if (targetCount < 1 || targetCount > 7) {
      throw new Error('Weekly target count must be between 1 and 7');
    }
  }

  isOccurrenceExpected(_targetDate: Date): boolean {
    return true;
  }

  calculateFulfillmentRatio(completionsCount: number): number {
    const ratio = (completionsCount / this.targetCount) * 100.0;
    return Math.min(ratio, 100.0);
  }
}
