import { Roles, type Role } from '../../domain/roles.js'

/** The primary fictional account of each role. Single source of truth for the seeder and for demo sign-in. */
export interface DemoAccount {
  role: Role
  email: string
  password: string
}

export const DemoAccounts = {
  Admin: { role: Roles.Admin, email: 'icu.head@nsbm.demo', password: 'Admin@123' },
  Lecturer: { role: Roles.Lecturer, email: 'lecturer@nsbm.demo', password: 'Lecturer@123' },
  Student: { role: Roles.Student, email: 'student@nsbm.demo', password: 'Student@123' },
  Industry: { role: Roles.Industry, email: 'partner@nsbm.demo', password: 'Industry@123' },
  Registrar: { role: Roles.Registrar, email: 'registrar@nsbm.demo', password: 'Registrar@123' },
} satisfies Record<string, DemoAccount>

export const AllDemoAccounts: readonly DemoAccount[] = Object.values(DemoAccounts)

export const demoAccountForRole = (role: string) => AllDemoAccounts.find((a) => a.role === role)
