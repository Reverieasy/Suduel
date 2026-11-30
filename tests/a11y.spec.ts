import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

// Phase 5 group E: axe on the main routes at phone and desktop widths. Fails on serious or critical issues.
const ROUTES: [string, string][] = [
  ['landing', '/'], ['modes', '/play'], ['practice', '/practice'], ['how to play', '/how-to-play'], ['features', '/features'],
  ['sign in', '/login'], ['register', '/register'], ['forgot password', '/forgot-password'], ['shop', '/shop'], ['not found', '/missing'],
  ['battle', '/tests/fixtures/room-harness.html?view=battle'], ['race', '/tests/fixtures/room-harness.html?view=race'],
  ['lobby', '/tests/fixtures/room-harness.html?view=lobby'], ['intermission', '/tests/fixtures/room-harness.html?view=intermission'],
  ['results', '/tests/fixtures/room-harness.html?view=battle-results&winner=me&score=2-1'],
  // Effect states: coloured text on its own tint (badges, captions).
  ['fog', '/tests/fixtures/room-harness.html?view=fog&ttl=60000'], ['freeze', '/tests/fixtures/room-harness.html?view=freeze&ttl=60000'],
  ['scramble', '/tests/fixtures/room-harness.html?view=scramble&ttl=60000'], ['shield', '/tests/fixtures/room-harness.html?view=shield&ttl=60000'],
]

async function scan(page: Page) {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    // The test pages' own debug banner is not part of the app.
    .exclude('#root > .container:first-of-type')
    .analyze()
  return result.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id} (${v.impact}): ${v.nodes.slice(0, 4).map((n) => n.target.join(' ')).join(' | ')}`)
}

for (const width of [390, 1440]) {
  for (const [name, path] of ROUTES) {
    test(`axe: ${name} at ${width}px has no serious or critical issues`, async ({ page }) => {
      await page.setViewportSize({ width, height: width < 500 ? 844 : 900 })
      await page.goto(path)
      await page.waitForLoadState('networkidle')
      await page.evaluate(() => document.fonts.ready)
      expect(await scan(page)).toEqual([])
    })
  }
}

// Signed-in pages through the profile harness (auth faked there); the backend is stubbed with empty data.
const SIGNED_IN = ['/profile', '/profile/edit', '/profile/history', '/leaderboard', '/locker', '/community', '/ranked', '/ranked/tiers', '/players/Someone']
for (const width of [390, 1440]) {
  for (const path of SIGNED_IN) {
    test(`axe: ${path} (signed in) at ${width}px has no serious or critical issues`, async ({ page }) => {
      await page.setViewportSize({ width, height: width < 500 ? 844 : 900 })
      await page.route('**/rest/v1/**', (route) => {
        if (route.request().method() === 'HEAD') return route.fulfill({ status: 200, headers: { 'content-range': '0-0/0', 'access-control-expose-headers': 'content-range' }, body: '' })
        const single = (route.request().headers()['accept'] ?? '').includes('object')
        return route.fulfill({ json: single ? null : [] })
      })
      await page.goto(`/tests/fixtures/profile-harness.html?path=${encodeURIComponent(path)}`)
      await page.waitForLoadState('networkidle')
      expect(await scan(page)).toEqual([])
    })
  }
}

test('register: submitting with an invalid username focuses that field and links the error', async ({ page }) => {
  await page.goto('/register')
  await page.getByLabel('USERNAME').fill('a!')
  await page.getByLabel('EMAIL').fill('player@example.com')
  await page.getByLabel('PASSWORD', { exact: true }).fill('Abcdefgh12')
  await page.getByLabel('CONFIRM PASSWORD').fill('Abcdefgh12')
  await page.getByRole('button', { name: /CREATE ACCOUNT|SIGN UP/ }).click()
  const field = page.getByLabel('USERNAME')
  await expect(field).toBeFocused()
  await expect(field).toHaveAttribute('aria-invalid', 'true')
  await expect(field).toHaveAttribute('aria-describedby', /auth-error/)
  await expect(page.locator('#auth-error')).toContainText('username')
})

test('modals close with Esc and return focus to what opened them', async ({ page }) => {
  await page.goto('/practice')
  await expect(page.getByRole('grid')).toBeVisible()
  const hard = page.getByRole('radio', { name: 'HARD' })
  await page.getByRole('grid').getByRole('button').first().click(); await page.keyboard.press('1')
  await hard.focus(); await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(await page.evaluate(() => document.activeElement?.getAttribute('role'))).toBe('radio')
})

test('keyboard focus shows the hard 2px yellow ring', async ({ page }) => {
  await page.goto('/')
  await page.keyboard.press('Tab'); await page.keyboard.press('Tab')
  const ring = await page.evaluate(() => { const s = getComputedStyle(document.activeElement!); return { style: s.outlineStyle, width: s.outlineWidth, offset: s.outlineOffset, color: s.outlineColor } })
  expect(ring).toEqual({ style: 'solid', width: '2px', offset: '2px', color: 'rgb(255, 208, 59)' })
})

test('reduced motion makes animations instant', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/tests/fixtures/room-harness.html?view=freeze&ttl=60000')
  const durations = await page.evaluate(() => [...document.querySelectorAll('*')].map((e) => getComputedStyle(e)).filter((s) => s.animationName !== 'none').map((s) => s.animationDuration))
  for (const d of durations) expect(parseFloat(d)).toBeLessThanOrEqual(0.001)
})

test('pad keys and board cells read naturally', async ({ page }) => {
  await page.goto('/tests/fixtures/room-harness.html?view=battle')
  await expect(page.getByLabel('Number controls').getByRole('button').first()).toHaveAccessibleName(/^1, (\d+ left|done)$/)
  await expect(page.getByRole('grid', { name: 'Sudoku puzzle', exact: true }).getByRole('button').first()).toHaveAccessibleName(/^Row 1, column 1, (empty|\d)/)
})
