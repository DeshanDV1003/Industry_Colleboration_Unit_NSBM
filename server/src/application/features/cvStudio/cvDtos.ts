/** The student's CV outline: editable fields plus profile facts and listed skills. */
export interface CvDto {
  fullName: string; email: string; studentNo: string; programme: string; careerPathName: string | null; headline: string
  summary: string; education: string; projects: string; gitHubUrl: string | null; linkedInUrl: string | null; skills: string[]
}
/** A catalogue skill found in pasted CV text. Finding a word is not evidence of skill level. */
export interface CvKeywordMatchDto { skillId: number; name: string; alreadyListed: boolean }
