import { DomainError, Result, ok, err } from '../common/Result';
import { ScheduleStrategy } from '../schedule/ScheduleStrategy';

export interface HabitProps {
  id: string;
  userId: string;
  goalId?: string | null;
  name: string;
  description?: string | null;
  schedule: ScheduleStrategy;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class Habit {
  private constructor(private props: HabitProps) {}

  public static create(props: HabitProps): Result<Habit> {
    if (!props.name || props.name.trim().length === 0) {
      return err(new DomainError('Habit name cannot be empty', 'EMPTY_HABIT_NAME'));
    }
    return ok(new Habit({ ...props }));
  }

  get id(): string {
    return this.props.id;
  }

  get userId(): string {
    return this.props.userId;
  }

  get goalId(): string | null | undefined {
    return this.props.goalId;
  }

  get name(): string {
    return this.props.name;
  }

  get schedule(): ScheduleStrategy {
    return this.props.schedule;
  }

  get isActive(): boolean {
    return this.props.isActive;
  }

  public deactivate(): void {
    this.props.isActive = false;
    this.props.updatedAt = new Date();
  }

  public assignGoal(goalId: string | null): void {
    this.props.goalId = goalId;
    this.props.updatedAt = new Date();
  }
}
