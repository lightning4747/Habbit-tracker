export class DomainError extends Error {
  constructor(message: string, public readonly code: string = 'DOMAIN_ERROR') {
    super(message);
    this.name = 'DomainError';
  }
}

export type Result<T, E extends Error = DomainError> =
  | { isOk: true; value: T }
  | { isOk: false; error: E };

export const ok = <T>(value: T): Result<T, never> => ({
  isOk: true,
  value,
});

export const err = <E extends Error>(error: E): Result<never, E> => ({
  isOk: false,
  error,
});
