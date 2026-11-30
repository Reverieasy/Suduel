import type { ReactNode } from 'react'
import { Avatar } from '../../components/Avatar'
import { RankEmblem } from '../../components/ui/RankEmblem'
import { BoardSkin, MiniBoard } from '../../components/ui/BoardSkin'
import { isBoardSkin } from '../../components/ui/kit'
import { formatTime } from '../sudoku/game'
import type { HistoryEntry, Summary } from './data'
import type { StatCell } from './stats'
import '../../styles/v3/profile.css'

const since = (iso: string) => new Date(iso).toLocaleString('en-US', { month: 'short', year: 'numeric' }).toUpperCase()

/** V3 "Duelist license" card (08 / 44 / 45). Blue for you, red for another player. */
export function PlayerLicense({ summary, tone = 'blue', footer, displayName, bio }: { summary: Summary; tone?: 'blue' | 'red'; footer?: ReactNode; displayName?: string; bio?: string }) {
  const { profile, rating, rank, equipped } = summary
  const ranked = !!rank && !rank.placing
  const placing = !!rank && rank.placing && rank.placements > 0
  const skin = isBoardSkin(equipped.skinSlug) ? equipped.skinSlug : 'classic'
  const name = displayName ?? profile.display_name
  const about = bio ?? profile.bio
  return <article className={`license tone-${tone}`} aria-label={`${name} player license`}>
    <header><span>SUDUEL · DUELIST LICENSE</span><span>S01</span></header>
    <div className="license-id"><Avatar name={profile.username} url={profile.avatar_url} tone={tone} size={100} />
      <div><h2>{name.toUpperCase()}</h2>{equipped.titleName && <span className="tag tag-gold">{equipped.titleName.toUpperCase()}</span>}{about && <p>{about}</p>}<span className="license-rankline">{ranked ? `${rank!.label} · ${(rating?.rating ?? rank!.rating).toLocaleString('en-US')}` : placing ? `PLACEMENTS ${rank!.placements}/5` : 'UNRANKED'}</span></div></div>
    <div className="license-rank"><RankEmblem tier={rank?.tier ?? 'unranked'} division={rank?.division ?? null} size={64} showPlate={false} />
      <div><strong>{ranked ? rank!.label : 'UNRANKED'}</strong><span>{ranked ? `${rating?.ranked_matches ?? 0} RANKED SERIES · ${rank!.position ? `#${rank!.position} · ` : ''}${tone === 'red' ? 'PUBLIC PROFILE' : 'YOUR RANK'}` : placing ? `PLACEMENTS · ${rank!.placements}/5 SERIES` : 'PLAY RANKED TO EARN A TIER'}</span></div></div>
    <div className="license-skin"><BoardSkin skin={skin} className="license-board"><MiniBoard /></BoardSkin>
      <div><span className="mono-label">EQUIPPED</span><strong>{equipped.skinName ?? 'Classic Blue'} board</strong>{equipped.titleName && <small>{equipped.titleName} title</small>}</div></div>
    <footer><span className="barcode" aria-hidden="true" /><span>{footer ?? `@${profile.username} · SINCE ${since(profile.created_at)}`}</span></footer>
  </article>
}

/** 3×3 numbered stats grid; cells without data are simply left out. */
export function StatsGrid({ title, cells }: { title: string; cells: StatCell[] }) {
  return <section className="stats-grid-v3" aria-labelledby="stats-grid-title">
    <header><h2 id="stats-grid-title">{title}</h2><span className="mono-label">ALL TIME · 9×9</span></header>
    <dl>{cells.map((c, i) => <div key={c.label}><span className="cell-index" aria-hidden="true">{i + 1}</span><dd className={c.tone ? `tone-${c.tone}` : ''}>{c.value}</dd><dt>{c.label}</dt></div>)}</dl>
  </section>
}

/** Last-N results strip. */
export function FormStrip({ history, count = 20 }: { history: HistoryEntry[]; count?: number }) {
  const last = history.slice(0, count)
  const w = last.filter((h) => h.result === 'W').length, l = last.filter((h) => h.result === 'L').length, d = last.length - w - l
  return <section className="form-strip" aria-label={`Last ${last.length} results: ${w} wins, ${l} losses${d ? `, ${d} draws` : ''}`}>
    <header><h2>LAST {last.length}</h2><span className="mono-label">{w} W · {l} L{d ? ` · ${d} D` : ''}</span></header>
    <ol aria-hidden="true">{last.map((h) => <li key={h.id} className={`res-${h.result}`}>{h.result}</li>)}</ol>
  </section>
}

const modeLabel = (h: HistoryEntry) => h.ranked ? 'RANKED' : h.kind === 'battle' ? 'BATTLE' : 'CLASSIC'

/** Compact match rows used on profiles ("vs ARA · RANKED · 9×9 · 2:34 · +23"). */
export function MatchRows({ history, limit = 3 }: { history: HistoryEntry[]; limit?: number }) {
  return <ul className="match-rows">{history.slice(0, limit).map((h) => <li key={h.id} className={`res-${h.result}`}>
    <i aria-hidden="true" /><strong>vs {h.opponent ? h.opponent.username.toUpperCase() : 'RIVAL'}</strong>
    <span className="sr-only">{h.result === 'W' ? 'Win' : h.result === 'L' ? 'Loss' : 'Draw'}.</span>
    <span className="mono-label row-mode">{modeLabel(h)} · 9×9</span>
    <span className="mono-label">{h.rounds ? `${h.rounds[0]}–${h.rounds[1]}` : h.fillMs !== null ? formatTime(h.fillMs) : '—'}</span>
    <b className={h.delta === null ? '' : h.delta >= 0 ? 'up' : 'down'}>{h.delta === null ? '' : `${h.delta >= 0 ? '+' : '−'}${Math.abs(h.delta)}`}</b>
  </li>)}</ul>
}

