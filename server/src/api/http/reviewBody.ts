import { ReviewDecision } from '../../domain/enums.js'
import type { ReviewCommand } from '../../application/common/moderation.js'
import type { JsonReader } from './binding.js'

/** Reads the shared { decision, note } review body. */
export const readReview = (id: number, b: JsonReader): ReviewCommand => ({ id, decision: b.enum('decision', ReviewDecision)!, note: b.str('note') })
