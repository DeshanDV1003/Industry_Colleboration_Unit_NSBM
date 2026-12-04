import type { UserProfileInput } from './userProfiles.js'

/** One row of the user list. summary is the role's identifying line, e.g. student number and programme. */
export interface UserDto { userId: string; role: string; fullName: string; email: string; isActive: boolean; summary: string }
/** An account opened for editing. */
export interface UserDetailDto { userId: string; role: string; email: string; isActive: boolean; profile: UserProfileInput }
export interface UserOptionDto { id: number; name: string }
/** Choices for the user form: partner companies and the programmes already in use. */
export interface UserOptionsDto { companies: UserOptionDto[]; programmes: string[] }
/** What a CSV import did, row by row. Row numbers count the header as row 1. */
export interface StudentImportRowError { row: number; studentNo: string | null; message: string }
export interface StudentImportResultDto { created: number; errors: StudentImportRowError[] }
