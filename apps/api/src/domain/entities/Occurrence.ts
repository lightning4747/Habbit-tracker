import { DomainError, Result, ok, err } from '../common/Result';

export type OccurrenceState = 'pending' | 'completed' | 'skipped';

export interface OccurrenceProps {
  id: string;
  userId: string;
  habitId: string;
  state: OccurrenceState;
  targetDate: string; // YYYY-MM-DD
  periodStart: string; // YYYY-MM-DD
  periodEnd: string; // YYYY-MM-DD
  completedAt?: Date | null;
  skippedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export class Occurrence {
  private constructor(private props: OccurrenceProps) {}

  public static create(props: OccurrenceProps): Result<Occurrence> {
    if (!props.targetDate || !props.periodStart || !props.periodEnd) {
      return err(new DomainError('Occurrence dates must be valid', 'INVALID_OCCURRENCE_DATES'));
    }
    return ok(new Occurrence({ ...props }));
  }

  get id(): string {
    return this.props.id;
  }

  get userId(): string {
    return this.props.userId;
  }

  get habitId(): string {
    return this.props.habitId;
  }

  get state(): OccurrenceState {
    return this.props.state;
  }

  get targetDate(): string {
    return this.props.targetDate;
  }

  get periodStart(): string {
    return this.props.periodStart;
  }

  get periodEnd(): string {
    return this.props.periodEnd;
  }

  get completedAt(): Date | null | undefined {
    return this.props.completedAt;
  }

  get skippedAt(): Date | null | undefined {
    return this.props.skippedAt;
  }

  public complete(now: Date = new Date()): Result<void> {
    if (this.props.state === 'completed') {
      return ok(undefined); // Idempotent completion
    }
    this.props.state = 'completed';
    this.props.completedAt = now;
    this.props.skippedAt = null;
    this.props.updatedAt = now;
    return ok(undefined);
  }

  public skip(now: Date = new Date()): Result<void> {
    if (this.props.state === 'skipped') {
      return ok(undefined); // Idempotent skip
    }
    this.props.state = 'skipped';
    this.props.skippedAt = now;
    this.props.completedAt = null;
    this.props.updatedAt = now;
    return ok(undefined);
  }

  public autoSkip(now: Date = new Date()): Result<void> {
    if (this.props.state !== 'pending') {
      return err(new DomainError('Only pending occurrences can be auto-skipped', 'CANNOT_AUTO_SKIP'));
    }
    return this.skip(now);
  }

  public undo(now: Date = new Date()): Result<void> {
    if (this.props.state === 'pending') {
      return ok(undefined);
    }
    this.props.state = 'pending';
    this.props.completedAt = null;
    this.props.skippedAt = null;
    this.props.updatedAt = now;
    return ok(undefined);
  }
}
