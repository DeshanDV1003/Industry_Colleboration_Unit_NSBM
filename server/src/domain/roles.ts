/** Platform roles. The values are stored on each account and checked by the API's role guards. */
export const Roles = {
  Student: 'Student',
  Lecturer: 'Lecturer',
  Industry: 'Industry',
  Admin: 'Admin',
  /** The Assistant Registrar: allocates lecture halls and event halls. */
  Registrar: 'Registrar',
} as const

export type Role = (typeof Roles)[keyof typeof Roles]

export const AllRoles: readonly Role[] = [Roles.Student, Roles.Lecturer, Roles.Industry, Roles.Admin, Roles.Registrar]

export function isRole(value: string): value is Role {
  return (AllRoles as readonly string[]).includes(value)
}
