import type { EnumDefinition } from '../../domain/enums.js'
import { BindingError } from '../../application/common/errors.js'
import { parseDateOnly, parseTimeOnly } from '../../shared/dates.js'

/**
 * Reads a JSON request body into a typed command, the way the former API's model binding did: property names
 * match case-insensitively, a missing value becomes its default (null, 0, false, empty list), and a value of the
 * wrong type is a 400 on "$.property". Enum values are names (any case) or their numbers; an unknown number is kept
 * so the validator can report it.
 */
export class JsonReader {
  private readonly errors: Record<string, string[]>

  constructor(private readonly raw: unknown, private readonly path = '$', errors?: Record<string, string[]>) {
    this.errors = errors ?? {}
  }

  static body(raw: unknown): JsonReader {
    if (raw === undefined || raw === null || typeof raw !== 'object' || Array.isArray(raw))
      throw new BindingError({ '': ['A non-empty request body is required.'] })
    return new JsonReader(raw)
  }

  private value(name: string): unknown {
    if (this.raw === null || typeof this.raw !== 'object') return undefined
    const record = this.raw as Record<string, unknown>
    if (name in record) return record[name]
    const key = Object.keys(record).find((k) => k.toLowerCase() === name.toLowerCase())
    return key === undefined ? undefined : record[key]
  }

  private fail(name: string, type: string): void {
    const key = `${this.path}.${name}`
    ;(this.errors[key] ??= []).push(`The JSON value could not be converted to ${type}. Path: ${key}.`)
  }

  /** A string, or null when missing. */
  str(name: string): string | null {
    const v = this.value(name)
    if (v === undefined || v === null) return null
    if (typeof v !== 'string') {
      this.fail(name, 'System.String')
      return null
    }
    return v
  }

  int(name: string): number {
    return this.optInt(name, 'System.Int32') ?? 0
  }

  optInt(name: string, type = 'System.Nullable`1[System.Int32]'): number | null {
    const v = this.value(name)
    if (v === undefined || v === null) {
      if (v === null && type === 'System.Int32') this.fail(name, type)
      return null
    }
    if (typeof v !== 'number' || !Number.isInteger(v) || Math.abs(v) > 2_147_483_647) {
      this.fail(name, type)
      return null
    }
    return v
  }

  bool(name: string): boolean {
    return this.optBool(name) ?? false
  }

  optBool(name: string): boolean | null {
    const v = this.value(name)
    if (v === undefined || v === null) return null
    if (typeof v !== 'boolean') {
      this.fail(name, 'System.Boolean')
      return null
    }
    return v
  }

  /** An enum name; an unknown number comes back as a string of that number so validation reports it. */
  enum<T extends string>(name: string, definition: EnumDefinition<T>): T | null {
    const v = this.value(name)
    if (v === undefined || v === null) return null
    const parsed = definition.parse(v)
    if (parsed) return parsed
    if (typeof v === 'number' && Number.isInteger(v)) return String(v) as T
    this.fail(name, definition.name)
    return null
  }

  /** A date-only value ("yyyy-MM-dd"). */
  date(name: string): Date | null {
    const v = this.value(name)
    if (v === undefined || v === null) return null
    const parsed = typeof v === 'string' ? parseDateOnly(v) : undefined
    if (!parsed) this.fail(name, 'System.DateOnly')
    return parsed ?? null
  }

  /** A time-only value ("HH:mm" or "HH:mm:ss"). */
  time(name: string): Date | null {
    const v = this.value(name)
    if (v === undefined || v === null) return null
    const parsed = typeof v === 'string' ? parseTimeOnly(v) : undefined
    if (!parsed) this.fail(name, 'System.TimeOnly')
    return parsed ?? null
  }

  /** A list of integers (missing → empty). */
  ints(name: string): number[] {
    return this.list(name, (item, i) => {
      if (typeof item === 'number' && Number.isInteger(item)) return item
      this.fail(`${name}[${i}]`, 'System.Int32')
      return 0
    })
  }

