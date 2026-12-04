/** Escapes text so it matches literally inside a regular expression (valid with or without the "u" flag). */
export function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\/]/g, '\$&')
}
