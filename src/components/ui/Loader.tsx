/** V3 / 37 Loading: a 3×3 grid that fills cell by cell, plus a per-route label (e.g. "LOADING ROOM…"). */
export function Loader({ label, detail = 'FILLING THE GRID', fullscreen = true }: { label: string; detail?: string; fullscreen?: boolean }) {
  return <div className={`v3-loader${fullscreen ? ' is-page' : ''}`} role="status" aria-live="polite">
    <span className="loader-grid" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} style={{ animationDelay: `${i * 0.14}s` }} />)}</span>
    <strong>{label}</strong>
    <small>{detail}</small>
  </div>
}
