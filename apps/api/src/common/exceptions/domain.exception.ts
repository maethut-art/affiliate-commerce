export type DomainErrorKind = 'not_found' | 'forbidden' | 'conflict' | 'rule' | 'unauthenticated';

/** Business errors thrown by services. Framework-free; mapped to HTTP status by DomainExceptionFilter. */
export abstract class DomainError extends Error {
  abstract readonly kind: DomainErrorKind;
  constructor(
    message: string,
    readonly code: string = 'error',
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class NotFoundError extends DomainError {
  readonly kind = 'not_found' as const;
}
export class ForbiddenError extends DomainError {
  readonly kind = 'forbidden' as const;
}
export class ConflictError extends DomainError {
  readonly kind = 'conflict' as const;
}
/** A business rule was violated (invalid transition, invalid amount, ...). */
export class RuleViolation extends DomainError {
  readonly kind = 'rule' as const;
}
export class UnauthenticatedError extends DomainError {
  readonly kind = 'unauthenticated' as const;
}
