import { formatTime } from '../sudoku/game'
import type { HistoryEntry, Summary } from './data'

export type StatCell = { label: string; value: string; tone?: 'blue' | 'yellow' | 'green' }

export function statCells(summary: Summary, history: HistoryEntry[] | null, self: boolean): StatCell[] {
  const { stats, rating } = summary
  const total = stats?.total_matches ?? 0
  const cells: StatCell[] = [
    { label: 'RATING', value: rating && rating.ranked_matches > 0 ? rating.rating.toLocaleString('en-US') : '—', tone: 'blue' },
    { label: 'WINS', value: String(stats?.wins ?? 0) },
    { label: 'WIN RATE', value: total ? `${Math.round((stats!.wins / total) * 100)}%` : '—' },
    { label: 'MATCHES', value: String(total), tone: 'yellow' },
    { label: 'BEST STREAK', value: String(rating?.best_streak ?? 0) },
    { label: 'AVG FILL', value: stats?.completed_puzzles ? formatTime((stats.total_completion_time / stats.completed_puzzles) * 1000) : '—' },
  ]
  if (self && summary.attacksSent !== null) cells.push({ label: 'ATTACKS SENT', value: String(summary.attacksSent) })
  const fastest = history?.filter((h) => h.result === 'W' && h.fillMs !== null).reduce<number | null>((min, h) => min === null || h.fillMs! < min ? h.fillMs! : min, null) ?? null
  if (self && history) cells.push({ label: 'FASTEST FILL', value: fastest === null ? '—' : formatTime(fastest), tone: 'green' })
  if (self && summary.titlesOwned !== null) cells.push({ label: 'TITLES', value: String(summary.titlesOwned) })
  return cells
}