  strings(name: string): string[] {
    return this.list(name, (item, i) => {
      if (typeof item === 'string') return item
      this.fail(`${name}[${i}]`, 'System.String')
      return ''
    })
  }

  /** A list of objects, each read with its own reader. */
  objects<T>(name: string, read: (item: JsonReader) => T): T[] {
    return this.list(name, (item, i) => read(new JsonReader(item ?? {}, `${this.path}.${name}[${i}]`, this.errors)))
  }

  /** A nested object, or null when missing. */
  object<T>(name: string, read: (item: JsonReader) => T): T | null {
    const v = this.value(name)
    if (v === undefined || v === null) return null
    if (typeof v !== 'object' || Array.isArray(v)) {
      this.fail(name, 'Object')
      return null
    }
    return read(new JsonReader(v, `${this.path}.${name}`, this.errors))
  }

  private list<T>(name: string, map: (item: unknown, index: number) => T): T[] {
    const v = this.value(name)
    if (v === undefined || v === null) return []
    if (!Array.isArray(v)) {
      this.fail(name, 'List')
      return []
    }
    return v.map(map)
  }

  /** Throws a 400 when any value had the wrong type. Call after reading every property. */
  done<T>(result: T): T {
    if (Object.keys(this.errors).length > 0) throw new BindingError(this.errors)
    return result
  }
}

/** Query-string values. Missing values are null; a value that does not parse is a 400 on that name. */
export class QueryReader {
  private readonly errors: Record<string, string[]> = {}

  constructor(private readonly query: Record<string, unknown>) {}

  private raw(name: string): string | undefined {
    const key = Object.keys(this.query ?? {}).find((k) => k.toLowerCase() === name.toLowerCase())
    const v = key === undefined ? undefined : this.query[key]
    const s = Array.isArray(v) ? v[0] : v
    return s === undefined || s === null || s === '' ? undefined : String(s)
  }

  private fail(name: string): void {
    ;(this.errors[name] ??= []).push(`The value '${this.raw(name)}' is not valid.`)
  }

  str(name: string): string | null {
    return this.raw(name) ?? null
  }

  int(name: string): number | null {
    const s = this.raw(name)
    if (s === undefined) return null
    if (!/^-?\d+$/.test(s.trim())) {
      this.fail(name)
      return null
    }
    return Number(s)
  }

  bool(name: string): boolean | null {
    const s = this.raw(name)
    if (s === undefined) return null
    if (!/^(true|false)$/i.test(s)) {
      this.fail(name)
      return null
    }
    return s.toLowerCase() === 'true'
  }

  date(name: string): Date | null {
    const s = this.raw(name)
    if (s === undefined) return null
    const d = parseDateOnly(s)
    if (!d) this.fail(name)
    return d ?? null
  }

  enum<T extends string>(name: string, definition: EnumDefinition<T>): T | null {
    const s = this.raw(name)
    if (s === undefined) return null
    const parsed = definition.parse(s)
    if (!parsed) this.fail(name)
    return parsed ?? null
  }

  done<T>(result: T): T {
    if (Object.keys(this.errors).length > 0) throw new BindingError(this.errors)
    return result
  }
}

/** A route id such as /tasks/{id:int}. A non-number does not match the route, so it answers 404. */
export function routeInt(params: unknown, name = 'id'): number | null {
  const v = (params as Record<string, string>)[name]
  return /^-?\d+$/.test(v ?? '') ? Number(v) : null
}

/** Route segment that only matches whole numbers, like ASP.NET's {id:int}: "/tasks/:id" → "/tasks/:id(^\d+$)". */
export const int = (name = 'id') => `:${name}(${String.raw`^\d+$`})`

/** The value of an int route segment. */
export function idOf(params: unknown, name = 'id'): number {
  return Number((params as Record<string, string>)[name])
}
