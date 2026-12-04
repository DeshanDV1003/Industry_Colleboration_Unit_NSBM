/** Culture-aware ordering of names, as the former API sorted text (case-insensitive first, then by case). */
export const compareText = (a: string, b: string) => a.localeCompare(b, 'en', { sensitivity: 'variant' })

/** Sorts by a text key without changing the input. */
export const sortByText = <T>(items: readonly T[], key: (item: T) => string): T[] => [...items].sort((a, b) => compareText(key(a), key(b)))
