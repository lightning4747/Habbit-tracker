import { describe, it, expect } from 'vitest';
import { User } from '../../src/domain/entities/User';
import { Goal } from '../../src/domain/entities/Goal';
import { Habit } from '../../src/domain/entities/Habit';
import { DailyScheduleStrategy } from '../../src/domain/schedule/ScheduleStrategy';

describe('Domain Entities', () => {
  it('should validate email format in User entity', () => {
    const invalidRes = User.create({
      id: 'u1',
      email: 'invalid-email',
      passwordHash: 'hash',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    expect(invalidRes.isOk).toBe(false);

    const validRes = User.create({
      id: 'u1',
      email: 'user@example.com',
      passwordHash: 'hash',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    expect(validRes.isOk).toBe(true);
  });

  it('should validate empty name in Goal entity', () => {
    const invalidRes = Goal.create({
      id: 'g1',
      userId: 'u1',
      name: '',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    expect(invalidRes.isOk).toBe(false);
  });

  it('should allow deactivating a Habit entity', () => {
    const res = Habit.create({
      id: 'h1',
      userId: 'u1',
      name: 'Gym',
      schedule: new DailyScheduleStrategy(),
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    expect(res.isOk).toBe(true);
    if (res.isOk) {
      const habit = res.value;
      expect(habit.isActive).toBe(true);
      habit.deactivate();
      expect(habit.isActive).toBe(false);
    }
  });
});
