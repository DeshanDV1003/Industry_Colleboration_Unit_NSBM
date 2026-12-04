/** Application errors. The API turns each into an RFC 7807 problem response with a fixed status and title. */

export interface FieldFailure {
  field: string
  message: string
}

/** One or more request fields broke a rule. Answered 400 with every message, grouped by field. */
export class ValidationError extends Error {
  readonly errors: Record<string, string[]>
  constructor(failures: readonly FieldFailure[]) {
    super('One or more validation errors occurred.')
    this.name = 'ValidationError'
    const errors: Record<string, string[]> = {}
    for (const f of failures) {
      const list = (errors[f.field] ??= [])
      if (!list.includes(f.message)) list.push(f.message)
    }
    this.errors = errors
  }
  static of(field: string, message: string): ValidationError {
    return new ValidationError([{ field, message }])
  }
}

/** The request body or query could not be read as the expected types (the former model-binding errors). */
export class BindingError extends Error {
  constructor(readonly errors: Record<string, string[]>) {
    super('One or more validation errors occurred.')
    this.name = 'BindingError'
  }
}

/** A well-formed request that breaks a business rule. */
export class BusinessRuleError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'BusinessRuleError'
  }
}

/** The AI service is not configured or could not answer. Answered 503 so the student can retry. */
export class AiServiceUnavailableError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options)
    this.name = 'AiServiceUnavailableError'
  }
}

export class AuthenticationFailedError extends Error {
  constructor(message = 'Invalid email or password.') {
    super(message)
    this.name = 'AuthenticationFailedError'
  }
}

export class ForbiddenError extends Error {
  constructor(message = 'You do not have permission to perform this action.') {
    super(message)
    this.name = 'ForbiddenError'
  }
}

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'NotFoundError'
  }
  static for(entity: string, key: unknown): NotFoundError {
    return new NotFoundError(`${entity} '${String(key)}' was not found.`)
  }
}
