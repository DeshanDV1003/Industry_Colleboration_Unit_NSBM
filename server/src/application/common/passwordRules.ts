import type { RuleChain } from './validation.js'

/** The password policy (8+ characters with a digit), checked before the identity service so the message is friendly. */
export const PasswordRules = {
  MinLength: 8,
  apply<T>(chain: RuleChain<T, string | null>): RuleChain<T, string | null> {
    return chain
      .notEmpty().withMessage('Enter a password.')
      .minimumLength(8).withMessage('Use at least 8 characters.')
      .must((v) => v == null || /[0-9]/.test(v)).withMessage('Include at least one number.')
      .maximumLength(100)
  },
}
