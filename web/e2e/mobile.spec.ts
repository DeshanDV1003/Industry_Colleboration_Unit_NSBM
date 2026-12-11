import { NAVIGATION } from '../src/config/navigation'
import type { Role } from '../src/config/roles'
import type { AccountKey } from './support/api'
import { expect, test } from './support/fixtures'

/**
 * Every page of every portal on a phone-sized screen: it must render without crashing, and nothing may push the page
 * wider than the screen (wide tables scroll inside their own box instead).
 */
const PHONE = { width: 375, height: 812 }
const ACCOUNT: Record<Role, AccountKey> = { Student: 'student', Lecturer: 'lecturer', Industry: 'partner', Admin: 'admin', Registrar: 'registrar' }
const PUBLIC_PAGES = ['/', '/login', '/forgot-password']

/** Elements sticking out past the right edge that are not inside a horizontally scrollable box. */
function overflowingElements(width: number): string[] {
  const scrollsSideways = (el: Element | null): boolean => {
    for (let e = el; e && e !== document.body; e = e.parentElement) {
      const style = getComputedStyle(e)
      if ((style.overflowX === 'auto' || style.overflowX === 'scroll' || style.overflowX === 'hidden') && e.scrollWidth > e.clientWidth) return true
    }
    return false
  }
  const found: string[] = []
  for (const el of Array.from(document.body.querySelectorAll('*'))) {
    const box = el.getBoundingClientRect()
    if (box.width === 0 || box.right <= width + 1 || scrollsSideways(el.parentElement) || getComputedStyle(el).position === 'fixed') continue
    const label = `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}.${String(el.getAttribute('class') ?? '').split(' ').slice(0, 4).join('.')}`
    found.push(`${label} (right edge ${Math.round(box.right)}px) "${(el.textContent ?? '').trim().slice(0, 40)}"`)
    if (found.length >= 5) break
  }
  return found
}

async function checkPage(page: import('@playwright/test').Page, path: string, problems: string[]) {
  await page.goto(path)
  await page.waitForLoadState('networkidle')
  if (await page.getByText('Unexpected Application Error').count()) problems.push(`${path}: crashed`)
  const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth)
  if (pageWidth > PHONE.width + 1) problems.push(`${path}: page is ${pageWidth}px wide → ${(await page.evaluate(overflowingElements, PHONE.width)).join(' | ')}`)
}

test.describe('Mobile layout', () => {
  test.use({ viewport: PHONE, isMobile: true, hasTouch: true })

  test('public pages fit a phone screen', async ({ page }) => {
    const problems: string[] = []
    for (const path of PUBLIC_PAGES) await checkPage(page, path, problems)
    expect(problems).toEqual([])
  })

  for (const role of Object.keys(ACCOUNT) as Role[]) {
    test(`${role} portal fits a phone screen`, async ({ page, signInAs }) => {
      test.setTimeout(240_000)
      await signInAs(ACCOUNT[role])
      const paths = [...new Set(NAVIGATION[role].flatMap((s) => s.items).filter((i) => i.ready).map((i) => i.to)), '/my-settings', '/notifications']
      const problems: string[] = []
      for (const path of paths) await checkPage(page, path, problems)
      expect(problems).toEqual([])
    })
  }

  test('the sidebar opens as a menu on a phone and navigates', async ({ page, signInAs }) => {
    await signInAs('student')
    await page.goto('/dashboard')
    await page.getByRole('button', { name: /menu|navigation/i }).first().click()
    await page.locator('aside').getByRole('link', { name: 'Industry tasks' }).click()
    await expect(page).toHaveURL(/\/tasks$/)
  })
})
