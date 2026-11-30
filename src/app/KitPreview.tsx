// Dev-only showcase of the V3 Kit (mirrors Figma "V3 / Kit"). Mounted at /__kit when import.meta.env.DEV.
import { useState } from 'react'
import { Button } from '../components/ui/Button'
import { Tag } from '../components/ui/Tag'
import { Avatar } from '../components/Avatar'
import { Wordmark } from '../components/Wordmark'
import { Stat } from '../components/ui/Stat'
import { AttackCard, EffectBadge } from '../components/ui/Attack'
import { Alert, ChatButton, Field, MistakeMeter, Toggle } from '../components/ui/Feedback'
import { BoardSkinPreview } from '../components/ui/BoardSkin'
import { RankEmblem } from '../components/ui/RankEmblem'
import { BOARD_SKINS, type BoardSkinId, type RankDivision, type RankTier } from '../components/ui/kit'
import { Modal } from '../components/Modal'
import { SudokuGrid } from '../features/sudoku/SudokuGrid'
import { DEFAULT_BATTLE_RULES, SKILLS } from '../features/battle/rules'

const DETAIL = { fog: 'Hides their board · 5s', freeze: 'Locks input · 3.5s', scramble: 'Mixes board · 8s', shield: 'Blocks 1 · 20s' }
const HOTKEY = { fog: 'Q', freeze: 'W', scramble: 'E', shield: 'R' }
const RANKS: [RankTier, RankDivision?][] = [['unranked'], ['bronze', 'III'], ['bronze', 'II'], ['bronze', 'I'], ['silver', 'III'], ['silver', 'I'], ['gold', 'II'], ['platinum', 'I'], ['diamond', 'II'], ['diamond', 'I'], ['grandmaster']]
const clues = Array.from({ length: 81 }, (_, i) => ([2, 3, 7, 8, 10, 11, 15, 16, 18, 19, 22, 23].includes(i) ? (i % 9) + 1 : 0))

export default function KitPreview() {
  const [modal, setModal] = useState(false)
  const [on, setOn] = useState(true)
  return <div className="container page-content kit-preview">
    <h1>V3 KIT</h1>
    <section><h2 className="eyebrow">BUTTON</h2><div className="kit-row"><Button>PLAY NOW</Button><Button tone="red">PLAY NOW</Button><Button tone="gold">PLAY NOW</Button><Button tone="ghost">PLAY NOW</Button><Button tone="ghost" onClick={() => setModal(true)}>OPEN MODAL</Button></div></section>
    <section><h2 className="eyebrow">TAG · AVATAR · LOGO</h2><div className="kit-row">{(['blue', 'red', 'gold', 'green', 'purple', 'muted'] as const).map((t) => <Tag key={t} tone={t}>TAG</Tag>)}<Avatar name="RV" /><Avatar name="RV" tone="red" /><Avatar name="RV" tone="gold" /><Wordmark /></div></section>
    <section><h2 className="eyebrow">STAT · NUM KEY</h2><div className="kit-row"><Stat value="1,840" label="CURRENT RATING" /><div className="number-pad" style={{ width: 60, gridTemplateColumns: '1fr' }}><button>5<small>3 LEFT</small></button></div></div></section>
    <section><h2 className="eyebrow">ATTACK CARD</h2><div className="kit-grid-4">{SKILLS.map((s) => <AttackCard key={s} skill={s} cost={DEFAULT_BATTLE_RULES.skills[s].cost} detail={DETAIL[s]} hotkey={HOTKEY[s]} />)}</div></section>
    <section><h2 className="eyebrow">EFFECT BADGE · MISTAKE METER · CHAT · TOGGLE</h2><div className="kit-row">{SKILLS.map((s) => <EffectBadge key={s} skill={s} label={`${s} · 3s`} />)}</div>
      <div className="kit-row">{[0, 1, 2, 3].map((l) => <MistakeMeter key={l} level={l} />)}</div>
      <div className="kit-row"><ChatButton unread={2} /><ChatButton /><ChatButton unread={2} compact /><Toggle label="Game sound" checked={on} onChange={(e) => setOn(e.target.checked)} /><Toggle label="Off" checked={false} readOnly /></div></section>
    <section><h2 className="eyebrow">FIELD · ALERT</h2><div className="kit-grid-3"><Field label="EMAIL" placeholder="you@example.com" /><Field label="EMAIL" defaultValue="you@example.com" autoFocus /><Field label="EMAIL" defaultValue="you@example.com" error="Helper text" /></div>
      <div className="kit-grid-3"><Alert>Message</Alert><Alert tone="success">Message</Alert><Alert tone="notice">Message</Alert></div></section>
    <section><h2 className="eyebrow">BOARD</h2><div style={{ width: 414, maxWidth: '100%', aspectRatio: '1' }}><SudokuGrid clues={clues} values={clues} notes={Array.from({ length: 81 }, () => [])} selected={40} pencil={false} invalid={new Set()} onSelect={() => {}} onPlace={() => {}} onToggleNotes={() => {}} /></div></section>
    <section><h2 className="eyebrow">RANK EMBLEM</h2><div className="kit-row">{RANKS.map(([t, d]) => <RankEmblem key={`${t}${d}`} tier={t} division={d} size={120} />)}</div></section>
    <section><h2 className="eyebrow">BOARD SKIN</h2><div className="kit-row kit-skins">{(Object.keys(BOARD_SKINS) as BoardSkinId[]).map((s) => <BoardSkinPreview key={s} skin={s} />)}</div></section>
    {modal && <Modal title="LEAVE THE RACE?" tone="red" onClose={() => setModal(false)}><p>Forfeiting concedes the whole series, not just this round. GRIDACE takes the win.</p><div className="modal-actions"><button className="button button-outline" onClick={() => setModal(false)}>KEEP PLAYING</button><button className="button button-red" onClick={() => setModal(false)}>FORFEIT SERIES</button></div></Modal>}
  </div>
}
