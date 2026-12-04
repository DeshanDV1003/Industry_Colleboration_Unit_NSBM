import { escapeRegex } from './regexText.js'

/**
 * Decides whether text mentions a catalogue skill. Skill names like "Git & version control" or
 * "Data structures & algorithms" are split into alternatives, so "git" or "algorithms" also count.
 */
export const CvKeywordRules = {
  mentions(text: string, skillName: string): boolean {
    return aliases(skillName).some((alias) => new RegExp(`(?<![\\p{L}\\p{N}_#+])${escapeRegex(alias)}(?![\\p{L}\\p{N}_#+])`, 'iu').test(text))
  },
}

function aliases(skillName: string): string[] {
  const parts = skillName.split(/[&()/]/).map((p) => p.trim()).filter((p) => p.length > 0)
  const seen = new Set<string>()
  const result: string[] = []
  for (const alias of [skillName, ...parts]) {
    if (alias.length < 2 || seen.has(alias.toLowerCase())) continue
    seen.add(alias.toLowerCase())
    result.push(alias)
  }
  return result
}
