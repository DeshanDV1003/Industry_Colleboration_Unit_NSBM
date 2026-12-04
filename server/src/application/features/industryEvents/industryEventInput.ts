import { EventFormat } from '../../../domain/enums.js'
import { daysBetween, dateOnlyOf } from '../../../shared/dates.js'
import type { Clock } from '../../common/interfaces.js'
import { validator, type RuleSet } from '../../common/validation.js'
import type { IndustryEventInput } from './industryEventDtos.js'

export const MaxDurationDays = 14
export const MaxCapacity = 1000
export const MaxTeamSizeLimit = 10
const BothTeamSizes = 'Set both team sizes, or neither for an individual event.'

function inputRules(clock: Clock) {
  return (r: RuleSet<IndustryEventInput>) => {
    const today = dateOnlyOf(clock.utcNow())
    r.rule('Title', (x) => x.title).notEmpty().maximumLength(150)
    r.rule('Description', (x) => x.description).notEmpty().minimumLength(20).withMessage('Describe the event in at least 20 characters.').maximumLength(4000)
    r.rule('Format', (x) => x.format).isInEnum(EventFormat)
    r.rule('Location', (x) => x.location).notEmpty().maximumLength(150)
    r.rule('Capacity', (x) => x.capacity).inclusiveBetween(1, MaxCapacity)
    r.rule('StartDate', (x) => x.startDate).greaterThanOrEqualTo(today).withMessage('The event must start today or later.')
    r.rule('EndDate', (x) => x.endDate)
      .greaterThanOrEqualTo((x) => x.startDate).withMessage('The end date cannot be before the start date.')
      .must((end, x) => daysBetween(x.startDate, end) < MaxDurationDays).withMessage(`An event can last at most ${MaxDurationDays} days.`)
    r.rule('RegistrationClosesOn', (x) => x.registrationClosesOn)
      .greaterThanOrEqualTo(today).withMessage('Registration must close today or later.')
      .lessThanOrEqualTo((x) => x.startDate).withMessage('Registration must close on or before the start date.')
    r.rule('MaxTeamSize', (x) => x.maxTeamSize).notNull().when((x) => x.minTeamSize !== null).withMessage(BothTeamSizes)
    r.rule('MinTeamSize', (x) => x.minTeamSize).notNull().when((x) => x.maxTeamSize !== null).withMessage(BothTeamSizes)
    r.rule('MinTeamSize', (x) => x.minTeamSize).inclusiveBetween(1, MaxTeamSizeLimit).when((x) => x.minTeamSize !== null)
    r.rule('MaxTeamSize', (x) => x.maxTeamSize)
      .inclusiveBetween(2, MaxTeamSizeLimit)
      .greaterThanOrEqualTo((x) => x.minTeamSize ?? 0).withMessage('The largest team size cannot be smaller than the smallest.')
      .when((x) => x.maxTeamSize !== null)
  }
}

export const industryEventValidator = (clock: Clock) => validator<{ id?: number; event: IndustryEventInput | null }>((r) => {
  r.rule('Id', (x) => x.id).greaterThan(0).when((x) => x.id !== undefined)
  r.rule('Event', (x) => x.event).notNull()
  r.child('Event', (x) => x.event, inputRules(clock))
})

export const industryEventData = (input: IndustryEventInput) => ({
  title: input.title!.trim(), description: input.description!.trim(), format: input.format!, startDate: input.startDate, endDate: input.endDate,
  location: input.location!.trim(), capacity: input.capacity, registrationClosesOn: input.registrationClosesOn,
  minTeamSize: input.minTeamSize, maxTeamSize: input.maxTeamSize,
})
