import { describe, expect, it } from 'vitest'
import { attackForKey, gameKeysBlocked, isTypingTarget, modalOpen } from './hotkeys'

const doc = (open: boolean) => ({ querySelector: (selector: string) => open && selector.includes('dialog[open]') ? {} : null })
const key = (k: string, target: unknown = { tagName: 'BUTTON' }, extra: Record<string, unknown> = {}) => ({ key: k, target: target as never, ...extra })

describe('game hotkeys', () => {
  it('treat text fields and contenteditable as typing targets', () => {
    expect(isTypingTarget({ tagName: 'INPUT' })).toBe(true)
    expect(isTypingTarget({ tagName: 'textarea' })).toBe(true)
    expect(isTypingTarget({ tagName: 'SELECT' })).toBe(true)
    expect(isTypingTarget({ tagName: 'DIV', isContentEditable: true })).toBe(true)
    expect(isTypingTarget({ tagName: 'SPAN', closest: (s: string) => s.includes('contenteditable') ? {} : null })).toBe(true)
    expect(isTypingTarget({ tagName: 'BUTTON' })).toBe(false)
    expect(isTypingTarget(null)).toBe(false)
  })

  it('block every game key while typing in chat, the room code field or any input', () => {
    for (const k of ['q', 'w', 'e', 'r', '1', '9', 'n', 'Backspace', 'Delete', 'ArrowUp']) {
      expect(gameKeysBlocked(key(k, { tagName: 'INPUT' }), doc(false))).toBe(true)
      expect(gameKeysBlocked(key(k, { tagName: 'TEXTAREA' }), doc(false))).toBe(true)
      expect(gameKeysBlocked(key(k, { tagName: 'DIV', isContentEditable: true }), doc(false))).toBe(true)
    }
  })

  it('block every game key while a modal is open', () => {
    expect(modalOpen(doc(true))).toBe(true)
    expect(modalOpen({ querySelector: (s: string) => s.includes('aria-modal') ? {} : null })).toBe(true)
    for (const k of ['q', '5', 'n', 'Delete', 'ArrowLeft']) expect(gameKeysBlocked(key(k), doc(true))).toBe(true)
  })

  it('allow game keys on the board when nothing is open', () => {
    expect(gameKeysBlocked(key('5'), doc(false))).toBe(false)
    expect(gameKeysBlocked(key('q', { tagName: 'BODY' }), doc(false))).toBe(false)
  })

  it('map Q/W/E/R to attacks only when allowed', () => {
    expect(attackForKey(key('q'), doc(false))).toBe('fog')
    expect(attackForKey(key('W'), doc(false))).toBe('freeze')
    expect(attackForKey(key('e'), doc(false))).toBe('scramble')
    expect(attackForKey(key('r'), doc(false))).toBe('shield')
    expect(attackForKey(key('t'), doc(false))).toBeNull()
    expect(attackForKey(key('q', { tagName: 'INPUT' }), doc(false))).toBeNull()
    expect(attackForKey(key('q'), doc(true))).toBeNull()
    expect(attackForKey(key('q', undefined, { ctrlKey: true }), doc(false))).toBeNull()
    expect(attackForKey(key('q', undefined, { repeat: true }), doc(false))).toBeNull()
    expect(attackForKey(key('q', undefined, { defaultPrevented: true }), doc(false))).toBeNull()
  })
})
