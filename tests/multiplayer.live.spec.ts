import { expect as baseExpect, test, type Page } from '@playwright/test'
import { DIGITS, sameUnit, countSolutions } from '../src/features/sudoku/engine'
import { difficultyMatched, estimateDifficulty } from '../src/features/sudoku/battlePuzzles'
import type { RoomSnapshot } from '../src/features/multiplayer/types'

const accountA = { email: process.env.SUDUEL_QA_EMAIL_A, password: process.env.SUDUEL_QA_PASSWORD_A }
const expect = baseExpect.configure({ timeout: 15000 })
const accountB = { email: process.env.SUDUEL_QA_EMAIL_B, password: process.env.SUDUEL_QA_PASSWORD_B }
const configured = !!accountA.email && !!accountA.password && !!accountB.email && !!accountB.password
if (configured && accountA.email!.toLowerCase() === accountB.email!.toLowerCase()) throw new Error('The live test needs two different verified accounts.')
test.use({ trace: 'off', screenshot: 'off', video: 'off' })

function solve(input: number[]): number[] {
  const board = [...input]
  function visit(): boolean {
    const index = board.indexOf(0)
    if (index < 0) return true
    for (const digit of DIGITS) {
      if (board.some((n, i) => n === digit && sameUnit(index, i))) continue
      board[index] = digit
      if (visit()) return true
    }
    board[index] = 0
    return false
  }
  if (!visit()) throw new Error('The server puzzle has no valid solution')
  return board
}

async function login(page: Page, account: typeof accountA) {
  await page.goto('/login')
  await page.getByLabel('EMAIL', { exact: true }).fill(account.email!)
  await page.getByLabel('PASSWORD', { exact: true }).fill(account.password!)
  await page.getByRole('button', { name: 'SIGN IN', exact: true }).click()
  await expect(page).toHaveURL('/play')
}

