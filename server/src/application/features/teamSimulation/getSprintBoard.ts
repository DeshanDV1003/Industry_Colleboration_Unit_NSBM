import { currentStudent } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'

/** One card on the shared board. Cards in the student's role can be picked up and moved; the rest are owned by fictional teammates. */
export interface SprintItemDto {
  id: number; key: string; title: string; description: string; storyPoints: number; roleName: string; owner: string
  status: string; isMine: boolean; canPickUp: boolean
}
export interface SprintBoardDto { myRoleName: string | null; items: SprintItemDto[] }

const You = 'You'

export async function getSprintBoard(ctx: AppContext): Promise<SprintBoardDto> {
  const student = await currentStudent(ctx.db, ctx.user)
  const myProgress = new Map((await ctx.db.sprintItemProgress.findMany({ where: { studentId: student.id } })).map((p) => [p.workItemId, p.status]))
  const items = await ctx.db.sprintWorkItem.findMany({ orderBy: { sortOrder: 'asc' }, include: { careerPath: { select: { name: true } } } })
  const myRole = items.find((i) => i.careerPathId === student.careerPathId)?.careerPath.name ?? null
  return {
    myRoleName: myRole,
    items: items.map((i) => {
      const status = myProgress.get(i.id)
      const mine = status !== undefined
      return {
        id: i.id, key: i.key, title: i.title, description: i.description, storyPoints: i.storyPoints, roleName: i.careerPath.name,
        owner: mine ? You : i.teammateName, status: mine ? status : i.teammateStatus, isMine: mine,
        canPickUp: !mine && i.careerPathId === student.careerPathId,
      }
    }),
  }
}
