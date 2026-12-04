import { dateOnly } from '../../../shared/dates.js'
import type { AppContext } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'
import type { CalendarEntryDto } from './calendarDtos.js'
import { readCalendarEntries } from './calendarEntryReader.js'

const validate = validator<{ year: number }>((r) => r.rule('Year', (x) => x.year).inclusiveBetween(2000, 2100))

/** The signed-in user's year: the Unit events meant for them plus their own dates. */
export async function getMyCalendar(ctx: AppContext, year: number): Promise<CalendarEntryDto[]> {
  await validate({ year })
  return readCalendarEntries(ctx, dateOnly(year, 1, 1), dateOnly(year, 12, 31))
}
