/** Rules that keep aggregate figures from describing one person. */
export const PrivacyRules = {
  /**
   * A rate or average over fewer people than this would effectively be one person's own result, so it is withheld
   * and only the head count is shown.
   */
  MinGroupSize: 3,
  canShowRate: (groupSize: number) => groupSize >= 3,
}
