import { AsyncLocalStorage } from 'node:async_hooks'

/** Who the current request acts for, available to infrastructure (audit stamps) without passing it everywhere. */
export interface RequestScope {
  userId: string | null
}

export const requestScope = new AsyncLocalStorage<RequestScope>()

export const currentActor = (): string => requestScope.getStore()?.userId ?? 'system'
