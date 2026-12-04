import type { CalendarAudience } from '../enums.js'
import { Roles } from '../roles.js'

export interface CalendarVisibilityFacts {
  audience: CalendarAudience | string
  careerPathId: number | null
}

/**
 * Who sees a Unit calendar event. Lecturers also see student events so they can support their cohort. A
 * career-path target narrows a student event to students on that path.
 */
export function isCalendarEventVisibleTo(event: CalendarVisibilityFacts, role: string | null | undefined, studentCareerPathId: number | null): boolean {
  switch (role) {
    case Roles.Admin:
    case Roles.Registrar:
      return true
    case Roles.Student:
      return (event.audience === 'Everyone' || event.audience === 'Students')
        && (event.careerPathId === null || event.careerPathId === studentCareerPathId)
    case Roles.Lecturer:
      return event.audience === 'Everyone' || event.audience === 'Students' || event.audience === 'Lecturers'
    case Roles.Industry:
      return event.audience === 'Everyone' || event.audience === 'Partners'
    default:
      return false
  }
}
