/** Thrown when an action would break one of the domain's rules. The API answers 400 with the message. */
export class DomainRuleError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'DomainRuleError'
  }
}
