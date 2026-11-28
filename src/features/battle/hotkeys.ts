import type { Skill } from './rules'

/** Q/W/E/R trigger the existing attack buttons. No rebinding. */
export const ATTACK_KEYS: Record<string, Skill> = { q: 'fog', w: 'freeze', e: 'scramble', r: 'shield' }
export const ATTACK_HOTKEY: Record<Skill, string> = { fog: 'Q', freeze: 'W', scramble: 'E', shield: 'R' }

type TargetLike = { tagName?: string; isContentEditable?: boolean; closest?: (selector: string) => unknown } | null
type DocLike = { querySelector: (selector: string) => unknown } | null | undefined
type KeyLike = { key: string; target: EventTarget | TargetLike | null; ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean; repeat?: boolean; defaultPrevented?: boolean }

/** True when focus is somewhere the player is typing: inputs, textareas, selects or contenteditable. */
export function isTypingTarget(target: EventTarget | TargetLike | null): boolean {
  const el = target as TargetLike
  if (!el) return false
  const tag = (el.tagName ?? '').toUpperCase()
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  if (el.isContentEditable) return true
  return typeof el.closest === 'function' && !!el.closest('[contenteditable=""],[contenteditable="true"]')
}

/** True while a modal dialog is open (native <dialog> opened with showModal, or an aria-modal element). */
export function modalOpen(doc: DocLike = typeof document === 'undefined' ? undefined : document): boolean {
  return !!doc && !!doc.querySelector('dialog[open], [aria-modal="true"]')
}

/**
 * Game keys (Q/W/E/R, 1–9, N, Backspace/Delete, arrows) must do nothing while the player is typing
 * (chat, room code, any text field) or while a modal is open.
 */
export function gameKeysBlocked(event: KeyLike, doc?: DocLike): boolean {
  return !!event.defaultPrevented || isTypingTarget(event.target) || modalOpen(doc)
}

/** Maps a keydown to an attack, or null. Ignores modifier chords and auto-repeat. */
export function attackForKey(event: KeyLike, doc?: DocLike): Skill | null {
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return null
  if (gameKeysBlocked(event, doc)) return null
  return ATTACK_KEYS[event.key.toLowerCase()] ?? null
}
