import { describe, it, expect } from 'vitest';
import { Occurrence } from '../../src/domain/entities/Occurrence';

describe('Occurrence Aggregate Entity', () => {
  const baseProps = {
    id: 'occ-123',
    userId: 'user-123',
    habitId: 'habit-123',
    state: 'pending' as const,
    targetDate: '2026-08-22',
    periodStart: '2026-08-22',
    periodEnd: '2026-08-22',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  it('should initialize a valid pending occurrence', () => {
    const res = Occurrence.create(baseProps);
    expect(res.isOk).toBe(true);
    if (res.isOk) {
      expect(res.value.state).toBe('pending');
      expect(res.value.completedAt).toBeFalsy();
      expect(res.value.skippedAt).toBeFalsy();
    }
  });

  it('should transition from pending to completed cleanly', () => {
    const res = Occurrence.create(baseProps);
    expect(res.isOk).toBe(true);
    if (res.isOk) {
      const occurrence = res.value;
      const now = new Date();
      const completeRes = occurrence.complete(now);
      expect(completeRes.isOk).toBe(true);
      expect(occurrence.state).toBe('completed');
      expect(occurrence.completedAt).toBe(now);
      expect(occurrence.skippedAt).toBeNull();
    }
  });

  it('should transition from pending to skipped cleanly', () => {
    const res = Occurrence.create(baseProps);
    expect(res.isOk).toBe(true);
    if (res.isOk) {
      const occurrence = res.value;
      const now = new Date();
      const skipRes = occurrence.skip(now);
      expect(skipRes.isOk).toBe(true);
      expect(occurrence.state).toBe('skipped');
      expect(occurrence.skippedAt).toBe(now);
      expect(occurrence.completedAt).toBeNull();
    }
  });

  it('should allow auto-skip only when occurrence state is pending', () => {
    const res = Occurrence.create(baseProps);
    expect(res.isOk).toBe(true);
    if (res.isOk) {
      const occurrence = res.value;
      occurrence.complete();
      const autoSkipRes = occurrence.autoSkip();
      expect(autoSkipRes.isOk).toBe(false);
      if (!autoSkipRes.isOk) {
        expect(autoSkipRes.error.code).toBe('CANNOT_AUTO_SKIP');
      }
    }
  });

  it('should undo completed or skipped occurrence back to pending', () => {
    const res = Occurrence.create(baseProps);
    expect(res.isOk).toBe(true);
    if (res.isOk) {
      const occurrence = res.value;
      occurrence.complete();
      expect(occurrence.state).toBe('completed');

      const undoRes = occurrence.undo();
      expect(undoRes.isOk).toBe(true);
      expect(occurrence.state).toBe('pending');
      expect(occurrence.completedAt).toBeNull();
      expect(occurrence.skippedAt).toBeNull();
    }
  });
});
