import { DomainError, Result, ok, err } from '../common/Result';

export interface GoalProps {
  id: string;
  userId: string;
  name: string;
  description?: string | null;
  color?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export class Goal {
  private constructor(private readonly props: GoalProps) {}

  public static create(props: GoalProps): Result<Goal> {
    if (!props.name || props.name.trim().length === 0) {
      return err(new DomainError('Goal name cannot be empty', 'EMPTY_GOAL_NAME'));
    }
    return ok(new Goal(props));
  }

  get id(): string {
    return this.props.id;
  }

  get userId(): string {
    return this.props.userId;
  }

  get name(): string {
    return this.props.name;
  }

  get description(): string | null | undefined {
    return this.props.description;
  }

  get color(): string | null | undefined {
    return this.props.color;
  }
}
