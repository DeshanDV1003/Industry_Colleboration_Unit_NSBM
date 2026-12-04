import type { Db } from '../../application/common/interfaces.js'
import { addDays, dateOnlyOf, parseTimeOnly, timeOnly } from '../../shared/dates.js'
import data from './data/venueData.json' with { type: 'json' }
import { must } from './seedContext.js'

/** The halls, and four weeks of sample lecture allocations plus a hall for the next approved event. */
export async function seedVenues(db: Db): Promise<void> {
  const existing = new Set((await db.venue.findMany({ select: { code: true } })).map((v) => v.code))
  const missing = data.venues.filter((v) => !existing.has(v.code))
  if (missing.length > 0) await db.venue.createMany({ data: missing })
  await seedBookings(db)
}

async function seedBookings(db: Db): Promise<void> {
  if (await db.venueBooking.count() > 0) return
  const registrar = await db.registrar.findFirst({ orderBy: { id: 'asc' }, select: { firstName: true, lastName: true } })
  if (!registrar) return
  const bookedByName = `${registrar.firstName} ${registrar.lastName}`
  const venues = new Map((await db.venue.findMany({ select: { id: true, code: true } })).map((v) => [v.code, v.id]))
  const today = dateOnlyOf(new Date())
  const daysToMonday = (1 - today.getUTCDay() + 7) % 7
  const nextMonday = addDays(today, daysToMonday === 0 ? 7 : daysToMonday)

  for (const lecture of data.lectures) {
    const cohortSize = await db.student.count({ where: { programme: lecture.programme, academicYear: lecture.academicYear } })
    if (cohortSize === 0) continue
    await db.venueBooking.createMany({
      data: Array.from({ length: data.lectureWeeks }, (_, week) => ({
        venueId: must(venues, lecture.venueCode), purpose: 'Lecture', title: lecture.title, date: addDays(nextMonday, lecture.dayOffset + 7 * week),
        startTime: parseTimeOnly(lecture.start)!, endTime: parseTimeOnly(lecture.end)!, programme: lecture.programme, academicYear: lecture.academicYear,
        attendees: cohortSize, bookedByName,
      })),
    })
  }

  const nextEvent = await db.industryEvent.findFirst({ where: { status: 'Approved', startDate: { gte: today } }, orderBy: [{ startDate: 'asc' }, { id: 'asc' }] })
  if (nextEvent) {
    await db.venueBooking.create({
      data: {
        venueId: must(venues, data.mainEventHall), purpose: 'IndustryEvent', title: nextEvent.title, date: nextEvent.startDate,
        startTime: timeOnly(9), endTime: timeOnly(13), industryEventId: nextEvent.id, attendees: nextEvent.capacity, bookedByName,
      },
    })
  }
}
