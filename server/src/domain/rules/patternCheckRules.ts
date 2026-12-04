import vm from 'node:vm'

const TimeoutMs = 200
const sandbox = vm.createContext({ pattern: null as RegExp | null, text: '' })
const matchScript = new vm.Script('pattern.test(text)')

/**
 * Evaluates task pattern checks against submitted text. Patterns run with a strict timeout so a badly written
 * expression can never stall the server. Nothing is ever executed; this only reads text.
 */
export const PatternCheckRules = {
  isValidPattern(pattern: string | null | undefined): boolean {
    if (!pattern || pattern.trim().length === 0) return false
    return compile(pattern) !== undefined
  },
  /** True when the check passes: the pattern is found (or absent, when shouldMatch is false). */
  passes(code: string, pattern: string, shouldMatch: boolean): boolean {
    const regex = compile(pattern)
    if (!regex) return false
    try {
      sandbox.pattern = regex
      sandbox.text = code
      return (matchScript.runInContext(sandbox, { timeout: TimeoutMs }) as boolean) === shouldMatch
    } catch {
      return false
    } finally {
      sandbox.pattern = null
      sandbox.text = ''
    }
  },
}

/**
 * Translates the .NET-only constructs task patterns may use into JavaScript ones, keeping .NET's meaning:
 * \A and \z anchor the whole text (not a line, since checks run in multiline mode), \Z also allows a final
 * newline, and inline options such as (?i) become scoped modifier groups (?i:...).
 */
export function toJavaScriptPattern(pattern: string): string {
  let out = ''
  const closers: number[] = [] // per open group: how many modifier groups to close with it
  let pendingTopLevel = 0
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i]
    if (c === '\\') {
      const next = pattern[i + 1]
      if (next === 'A') out += String.raw`(?<![\s\S])`
      else if (next === 'z') out += String.raw`(?![\s\S])`
      else if (next === 'Z') out += String.raw`(?=\n?(?![\s\S]))`
      else out += c + (next ?? '')
      i++
      continue
    }
    if (c === '[') {
      // Copy a character class untouched.
      let j = i + 1
      if (pattern[j] === '^') j++
      if (pattern[j] === ']') j++
      while (j < pattern.length && pattern[j] !== ']') j += pattern[j] === '\\' ? 2 : 1
      out += pattern.slice(i, j + 1)
      i = j
      continue
    }
    const inline = c === '(' ? /^\(\?([imsx]+)(?:-([imsx]+))?\)/.exec(pattern.slice(i)) : null
    if (inline) {
      const on = inline[1].replace(/x/g, '')
      const off = (inline[2] ?? '').replace(/x/g, '')
      if (on || off) {
        out += `(?${on}${off ? '-' + off : ''}:`
        if (closers.length === 0) pendingTopLevel++
        else closers[closers.length - 1]++
      }
      i += inline[0].length - 1
      continue
    }
    if (c === '(') { closers.push(0); out += c; continue }
    if (c === ')') { out += ')'.repeat(closers.pop() ?? 0) + c; continue }
    if (c === '|' ) {
      // An option set inside an alternative applies only up to the "|".
      if (closers.length === 0) { out += ')'.repeat(pendingTopLevel); pendingTopLevel = 0 }
      else { out += ')'.repeat(closers[closers.length - 1]); closers[closers.length - 1] = 0 }
      out += c
      continue
    }
    out += c
  }
  return out + ')'.repeat(pendingTopLevel)
}

function compile(pattern: string): RegExp | undefined {
  const source = toJavaScriptPattern(pattern)
  try {
    return new RegExp(source, 'mu')
  } catch {
    try {
      return new RegExp(source, 'm')
    } catch {
      return undefined
    }
  }
}
