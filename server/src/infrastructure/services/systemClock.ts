import type { Clock } from '../../application/common/interfaces.js'

export const systemClock: Clock = { utcNow: () => new Date() }
