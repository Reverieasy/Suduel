import { rankLabel, type RankDivision, type RankTier } from './kit'

type Block = [x: number, y: number, w: number, h: number, color: string]
type Spec = { color: string; shade: string; cells: (string | null)[]; extras: Block[]; ring?: boolean }

const C = { bronze: '#d98a4e', silver: '#c3cedc', yellow: '#ffd03b', plat: '#4fe3c8', white: '#f6f8ff', blue: '#149fff', cyan: '#29cbec', red: '#ff4658', muted: '#96aac3' }
const CELL_XY: [number, number][] = [[40, 45], [68, 45], [96, 45], [40, 73], [68, 73], [96, 73], [40, 101], [68, 101], [96, 101]]
const tabs = (c: string): Block[] => [[14, 68, 10, 34, c], [136, 68, 10, 34, c]]
const crown = (side: string, mid: string): Block[] => [[70, 6, 20, 18, mid], [48, 14, 16, 12, side], [96, 14, 16, 12, side]]
const base = (c: string): Block[] => [[62, 142, 36, 10, c]]
const wings = (inner: string, outer: string): Block[] => [[16, 52, 12, 12, inner], [132, 52, 12, 12, inner], [6, 66, 14, 14, outer], [140, 66, 14, 14, outer], [16, 82, 12, 12, inner], [132, 82, 12, 12, inner]]
const fill = (c: string, center = c) => Array.from({ length: 9 }, (_, i) => i === 4 ? center : c)

// Figma "V3 / Rank Emblem" (195:17180): Bronze 5 cells, Silver 7, Gold 9 + crown, Platinum + base tab,
// Diamond + wings, Grandmaster + double wings and ring. Divisions only change the pips.
const SPECS: Record<RankTier, Spec> = {
  unranked: { color: C.muted, shade: '#000', cells: Array(9).fill(null), extras: [] },
  bronze: { color: C.bronze, shade: '#6e3a18', cells: [null, C.bronze, null, C.bronze, C.bronze, C.bronze, null, C.bronze, null], extras: [] },
  silver: { color: C.silver, shade: '#56657a', cells: [C.silver, C.silver, C.silver, C.silver, C.silver, C.silver, null, C.silver, null], extras: tabs(C.silver) },
  gold: { color: C.yellow, shade: '#a8841a', cells: fill(C.yellow), extras: [...tabs(C.yellow), ...crown(C.yellow, C.yellow)] },
  platinum: { color: C.plat, shade: '#1a7d6c', cells: fill(C.plat, C.white), extras: [...tabs(C.plat), ...crown(C.plat, C.white), ...base(C.plat)] },
  diamond: { color: C.blue, shade: '#0a4f86', cells: fill(C.blue, C.cyan), extras: [...wings(C.blue, C.cyan), ...crown(C.blue, C.cyan), ...base(C.blue)] },
  grandmaster: {
    color: C.red, shade: '#7a1822', cells: fill(C.red, C.yellow), ring: true,
    extras: [...wings(C.red, C.yellow), [0, 44, 8, 8, C.yellow], [152, 44, 8, 8, C.yellow], [0, 96, 8, 8, C.red], [152, 96, 8, 8, C.red], [24, 104, 10, 10, C.yellow], [126, 104, 10, 10, C.yellow],
      ...crown(C.red, C.yellow), [30, 20, 12, 10, C.yellow], [118, 20, 12, 10, C.yellow], ...base(C.red)],
  },
}
const PIPS: Record<RankDivision, number> = { III: 1, II: 2, I: 3 }

/** V3 / Rank Emblem as a scalable SVG. `size` is the rendered width in px (art is 160 × 200). */
export function RankEmblem({ tier, division = 'III', size = 160, showPlate = true }: { tier: RankTier; division?: RankDivision | null; size?: number; showPlate?: boolean }) {
  const spec = SPECS[tier], label = rankLabel(tier, division), height = showPlate ? 200 : 160
  return <svg className={`rank-emblem rank-${tier}`} viewBox={`-24 0 208 ${height}`} width={size * 208 / 160} height={size * height / 160} role="img" aria-label={label}>
    {spec.extras.map(([x, y, w, h, color], i) => <g key={`e${i}`}><rect x={x} y={y + 4} width={w} height={h} fill={spec.shade} /><rect x={x} y={y} width={w} height={h} fill={color} /></g>)}
    <image href={`/v3/rank/plate-${tier}.svg`} x="25" y="30" width="114" height="120" />
    {spec.ring && <image href="/v3/rank/ring-grandmaster.svg" x="32" y="37" width="96" height="96" />}
    {CELL_XY.map(([x, y], i) => {
      const color = spec.cells[i]
      return color ? <g key={`c${i}`}><rect x={x} y={y + 3} width="24" height="24" fill={spec.shade} /><rect x={x} y={y} width="24" height="24" fill={color} /><rect x={x + 3} y={y + 3} width="8" height="4" fill="#fff" opacity=".5" /><rect x={x + 3} y={y + 7} width="4" height="4" fill="#fff" opacity=".5" /></g>
        : <rect key={`c${i}`} x={x} y={y} width="24" height="24" fill="var(--bg)" />
    })}
    {tier === 'unranked' && <text x="80" y="104" textAnchor="middle" className="rank-q" fill={C.muted}>?</text>}
    {showPlate && <g className="rank-plate">
      <rect x={80 - plateWidth(tier, label) / 2} y="167" width={plateWidth(tier, label)} height="28" rx="2" fill="var(--bg)" stroke={spec.color} strokeWidth="2" />
      <text x={tier === 'unranked' ? 80 : 80 - plateWidth(tier, label) / 2 + 13} y="186" textAnchor={tier === 'unranked' ? 'middle' : 'start'} fill={spec.color} className="rank-plate-label">{label}</text>
      {tier === 'grandmaster'
        ? <text x={80 + plateWidth(tier, label) / 2 - 13} y="185" textAnchor="end" fill={C.yellow} className="rank-plate-top">TOP 100</text>
        : tier !== 'unranked' && [0, 1, 2].map((i) => <rect key={i} x={80 + plateWidth(tier, label) / 2 - 13 - (2 - i) * 7 - 5} y="176" width="5" height="10" fill={spec.color} opacity={i < PIPS[division ?? 'III'] ? 1 : .28} />)}
    </g>}
  </svg>
}

// Approximate plate widths from the Kit (Russo One 14px, 1.12 tracking, 12px padding, pips 19px + 8 gap).
function plateWidth(tier: RankTier, label: string) {
  if (tier === 'unranked') return 116
  if (tier === 'grandmaster') return 195
  return Math.round(label.length * 10.6 + 24 + 27)
}
