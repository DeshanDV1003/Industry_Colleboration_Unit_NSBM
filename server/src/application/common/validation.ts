import type { EnumDefinition } from '../../domain/enums.js'
import { formatDateOnly } from '../../shared/dates.js'
import { ValidationError, type FieldFailure } from './errors.js'

/**
 * Request validation in the style the former API used (FluentValidation), so field keys and messages stay the
 * same for the web app: keys are PascalCase property paths ("Title", "Booking.Programme", "Checks[0].Pattern"),
 * and the default messages read "'Cover Note' must not be empty.". Every rule in a chain runs, so a field can
 * report several problems at once. Rules other than notEmpty/notNull/must skip null values.
 */

type Awaitable<T> = T | Promise<T>
type Predicate<T> = (root: T) => boolean
type Message<V> = string | ((value: V) => string)

interface Step<T, V> {
  /** Returns true when the value passes. */
  check: (value: V, root: T) => Awaitable<boolean>
  message: Message<V>
  conditions: Predicate<T>[]
}

/** "CareerPathId" → "Career Path Id", as FluentValidation names properties in messages. */
export function displayNameOf(field: string): string {
  const last = field.replace(/\[\d+\]$/, '').split('.').at(-1) ?? field
  return last.replace(/(?<!^)([A-Z])/g, ' $1')
}

const isBlank = (value: unknown): boolean => {
  if (value === null || value === undefined) return true
  if (typeof value === 'string') return value.trim().length === 0
  if (Array.isArray(value)) return value.length === 0
  if (typeof value === 'number') return value === 0
  if (typeof value === 'boolean') return value === false
  return false
}

const formatValue = (value: unknown): string => (value instanceof Date ? formatDateOnly(value) : String(value))

export class RuleChain<T, V> {
  private readonly steps: Step<T, V>[] = []
  private display: string

  constructor(readonly field: string, private readonly get: (root: T) => V) {
    this.display = displayNameOf(field)
  }

  private add(check: Step<T, V>['check'], message: Message<V>): this {
    this.steps.push({ check, message, conditions: [] })
    return this
  }

  /** Changes the name used in default messages. */
  withName(display: string): this {
    this.display = display
    return this
  }

  notNull(): this {
    return this.add((v) => v !== null && v !== undefined, () => `'${this.display}' must not be empty.`)
  }

  notEmpty(): this {
    return this.add((v) => !isBlank(v), () => `'${this.display}' must not be empty.`)
  }

  empty(): this {
    return this.add((v) => isBlank(v), () => `'${this.display}' must be empty.`)
  }

  maximumLength(max: number): this {
    return this.add((v) => v == null || String(v).length <= max,
      (v) => `The length of '${this.display}' must be ${max} characters or fewer. You entered ${String(v).length} characters.`)
  }

  minimumLength(min: number): this {
    return this.add((v) => v == null || String(v).length >= min,
      (v) => `The length of '${this.display}' must be at least ${min} characters. You entered ${String(v).length} characters.`)
  }

  length(min: number, max: number): this {
    return this.add((v) => v == null || (String(v).length >= min && String(v).length <= max),
      (v) => `'${this.display}' must be between ${min} and ${max} characters. You entered ${String(v).length} characters.`)
  }

  greaterThan(limit: number | ((root: T) => number | Date | null)): this {
    return this.compare(limit, (a, b) => a > b, 'greater than')
  }

  greaterThanOrEqualTo(limit: number | Date | ((root: T) => number | Date | null)): this {
    return this.compare(limit, (a, b) => a >= b, 'greater than or equal to')
  }

  lessThan(limit: number | ((root: T) => number | Date | null)): this {
    return this.compare(limit, (a, b) => a < b, 'less than')
  }

  lessThanOrEqualTo(limit: number | Date | ((root: T) => number | Date | null)): this {
    return this.compare(limit, (a, b) => a <= b, 'less than or equal to')
  }

  inclusiveBetween(from: number, to: number): this {
    return this.add((v) => v == null || (Number(v) >= from && Number(v) <= to),
      (v) => `'${this.display}' must be between ${from} and ${to}. You entered ${String(v)}.`)
  }

  emailAddress(): this {
    // FluentValidation's default check: one "@" that is neither first nor last.
    return this.add((v) => v == null || /^[^@]+@[^@]+$/.test(String(v)), () => `'${this.display}' is not a valid email address.`)
  }

  matches(pattern: RegExp): this {
    return this.add((v) => v == null || pattern.test(String(v)), () => `'${this.display}' is not in the correct format.`)
  }

  isInEnum(definition: EnumDefinition<string>): this {
    return this.add((v) => v == null || (typeof v === 'string' && definition.values.includes(v)),
      (v) => `'${this.display}' has a range of values which does not include '${String(v)}'.`)
  }

  equal(expected: unknown): this {
    return this.add((v) => v === expected, () => `'${this.display}' must be equal to '${String(expected)}'.`)
  }

  must(predicate: (value: V, root: T) => boolean): this {
    return this.add(predicate, () => `The specified condition was not met for '${this.display}'.`)
  }

  mustAsync(predicate: (value: V, root: T) => Promise<boolean>): this {
    return this.add(predicate, () => `The specified condition was not met for '${this.display}'.`)
  }

