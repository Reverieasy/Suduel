import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

// V3 rules (Phase 5 groups C and D): no glows or blur anywhere; colours come from tokens.
// Allowed hex: tokens.css (the palette), board-skin art in kit.css, and the rank emblem artwork.
const files: string[] = []
const walk = (dir: string) => { for (const f of readdirSync(dir)) { const p = join(dir, f); if (statSync(p).isDirectory()) walk(p); else if (/\.(css|tsx)$/.test(f)) files.push(p) } }
walk('src')
const read = (f: string) => readFileSync(f, 'utf8').split(/\r?\n/)

describe('V3 style rules', () => {
  it('has no blur(), drop-shadow(), backdrop blur or blurred box/text shadows', () => {
    const bad: string[] = []
    for (const f of files) read(f).forEach((line, i) => {
      if (/blur\(|drop-shadow\(/.test(line)) bad.push(`${f}:${i + 1}`)
      for (const m of line.matchAll(/(box-shadow|text-shadow|boxShadow|textShadow)\s*:\s*([^;}]*)/g))
        for (const part of m[2].split(/,(?![^(]*\))/)) {
          const n = part.trim().replace(/^inset\s+/, '').match(/^(-?[\d.]+(?:px)?)\s+(-?[\d.]+(?:px)?)\s+([\d.]+)px/)
          if (n && parseFloat(n[3]) > 0) bad.push(`${f}:${i + 1}`)
        }
    })
    expect(bad).toEqual([])
  })

  it('uses tokens instead of hex colours outside the palette and art', () => {
    const bad: string[] = []
    for (const f of files) {
      if (/tokens\.css$|RankEmblem\.tsx$|\.test\.ts$/.test(f) || !/\.css$/.test(f)) continue
      let skin = false
      read(f).forEach((line, i) => {
        if (/^\s*\.skin-[a-z]+/.test(line)) skin = true
        const art = skin || /--skin-|--board-/.test(line)
        if (!art && /#[0-9a-fA-F]{3,8}\b/.test(line)) bad.push(`${f}:${i + 1}`)
        if (skin && /^\s*\}/.test(line)) skin = false
      })
    }
    expect(bad).toEqual([])
  })
})
