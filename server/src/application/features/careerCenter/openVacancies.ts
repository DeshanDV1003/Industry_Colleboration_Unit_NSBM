import type { Prisma } from '@prisma/client'
import { dateOnlyOf } from '../../../shared/dates.js'
import type { Clock } from '../../common/interfaces.js'

/** Approved vacancies whose closing date has not passed — the only ones students can see or apply to. */
export const openVacancies = (clock: Clock): Prisma.VacancyWhereInput => ({ status: 'Approved', closingDate: { gte: dateOnlyOf(clock.utcNow()) } })