  /** Replaces the message of the rule just added. */
  withMessage(message: Message<V>): this {
    const last = this.steps.at(-1)
    if (last) last.message = message
    return this
  }

  /** Applies to every rule added so far in this chain. */
  when(predicate: Predicate<T>): this {
    for (const step of this.steps) step.conditions.push(predicate)
    return this
  }

  unless(predicate: Predicate<T>): this {
    return this.when((root) => !predicate(root))
  }

  private compare(limit: number | Date | ((root: T) => number | Date | null), test: (a: number, b: number) => boolean, words: string): this {
    const resolve = (root: T) => (typeof limit === 'function' ? limit(root) : limit)
    let shown: unknown = null
    return this.add((v, root) => {
      const bound = resolve(root)
      shown = bound
      if (v == null || bound == null) return true
      const a = v instanceof Date ? v.getTime() : Number(v)
      const b = bound instanceof Date ? bound.getTime() : Number(bound)
      return test(a, b)
    }, () => `'${this.display}' must be ${words} '${formatValue(shown)}'.`)
  }

  /** @internal */
  async run(root: T, prefix: string, failures: FieldFailure[]): Promise<void> {
    const value = this.get(root)
    for (const step of this.steps) {
      if (!step.conditions.every((c) => c(root))) continue
      if (await step.check(value, root)) continue
      failures.push({ field: prefix + this.field, message: typeof step.message === 'function' ? step.message(value) : step.message })
    }
  }
}

type Runner<T> = (root: T, prefix: string, failures: FieldFailure[]) => Promise<void>

/** The rules for one request type. */
export class RuleSet<T> {
  private readonly runners: Runner<T>[] = []

  /** Rules for one property. */
  rule<V>(field: string, get: (root: T) => V): RuleChain<T, V> {
    const chain = new RuleChain<T, V>(field, get)
    this.runners.push((root, prefix, failures) => chain.run(root, prefix, failures))
    return chain
  }

  /** The same rules for every value of a list ("SkillIds[0]", "SkillIds[1]", ...). */
  ruleForEach<V>(field: string, get: (root: T) => readonly V[] | null | undefined, define: (chain: RuleChain<V, V>) => void): void {
    this.runners.push(async (root, prefix, failures) => {
      const items = get(root) ?? []
      for (let i = 0; i < items.length; i++) {
        const chain = new RuleChain<V, V>(`${field}[${i}]`, (x) => x).withName(displayNameOf(field))
        define(chain)
        await chain.run(items[i], prefix, failures)
      }
    })
  }

  /** A validator for every object of a list ("Checks[0].Pattern"). */
  forEach<V>(field: string, get: (root: T) => readonly V[] | null | undefined, define: (rules: RuleSet<V>) => void): void {
    const child = new RuleSet<V>()
    define(child)
    this.runners.push(async (root, prefix, failures) => {
      const items = get(root) ?? []
      for (let i = 0; i < items.length; i++) {
        if (items[i] == null) continue
        await child.runAll(items[i], `${prefix}${field}[${i}].`, failures)
      }
    })
  }

  /** A nested object's validator ("Booking.Programme"). A missing object is skipped. */
  child<V>(field: string, get: (root: T) => V | null | undefined, define: (rules: RuleSet<V>) => void): void {
    const child = new RuleSet<V>()
    define(child)
    this.runners.push(async (root, prefix, failures) => {
      const value = get(root)
      if (value == null) return
      await child.runAll(value, `${prefix}${field}.`, failures)
    })
  }

  /** A nested object's validator whose rules depend on the parent (e.g. a profile validated for the chosen role). */
  childBy<V>(field: string, get: (root: T) => V | null | undefined, define: (root: T) => (rules: RuleSet<V>) => void): void {
    this.runners.push(async (root, prefix, failures) => {
      const value = get(root)
      if (value == null) return
      const child = new RuleSet<V>()
      define(root)(child)
      await child.runAll(value, `${prefix}${field}.`, failures)
    })
  }

  /** Rules that only apply when the condition holds. */
  when(predicate: Predicate<T>, define: (rules: RuleSet<T>) => void): void {
    const inner = new RuleSet<T>()
    define(inner)
    this.runners.push(async (root, prefix, failures) => {
      if (predicate(root)) await inner.runAll(root, prefix, failures)
    })
  }

  /** A rule that needs more than one field, or the database. Call fail(field, message) for each problem. */
  custom(check: (root: T, fail: (field: string, message: string) => void) => Awaitable<void>): void {
    this.runners.push(async (root, prefix, failures) => {
      await check(root, (field, message) => failures.push({ field: prefix + field, message }))
    })
  }

  /** @internal */
  async runAll(root: T, prefix: string, failures: FieldFailure[]): Promise<void> {
    for (const runner of this.runners) await runner(root, prefix, failures)
  }
}

export type Validator<T> = (request: T) => Promise<void>

/** Builds a validator that throws ValidationError with every failure. */
export function validator<T>(define: (rules: RuleSet<T>) => void): Validator<T> {
  const rules = new RuleSet<T>()
  define(rules)
  return async (request: T) => {
    const failures: FieldFailure[] = []
    await rules.runAll(request, '', failures)
    if (failures.length > 0) throw new ValidationError(failures)
  }
}

/** Reusable definition of a nested object's rules, for RuleSet.child and RuleSet.forEach. */
export type RulesFor<T> = (rules: RuleSet<T>) => void
