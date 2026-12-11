/**
 * Cache keys, in one place so invalidation matches what was stored. Keys under "public:" hold figures built from
 * platform activity and are cleared after every change; "catalogue:" keys hold reference data.
 */
export const PublicCacheKeys = {
  showcase: 'public:showcase',
  careerPaths: 'catalogue:career-paths',
} as const

export const ActivityCachePrefix = 'public:'
