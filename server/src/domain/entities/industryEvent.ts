import { DomainRuleError } from '../domainRuleError.js'
import { ShareCodeRules } from '../rules/shareCodeRules.js'
import { dateOnlyOf } from '../../shared/dates.js'

/** The parts of a partner event its registration and team rules need. */
export interface EventFacts {
  status: string
  startDate: Date
  endDate: Date
  capacity: number
  registrationClosesOn: Date
  minTeamSize: number | null
  maxTeamSize: number | null
}

export interface RegistrationFacts {
  id: number
  studentId: number
  registeredAt: Date
  teamId: number | null
}

export interface TeamFacts {
  id: number
  name: string
  joinCode: string
  captainStudentId: number
}

/** What leaving a team changes: the team to delete when it became empty, or the new captain. */
export interface TeamExit {
  teamId: number | null
  deleteTeam: boolean
  newCaptainStudentId: number | null
}

/**
 * A tech talk, workshop, challenge or hackathon hosted by a partner company. Students see it after the Unit
 * approves it. These functions own the registration and team rules; pass the event's loaded registrations and teams.
 */
export const IndustryEventRules = {
  isTeamEvent: (event: EventFacts) => event.maxTeamSize !== null,
  acceptsRegistrations: (event: EventFacts, today: Date) =>
    event.status === 'Approved' && today.getTime() <= event.registrationClosesOn.getTime(),
  hasStarted: (event: EventFacts, today: Date) => today.getTime() >= event.startDate.getTime(),
  hasEnded: (event: EventFacts, today: Date) => today.getTime() > event.endDate.getTime(),
  isFull: (event: EventFacts, registrations: readonly RegistrationFacts[]) => registrations.length >= event.capacity,
  memberCount: (registrations: readonly RegistrationFacts[], teamId: number) => registrations.filter((r) => r.teamId === teamId).length,

  ensureCanRegister(event: EventFacts, registrations: readonly RegistrationFacts[], studentId: number, at: Date): void {
    ensureOpen(event, dateOnlyOf(at))
    if (registrations.some((r) => r.studentId === studentId)) throw new DomainRuleError('You are already registered for this event.')
    if (this.isFull(event, registrations)) throw new DomainRuleError('This event is full.')
  },

  /** Removes the registration, leaving a team on the way out. */
  planCancellation(event: EventFacts, registrations: readonly RegistrationFacts[], teams: readonly TeamFacts[], studentId: number, today: Date) {
    ensureOpen(event, today)
    const registration = requireRegistration(registrations, studentId)
    return { registration, exit: teamExit(registration, registrations, teams) }
  },

  planNewTeam(event: EventFacts, registrations: readonly RegistrationFacts[], teams: readonly TeamFacts[], studentId: number, name: string, at: Date) {
    const registration = requireTeamAction(event, registrations, studentId, dateOnlyOf(at))
    if (teams.some((t) => t.name.toLowerCase() === name.toLowerCase())) throw new DomainRuleError('Another team already uses this name.')
    let code: string
    do code = ShareCodeRules.newTeamJoinCode()
    while (teams.some((t) => t.joinCode === code))
    return { registration, joinCode: code }
  },

  planJoin(event: EventFacts, registrations: readonly RegistrationFacts[], teams: readonly TeamFacts[], studentId: number, joinCode: string, today: Date) {
    const registration = requireTeamAction(event, registrations, studentId, today)
    const team = teams.find((t) => t.joinCode === ShareCodeRules.normalise(joinCode))
    if (!team) throw new DomainRuleError('No team in this event has that join code.')
    if (this.memberCount(registrations, team.id) >= (event.maxTeamSize ?? 0)) throw new DomainRuleError('This team is already full.')
    return { registration, team }
  },

  planLeave(event: EventFacts, registrations: readonly RegistrationFacts[], teams: readonly TeamFacts[], studentId: number, today: Date) {
    ensureOpen(event, today)
    const registration = requireRegistration(registrations, studentId)
    if (registration.teamId === null) throw new DomainRuleError('You are not in a team.')
    return { registration, exit: teamExit(registration, registrations, teams) }
  },
}

function teamExit(registration: RegistrationFacts, registrations: readonly RegistrationFacts[], teams: readonly TeamFacts[]): TeamExit {
  const teamId = registration.teamId
  if (teamId === null) return { teamId: null, deleteTeam: false, newCaptainStudentId: null }
  const team = teams.find((t) => t.id === teamId)!
  // The captaincy passes to the longest-registered remaining member; an empty team is removed.
  const next = registrations
    .filter((r) => r.teamId === teamId && r.id !== registration.id)
    .sort((a, b) => a.registeredAt.getTime() - b.registeredAt.getTime())[0]
  if (next) {
    return { teamId, deleteTeam: false, newCaptainStudentId: team.captainStudentId === registration.studentId ? next.studentId : null }
  }
  return { teamId, deleteTeam: true, newCaptainStudentId: null }
}

function requireTeamAction(event: EventFacts, registrations: readonly RegistrationFacts[], studentId: number, today: Date): RegistrationFacts {
  if (event.maxTeamSize === null) throw new DomainRuleError('This event is for individuals, not teams.')
  ensureOpen(event, today)
  const registration = requireRegistration(registrations, studentId)
  if (registration.teamId !== null) throw new DomainRuleError('Leave your current team first.')
  return registration
}

function requireRegistration(registrations: readonly RegistrationFacts[], studentId: number): RegistrationFacts {
  const registration = registrations.find((r) => r.studentId === studentId)
  if (!registration) throw new DomainRuleError('Register for the event first.')
  return registration
}

function ensureOpen(event: EventFacts, today: Date): void {
  if (!IndustryEventRules.acceptsRegistrations(event, today)) throw new DomainRuleError('Registration for this event is closed.')
}
