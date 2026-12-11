import { apiContext, signIn } from './support/api'
import { expect, test } from './support/fixtures'

test.describe('Sessions and system health', () => {
  test('a lecturer sees their signed-in devices and signs out another one', async ({ page, signInAs }) => {
    // A second session for the same person, as if they had signed in on another computer.
    const other = await apiContext()
    await signIn(other, 'lecturer')
    await signInAs('lecturer')
    await page.goto('/my-settings')

    const devices = page.getByRole('heading', { name: 'Signed-in devices' }).locator('xpath=ancestor::*[contains(@class,"lg:col-span-2")][1]')
    await expect(devices.getByText('This device')).toBeVisible()
    await devices.getByRole('button', { name: 'Sign out other devices' }).click()
    await expect(page.getByText(/Signed out of \d+ other session/)).toBeVisible()

    // The other computer's session no longer works.
    expect((await other.get('auth/me')).status()).toBe(401)
    await other.dispose()
  })

  test('signing out ends the session on the server', async ({ page, signInAs }) => {
    await signInAs('student')
    await page.goto('/dashboard')
    await page.locator('button[aria-haspopup="menu"]').click()
    await page.getByRole('menuitem', { name: 'Sign out' }).click()
    await expect(page).toHaveURL(/\/login$/)
    // The server cleared the session cookie, and going back in needs a sign-in.
    expect((await page.context().cookies()).some((c) => c.name.endsWith('icu_session'))).toBe(false)
    await page.goto('/dashboard')
    await expect(page).toHaveURL(/\/login$/)
  })

  test('the admin checks system health', async ({ page, signInAs, expectNoCrash }) => {
    await signInAs('admin')
    await page.goto('/system-health')
    await expect(page.getByRole('heading', { name: 'System health' })).toBeVisible()
    await expect(page.getByText(/Everything is running normally|Something needs attention/)).toBeVisible()
    await expect(page.getByText('Requests per minute', { exact: true })).toBeVisible()
    await expect(page.getByText('Failed sign-ins', { exact: true })).toBeVisible()
    await expect(page.getByRole('region', { name: 'Busiest endpoints' })).toBeVisible()
    await expectNoCrash()
  })

  test('the admin sees security events in the audit log', async ({ page, signInAs }) => {
    await signInAs('admin')
    await page.goto('/audit')
    await page.getByLabel('Area').selectOption('Security')
    await expect(page.getByText('auth.signed-in').first()).toBeVisible()
  })
})
