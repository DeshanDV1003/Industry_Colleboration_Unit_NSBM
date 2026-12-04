import { currentStudent } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'

export interface SaveMyCvCommand {
  headline: string | null; summary: string | null; education: string | null; projects: string | null
  gitHubUrl: string | null; linkedInUrl: string | null
}

const httpsUrlOn = (host: string) => (url: string | null) => {
  if (!url || !url.trim()) return true
  try {
    const uri = new URL(url)
    const h = uri.hostname.toLowerCase()
    return uri.protocol === 'https:' && (h === host || h.endsWith('.' + host)) && url.length <= 300
  } catch {
    return false
  }
}

const validate = validator<SaveMyCvCommand>((r) => {
  r.rule('Headline', (x) => x.headline).maximumLength(150)
  r.rule('Summary', (x) => x.summary).maximumLength(2000)
  r.rule('Education', (x) => x.education).maximumLength(2000)
  r.rule('Projects', (x) => x.projects).maximumLength(4000)
  r.rule('GitHubUrl', (x) => x.gitHubUrl).must(httpsUrlOn('github.com')).withMessage('Enter a GitHub link such as https://github.com/your-name.')
  r.rule('LinkedInUrl', (x) => x.linkedInUrl).must(httpsUrlOn('linkedin.com')).withMessage('Enter a LinkedIn link such as https://www.linkedin.com/in/your-name.')
})

const optional = (v: string | null) => (v?.trim() ? v.trim() : null)

export async function saveMyCv(ctx: AppContext, command: SaveMyCvCommand): Promise<void> {
  await validate(command)
  const student = await currentStudent(ctx.db, ctx.user)
  const data = {
    headline: (command.headline ?? '').trim(), summary: (command.summary ?? '').trim(), education: (command.education ?? '').trim(),
    projects: (command.projects ?? '').trim(), gitHubUrl: optional(command.gitHubUrl), linkedInUrl: optional(command.linkedInUrl),
  }
  const existing = await ctx.db.cvProfile.findFirst({ where: { studentId: student.id } })
  if (existing) await ctx.db.cvProfile.update({ where: { id: existing.id }, data })
  else await ctx.db.cvProfile.create({ data: { studentId: student.id, ...data } })
}
