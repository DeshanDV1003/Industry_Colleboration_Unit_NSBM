import { expect, it } from 'vitest'
import { PrivacyRules } from '../../src/domain/rules/privacyRules.js'

it.each([[0, false], [1, false], [2, false], [3, true], [40, true]])('rates need at least three people (%i)', (size, shown) => {
  expect(PrivacyRules.canShowRate(size)).toBe(shown)
})
