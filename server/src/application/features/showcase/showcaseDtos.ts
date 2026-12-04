/** Live platform counts for the public homepage. Aggregates only: nothing identifies a student. */
export interface ShowcaseStatsDto {
  partnerCompanies: number; openInternships: number; industryTasks: number; studentsOnCareerPaths: number; certificatesIssued: number; badgesAwarded: number
}
export interface ShowcaseCareerPathDto { slug: string; name: string; tagline: string; skillCount: number }
export interface ShowcasePartnerDto { name: string; tasks: number; internships: number; events: number }
export interface ShowcaseInternshipDto { title: string; companyName: string; careerPathName: string; workMode: string; location: string; closingDate: string }
/** kind is a Unit calendar type (e.g. "Programme") or a partner event format (e.g. "Hackathon"). */
export interface ShowcaseEventDto { title: string; kind: string; host: string | null; startDate: string; endDate: string; location: string | null }
/** A student who chose to share their profile card. Only what the card itself shows. */
export interface ShowcaseProfileDto { fullName: string; programme: string; careerPathName: string | null; badges: string[]; cardSlug: string }
export interface ShowcaseDto {
  stats: ShowcaseStatsDto; careerPaths: ShowcaseCareerPathDto[]; partners: ShowcasePartnerDto[]; internships: ShowcaseInternshipDto[]
  upcomingEvents: ShowcaseEventDto[]; featuredProfiles: ShowcaseProfileDto[]
}
export interface PartnerEnquiryDto {
  id: number; organisationName: string; contactName: string; email: string; phone: string | null; interest: string; message: string
  submittedAt: Date; isHandled: boolean; handledAt: Date | null; handledBy: string | null
}
