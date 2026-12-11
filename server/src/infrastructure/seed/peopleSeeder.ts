import type { Db, NewProfile } from '../../application/common/interfaces.js'
import { Roles, type Role } from '../../domain/roles.js'
import { AllDemoAccounts, DemoAccounts } from '../identity/demoAccounts.js'
import { normalizeEmail, accountCreationSettings, PrismaIdentityService } from '../identity/identityService.js'
import { hashPassword, newSecurityStamp, verifyPassword } from '../identity/passwordHasher.js'
import { CeylonQualityFirst, LankaCloudWorks, SerendibSoftwareLabs } from './seedContext.js'

const SerendibPartnerEmail = 'partner2@nsbm.demo'
const QualityFirstPartnerEmail = 'partner3@nsbm.demo'
const Department = 'Department of Software Engineering and Computer Security'
const CohortPassword = 'Student@123'
const PartnerPassword = 'Industry@123'

const Cohort = [
  { studentNo: 'DEMO-002', first: 'Kavindi', last: 'Perera', programme: 'BSc (Hons) Computer Science', year: 3 },
  { studentNo: 'DEMO-003', first: 'Tharindu', last: 'Silva', programme: 'BSc (Hons) Software Engineering', year: 2 },
  { studentNo: 'DEMO-004', first: 'Amaya', last: 'Jayawardena', programme: 'BSc (Hons) Computer Networks', year: 4 },
  { studentNo: 'DEMO-005', first: 'Ravindu', last: 'Bandara', programme: 'BSc (Hons) Software Engineering', year: 3 },
] as const

const cohortEmail = (studentNo: string) => `${studentNo.toLowerCase()}@nsbm.demo`

/** Every account the people seeder creates, with its demo password. The demo reset removes any other account. */
const SeededAccounts: { email: string; password: string }[] = [
  ...AllDemoAccounts.map((a) => ({ email: a.email, password: a.password })),
  { email: SerendibPartnerEmail, password: PartnerPassword },
  { email: QualityFirstPartnerEmail, password: PartnerPassword },
  ...Cohort.map((c) => ({ email: cohortEmail(c.studentNo), password: CohortPassword })),
]
export const SeededEmails: readonly string[] = SeededAccounts.map((a) => a.email)

const Companies = [
  { name: LankaCloudWorks, sector: 'Cloud & DevOps', location: 'Colombo 03', description: 'Fictional cloud consultancy used for demo tasks and vacancies.' },
  { name: SerendibSoftwareLabs, sector: 'Software Engineering', location: 'Colombo 07', description: 'Fictional product engineering company used for demo tasks and vacancies.' },
  { name: CeylonQualityFirst, sector: 'Quality Assurance', location: 'Kandy', description: 'Fictional software testing company used for demo tasks and vacancies.' },
]

/** The fictional demo people: one account per role, two more partners and a small student cohort. */
export async function seedPeople(db: Db): Promise<void> {
  const companies = new Map<string, number>()
  for (const c of Companies) {
    const existing = await db.company.findUnique({ where: { name: c.name } })
    companies.set(c.name, existing?.id ?? (await db.company.create({ data: { ...c, isVerified: true } })).id)
  }
  const identity = new PrismaIdentityService(db, accountCreationSettings(true))
  const ensure = async (role: Role, email: string, password: string, firstName: string, lastName: string, profile: NewProfile) => {
    if (await db.user.findUnique({ where: { normalizedEmail: normalizeEmail(email) } })) return
    await identity.createAccount({ role, email, password, firstName, lastName }, profile)
  }
  const partner = (company: string, jobTitle: string): NewProfile => ({ kind: 'Industry', data: { companyId: companies.get(company)!, jobTitle } })
  const student = (studentNo: string, programme: string, year: number): NewProfile =>
    ({ kind: 'Student', data: { studentNo, programme, batch: `${2026 - year + 1}.1`, academicYear: year } })

  await ensure(Roles.Admin, DemoAccounts.Admin.email, DemoAccounts.Admin.password, 'Pavithra', 'Subhashini',
    { kind: 'Admin', data: { designation: 'Head, Industry Collaboration Unit' } })
  await ensure(Roles.Lecturer, DemoAccounts.Lecturer.email, DemoAccounts.Lecturer.password, 'Nadeesha', 'Wickramasinghe',
    { kind: 'Lecturer', data: { staffNo: 'ST-1042', designation: 'Lecturer', department: Department } })
  await ensure(Roles.Registrar, DemoAccounts.Registrar.email, DemoAccounts.Registrar.password, 'Chamari', 'Herath',
    { kind: 'Registrar', data: { designation: 'Assistant Registrar', office: "Registrar's Office, Academic Administration" } })
  await ensure(Roles.Industry, DemoAccounts.Industry.email, DemoAccounts.Industry.password, 'Ishara', 'Gunasekara', partner(LankaCloudWorks, 'Engineering Manager'))
  await ensure(Roles.Industry, SerendibPartnerEmail, PartnerPassword, 'Dilan', 'Rajapaksha', partner(SerendibSoftwareLabs, 'Senior Software Engineer'))
  await ensure(Roles.Industry, QualityFirstPartnerEmail, PartnerPassword, 'Nethmi', 'Senanayake', partner(CeylonQualityFirst, 'QA Lead'))
  await ensure(Roles.Student, DemoAccounts.Student.email, DemoAccounts.Student.password, 'Sahan', 'Fernando', student('DEMO-001', 'BSc (Hons) Software Engineering', 3))
  for (const c of Cohort) await ensure(Roles.Student, cohortEmail(c.studentNo), CohortPassword, c.first, c.last, student(c.studentNo, c.programme, c.year))
}

/**
 * Puts every seeded account's password back to its demo value (after tests or people changed them). A new
 * password also gets a new security stamp, so any reset link for these accounts stops working.
 */
export async function restoreDemoPasswords(db: Db): Promise<void> {
  for (const { email, password } of SeededAccounts) {
    const user = await db.user.findUnique({ where: { normalizedEmail: normalizeEmail(email) } })
    if (!user) continue
    // A reset also lifts any sign-in lock, so a demo is never blocked by earlier mistyped passwords.
    if (user.failedSignInCount > 0 || user.lockedUntil) await db.user.update({ where: { id: user.id }, data: { failedSignInCount: 0, lockedUntil: null } })
    if (await verifyPassword(password, user.passwordHash)) continue
    await db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(password), securityStamp: newSecurityStamp() } })
  }
}
