import { describe, expect, it } from 'vitest'
import { toJson } from '../../src/api/http/json.js'

describe('timestamps on the wire', () => {
  it('times are written as utc', () => expect(toJson(new Date(Date.UTC(2026, 10, 25, 9, 30)))).toBe('"2026-11-25T09:30:00Z"'))
  it('fractions of a second are kept', () => expect(toJson(new Date(Date.UTC(2026, 10, 25, 9, 30, 0, 250)))).toBe('"2026-11-25T09:30:00.25Z"'))
  it('nested values are formatted too', () => expect(toJson({ at: [new Date(Date.UTC(2026, 0, 1))] })).toBe('{"at":["2026-01-01T00:00:00Z"]}'))
})
