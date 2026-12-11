import { addDays, dateOnlyOf, formatDateOnly } from '../../../shared/dates.js'
import { compareText } from '../../../shared/text.js'
import type { AppContext, Db } from '../../common/interfaces.js'
import { PublicCacheKeys } from '../../common/cacheKeys.js'
import type { ShowcaseDto, ShowcaseEventDto, ShowcaseProfileDto } from './showcaseDtos.js'

const InternshipsShown = 6
const EventsShown = 6
const EventWindowDays = 120
const ProfilesShown = 6

/**
 * Everything the public homepage shows, built from live platform data. Only approved partner content, public
 * ("Everyone") Unit events, aggregate counts, and profile cards students chose to share.
 */
export async function getShowcase(ctx: AppContext): Promise<ShowcaseDto> {
  // The busiest public page: built at most once a minute (and again after any change on the platform).
  return ctx.cache.getOrSet(PublicCacheKeys.showcase, 60, () => buildShowcase(ctx))
}

async function buildShowcase(ctx: AppContext): Promise<ShowcaseDto> {
  const db = ctx.db
  const today = dateOnlyOf(ctx.clock.utcNow())
  const openWhere = { status: 'Approved', closingDate: { gte: today } }
  const companies = await db.company.findMany({
    select: {
      name: true,
      _count: {
        select: {
          industryTasks: { where: { status: "Approved" } }, vacancies: { where: openWhere }, industryEvents: { where: { status: "Approved" } },
        },
      },
    },
  })
  const partners = companies
    .map((c) => ({ name: c.name, tasks: c._count.industryTasks, internships: c._count.vacancies, events: c._count.industryEvents }))
    .filter((p) => p.tasks + p.internships + p.events > 0)
    .sort((a, b) => compareText(a.name, b.name))
  const internships = await db.vacancy.findMany({
    where: openWhere, orderBy: { closingDate: 'asc' }, take: InternshipsShown,
    include: { company: { select: { name: true } }, careerPath: { select: { name: true } } },
  })
  const careerPaths = await db.careerPath.findMany({ orderBy: { sortOrder: 'asc' }, include: { _count: { select: { skills: true } } } })
  return {
    stats: {
      partnerCompanies: partners.length,
      openInternships: await db.vacancy.count({ where: openWhere }),
      industryTasks: await db.industryTask.count({ where: { status: 'Approved' } }),
      studentsOnCareerPaths: await db.student.count({ where: { careerPathId: { not: null } } }),
      certificatesIssued: await db.eventRegistration.count({ where: { certificateCode: { not: null } } }),
      badgesAwarded: await db.skillBadge.count({ where: { status: 'Approved' } }),
    },
    careerPaths: careerPaths.map((p) => ({ slug: p.slug, name: p.name, tagline: p.tagline, skillCount: p._count.skills })),
    partners,
    internships: internships.map((v) => ({
      title: v.title, companyName: v.company.name, careerPathName: v.careerPath.name, workMode: v.workMode, location: v.location, closingDate: formatDateOnly(v.closingDate),
    })),
    upcomingEvents: await upcomingEvents(db, today),
    featuredProfiles: await featuredProfiles(db),
  }
}

async function upcomingEvents(db: Db, today: Date): Promise<ShowcaseEventDto[]> {
  const until = addDays(today, EventWindowDays)
  const unit = await db.calendarEvent.findMany({ where: { audience: 'Everyone', endDate: { gte: today }, startDate: { lte: until } } })
  const partner = await db.industryEvent.findMany({
    where: { status: 'Approved', endDate: { gte: today }, startDate: { lte: until } }, include: { company: { select: { name: true } } },
  })
  return [
    ...unit.map((e) => ({ title: e.title, kind: e.type, host: null, startDate: formatDateOnly(e.startDate), endDate: formatDateOnly(e.endDate), location: e.location })),
    ...partner.map((e) => ({ title: e.title, kind: e.format, host: e.company.name, startDate: formatDateOnly(e.startDate), endDate: formatDateOnly(e.endDate), location: e.location as string | null })),
  ].sort((a, b) => a.startDate.localeCompare(b.startDate)).slice(0, EventsShown)
}

/** Only students who turned on their public profile card, most badges first. */
async function featuredProfiles(db: Db): Promise<ShowcaseProfileDto[]> {
  const rows = await db.student.findMany({
    where: { shareProfileCard: true, profileCardSlug: { not: null } },
    include: { careerPath: { select: { name: true } }, skillBadges: { where: { status: 'Approved' }, select: { skill: { select: { name: true } } } } },
  })
  return rows
    .sort((a, b) => b.skillBadges.length - a.skillBadges.length || compareText(a.lastName, b.lastName))
    .slice(0, ProfilesShown)
    .map((r) => ({
      fullName: `${r.firstName} ${r.lastName}`, programme: r.programme, careerPathName: r.careerPath?.name ?? null,
      badges: r.skillBadges.map((b) => b.skill.name), cardSlug: r.profileCardSlug!,
    }))
}
