import { DomainError, Result, ok, err } from "../common/Result";

export interface UserProps {
  id: string;
  email: string;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
}

export class User {
  private constructor(private readonly props: UserProps) {}

  public static create(props: UserProps): Result<User> {
    if (!props.email || !props.email.includes("@")) {
      return err(new DomainError("Invalid email format", "INVALID_EMAIL"));
    }
    if (!props.passwordHash || props.passwordHash.trim().length === 0) {
      return err(
        new DomainError("Password hash cannot be empty", "EMPTY_PASSWORD_HASH"),
      );
    }
    return ok(new User(props));
  }

  get id(): string {
    return this.props.id;
  }

  get email(): string {
    return this.props.email;
  }

  get passwordHash(): string {
    return this.props.passwordHash;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }
}