test.describe('LIVE Supabase: two pre-verified real accounts', () => {
  test.describe.configure({ mode: 'default' })
  test.skip(!configured, 'User manually verifies two accounts, then supplies credentials through process environment.')
  test('private race, progress privacy, completion, rematch and recovery', async ({ browser, baseURL }) => {
    test.setTimeout(180000)
    const contextA = await browser.newContext({ baseURL, viewport: { width: 1440, height: 1000 } })
    const contextB = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 } })
    const a = await contextA.newPage(), b = await contextB.newPage()
    try {
      await Promise.all([login(a, accountA), login(b, accountB)])
      await a.goto('/rooms/new')
      await a.getByRole('button', { name: 'CREATE ROOM', exact: true }).click()
      await expect(a).toHaveURL(/\/room\/[A-F0-9]{8}$/)
      const path = new URL(a.url()).pathname
      await b.goto(path)
      await expect(a.getByRole('heading', { name: 'PLAYERS / 2 OF 2' })).toBeVisible()
      await Promise.all([a.getByRole('button', { name: 'I’M READY' }).click(), b.getByRole('button', { name: 'I’M READY' }).click()])
      await expect(a.getByRole('button', { name: 'START MATCH', exact: true })).toBeEnabled()
      await a.getByRole('button', { name: 'START MATCH', exact: true }).click()
      const gridA = a.getByRole('grid'), gridB = b.getByRole('grid')
      await expect(gridA).toBeVisible(); await expect(gridB).toBeVisible()
      const cluesA = await gridA.getByRole('button').evaluateAll((nodes) => nodes.map((node) => Number(node.textContent?.trim() || 0)))
      const cluesB = await gridB.getByRole('button').evaluateAll((nodes) => nodes.map((node) => Number(node.textContent?.trim() || 0)))
      expect(cluesA).toEqual(cluesB)
      await expect(gridA).toHaveAttribute('aria-disabled', 'false')
      await expect(gridB).toHaveAttribute('aria-disabled', 'false')
      const solution = solve(cluesA), first = cluesA.indexOf(0)
      await gridA.getByRole('button').nth(first).click(); await a.keyboard.press(String(solution[first]))
      await expect(gridA.getByRole('button').nth(first)).toHaveText(String(solution[first]))
      await expect(b.locator('.race-v3 .hud-rival .hud-pct')).not.toHaveText('0%')
      // The opponent-facing board contains only immutable clues, no private entries.
      expect(await b.locator('.opponent-board > span').nth(first).textContent()).toBe('')
      await a.reload()
      await expect(a.getByRole('grid').getByRole('button').nth(first)).toHaveText(String(solution[first]))
      await contextB.setOffline(true)
      await expect(b.getByText('RECONNECTING · CLOCK CONTINUES')).toBeVisible()
      await contextB.setOffline(false)
      await expect(b.getByText('RECONNECTING · CLOCK CONTINUES')).toBeHidden()
      for (let i = 0; i < 81; i++) {
        if (cluesA[i] || i === first) continue
        await expect(a.getByRole('grid')).toHaveAttribute('aria-disabled', 'false')
        const cell = a.getByRole('grid').getByRole('button').nth(i)
        await cell.click(); await a.keyboard.press(String(solution[i])); await expect(cell).toHaveText(String(solution[i]))
      }
      await expect(a.getByRole('heading', { name: 'FASTEST FILL.' })).toBeVisible()
      await expect(b.getByRole('heading', { name: 'SO CLOSE.' })).toBeVisible()
      await a.getByRole('button', { name: 'REMATCH', exact: true }).click()
      await expect(b.getByRole('dialog').getByRole('button', { name: 'ACCEPT', exact: true })).toBeVisible()
      await b.getByRole('dialog').getByRole('button', { name: 'ACCEPT', exact: true }).click()
      await expect(a.getByRole('grid')).toBeVisible(); await expect(b.getByRole('grid')).toBeVisible()
      const fresh = await a.getByRole('grid').getByRole('button').evaluateAll((nodes) => nodes.map((node) => Number(node.textContent?.trim() || 0)))
      expect(fresh).not.toEqual(cluesA)
      await a.getByRole('button', { name: 'FORFEIT MATCH' }).click()
      await a.getByRole('dialog').getByRole('button', { name: 'FORFEIT MATCH', exact: true }).click()
      await expect(b.getByRole('heading', { name: 'YOU WIN.' })).toBeVisible()
      await a.goto('/profile')
      await expect.poll(() => a.locator('.match-history li').count()).toBeGreaterThanOrEqual(2)
    } finally { await contextA.close(); await contextB.close() }
  })

  test('Battle independent puzzles, live rival entries, pressure, attacks and recovery', async ({ browser, baseURL }) => {
    test.setTimeout(360000)
    const contextA = await browser.newContext({ baseURL, viewport: { width: 1440, height: 1000 } })
    const contextB = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 } })
    const a = await contextA.newPage(), b = await contextB.newPage()
    const rivalEvents = new Set<string>()
    b.on('websocket', (socket) => socket.on('framereceived', ({payload}) => {
      const frame = String(payload)
      if (!frame.includes('postgres_changes')) return
      for (const kind of ['battle_move','mistake_pressure']) if(frame.includes(`"${kind}"`)) rivalEvents.add(kind)
    }))
    async function fill(page: Page, clues: number[], solution: number[], from = 0, until = 81) {
      for (let i = from; i < until; i++) {
        if (clues[i]) continue
        const grid = page.getByRole('grid', { name: 'Sudoku puzzle', exact: true }), cell = grid.getByRole('button').nth(i)
        await expect(grid).toHaveAttribute('aria-disabled','false')
        await cell.click(); await page.keyboard.press(String(solution[i])); await expect(cell).toHaveText(String(solution[i])); await page.waitForTimeout(160)
      }
    }
    async function cast(page: Page, skill: string): Promise<RoomSnapshot> {
      const [response] = await Promise.all([
        page.waitForResponse((response) => response.url().includes('/rpc/suduel_command') && response.request().postDataJSON()?.p_command === 'cast'),
        page.getByRole('button', { name: new RegExp(`^Cast ${skill}\\.`) }).click(),
      ])
      expect(response.ok()).toBe(true)
      return await response.json() as RoomSnapshot
    }
    const read = (page: Page) => page.getByRole('grid', { name: 'Sudoku puzzle', exact: true }).getByRole('button').evaluateAll((nodes) => nodes.map((node) => Number(node.textContent?.trim() || 0)))
    try {
      await Promise.all([login(a,accountA),login(b,accountB)])
      await a.goto('/rooms/new?mode=battle'); await a.getByRole('button', { name: 'CREATE ROOM', exact: true }).click()
      await expect(a).toHaveURL(/\/room\/[A-F0-9]{8}$/); await b.goto(new URL(a.url()).pathname)
      await expect(a.getByRole('heading', { name: 'PLAYERS / 2 OF 2' })).toBeVisible()
      await Promise.all([a.getByRole('button', { name: 'I’M READY' }).click(),b.getByRole('button', { name: 'I’M READY' }).click()])
      await a.getByRole('button', { name: 'START MATCH', exact: true }).click()
      await expect(a.getByRole('grid', { name: 'Sudoku puzzle', exact: true })).toBeVisible(); await expect(b.getByRole('grid', { name: 'Sudoku puzzle', exact: true })).toBeVisible()
      await expect(a.locator('.battle-connection')).toHaveText('LIVE'); await expect(b.locator('.battle-connection')).toHaveText('LIVE')
      const clues = await read(a), cluesB = await read(b), solution = solve(clues), solutionB = solve(cluesB)
      expect(cluesB).not.toEqual(clues); expect(solutionB).not.toEqual(solution)
      expect(countSolutions(clues)).toBe(1); expect(countSolutions(cluesB)).toBe(1)
      expect(difficultyMatched(estimateDifficulty(clues),estimateDifficulty(cluesB))).toBe(true)
      const ownA=a.getByRole('grid',{name:'Sudoku puzzle',exact:true}), rivalA=a.getByRole('grid',{name:'Opponent Sudoku puzzle'})
      await expect(rivalA).toHaveAttribute('aria-readonly','true'); await expect(rivalA.getByRole('button')).toHaveCount(0)
      expect(await rivalA.getByRole('gridcell').evaluateAll((nodes)=>nodes.map((node)=>Number(node.textContent?.trim()||0)))).toEqual(cluesB)
      await expect(ownA).toHaveAttribute('aria-disabled','false')
      for(const cell of clues.flatMap((n,i)=>n?[]:[i]).slice(0,3)) {
        await ownA.getByRole('button').nth(cell).click(); await a.keyboard.press(String(solution[cell]%9+1))
        await expect(ownA.getByRole('button').nth(cell)).toBeEmpty()
        await expect(ownA).toHaveAttribute('aria-disabled','true'); await expect(ownA).toHaveAttribute('aria-disabled','false')
      }
      await expect(a.locator('.battle-announcements')).toContainText('MISTAKE ×3')
      await expect(b.getByLabel('Your energy',{exact:true})).toHaveText('1 / 5')
      await expect.poll(() => rivalEvents.has('mistake_pressure')).toBe(true)
      const first=clues.indexOf(0), firstB=cluesB.indexOf(0)
      await ownA.getByRole('button').nth(first).click(); await a.keyboard.press(String(solution[first]))
      await b.getByRole('button',{name:/RIVAL GRID/}).click()
      const rivalB=b.getByRole('grid',{name:'Opponent Sudoku puzzle'})
      await expect(rivalB.getByRole('gridcell').nth(first)).toHaveText(String(solution[first]))
      await expect.poll(() => rivalEvents.has('battle_move')).toBe(true)
      await ownA.getByRole('button').nth(first).click(); await a.keyboard.press('Delete')
      await expect(rivalB.getByRole('gridcell').nth(first)).toBeEmpty()
      await b.getByRole('button',{name:/YOUR GRID/}).click()
      await b.getByRole('grid',{name:'Sudoku puzzle',exact:true}).getByRole('button').nth(firstB).click(); await b.keyboard.press(String(solutionB[firstB]))
      await expect(rivalA.getByRole('gridcell').nth(firstB)).toHaveText(String(solutionB[firstB]))
      await b.getByRole('grid',{name:'Sudoku puzzle',exact:true}).getByRole('button').nth(firstB).click(); await b.keyboard.press('Delete')
      await expect(rivalA.getByRole('gridcell').nth(firstB)).toBeEmpty()
      await Promise.all([fill(a,clues,solution,0,27),fill(b,cluesB,solutionB,0,27)])
      await expect(a.getByLabel('Your energy', { exact: true })).toHaveText('5 / 5')
      await expect(b.getByLabel('Your energy', { exact: true })).toHaveText('5 / 5')
      const shield = await cast(b,'shield')
      expect(shield.battle!.effects.some((e) => e.skill === 'shield')).toBe(true)
      const blocked = await cast(a,'fog')
      expect(blocked.action?.blocked).toBe(true)
      await expect(b.locator('.battle-announcements')).toContainText('ATTACK BLOCKED')
      expect(blocked.battle!.effects.some((e) => e.skill === 'fog')).toBe(false)
      const frozen = await cast(a,'freeze')
      const freeze = frozen.battle!.effects.find((e) => e.skill === 'freeze')!
      expect(Date.parse(freeze.expires_at)-Date.parse(freeze.starts_at)).toBe(3500)
      await expect(b.getByRole('grid', { name: 'Sudoku puzzle', exact: true })).toHaveAttribute('aria-disabled','true')
      await expect(b.getByRole('grid', { name: 'Sudoku puzzle', exact: true })).toHaveAttribute('aria-disabled','false')
      await expect(b.getByText('FREEZE IMMUNITY', { exact: true })).toBeVisible()
      await Promise.all([fill(a,clues,solution,27,54),fill(b,cluesB,solutionB,27,54)])
      await expect(a.getByLabel('Your energy',{exact:true})).toHaveText('5 / 5')
      const scrambled = await cast(a,'scramble'), permutation = scrambled.battle!.effects.find((e) => e.skill === 'scramble')!.keypad!
      expect(await b.locator('.number-pad button').allTextContents()).toEqual(['1','2','3','4','5','6','7','8','9'])
      const scrambledCell=cluesB.findIndex(Boolean), scrambledValue=String(permutation[cluesB[scrambledCell]-1])
      await expect(b.getByRole('grid',{name:'Sudoku puzzle',exact:true}).getByRole('button').nth(scrambledCell)).toHaveText(scrambledValue)
      await expect(rivalA.getByRole('gridcell').nth(scrambledCell)).toHaveText(scrambledValue)
      const fogged = await cast(b,'fog'), fog = fogged.battle!.effects.find((e) => e.skill === 'fog')!
      expect(fog.region).toBeNull()
      await expect(a.getByRole('button', { name: /concealed by Fog/ })).toHaveCount(81)
      await a.reload(); await expect(a.getByRole('grid', { name: 'Sudoku puzzle', exact: true })).toBeVisible()
      await expect(a.locator('.battle-connection')).toHaveText('LIVE')
      await expect(a.getByLabel('Your energy', { exact: true })).toHaveText('1 / 5')
      await expect(a.getByRole('meter',{name:'Your mistake pressure'})).toHaveAttribute('aria-valuetext',/1 of 2 bonuses/)
      await expect(a.locator('.visual-impact')).toHaveCount(0)
      await expect(a.locator('[data-effect=fog]')).toHaveCount(0)
      await expect(b.locator('[data-effect=scramble]')).toHaveCount(0)
      await expect(b.getByRole('grid',{name:'Sudoku puzzle',exact:true}).getByRole('button').nth(scrambledCell)).toHaveText(String(cluesB[scrambledCell]))
      await fill(a,clues,solution,27)
      await expect(a.getByRole('heading', { name: 'ROUND WON.' })).toBeVisible()
      await expect(b.getByRole('heading', { name: 'RIVAL TAKES THE ROUND.' })).toBeVisible()
      await Promise.all([a.getByRole('button', { name: 'READY FOR NEXT ROUND' }).click(),b.getByRole('button', { name: 'READY FOR NEXT ROUND' }).click()])
      await a.getByRole('button', { name: 'START NEXT ROUND' }).click()
      await expect(a.getByRole('grid', { name: 'Sudoku puzzle', exact: true })).toBeVisible(); await expect(b.getByRole('grid', { name: 'Sudoku puzzle', exact: true })).toBeVisible()
      await expect(a.getByLabel('Your energy', { exact: true })).toHaveText('0 / 5')
      await expect(b.getByLabel('Your energy', { exact: true })).toHaveText('0 / 5')
      await expect(a.getByRole('meter',{name:'Your mistake pressure'})).toHaveAttribute('aria-valuetext',/0 of 2 bonuses/)
      const fresh = await read(a); expect(fresh).not.toEqual(clues)
      await fill(a,fresh,solve(fresh))
      await expect(a.getByRole('heading', { name: 'YOU WIN.' })).toBeVisible()
      await expect(b.getByRole('heading', { name: 'SO CLOSE.' })).toBeVisible()
      await expect(a.locator('.result-score')).toContainText('2')
      await a.getByRole('button', { name: 'REMATCH', exact: true }).click()
      await b.getByRole('dialog').getByRole('button', { name: 'ACCEPT', exact: true }).click()
      await expect(a.getByRole('grid', { name: 'Sudoku puzzle', exact: true })).toBeVisible()
      await expect(a.getByLabel('Your energy', { exact: true })).toHaveText('0 / 5')
      await a.getByRole('button', { name: 'Leave Battle series' }).click()
      await a.getByRole('dialog').getByRole('button', { name: 'FORFEIT SERIES', exact: true }).click()
      await expect(b.getByRole('heading', { name: 'YOU WIN.' })).toBeVisible()
    } finally { await contextA.close(); await contextB.close() }
  })
})
