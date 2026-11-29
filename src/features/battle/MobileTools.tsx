import { Link } from 'react-router'
import { Eraser, Home, LogOut, Pencil, RefreshCw, Settings } from 'lucide-react'
import { Modal } from '../../components/Modal'

/** The pad's 10th key on phones (M/05 "≡"): opens the tools sheet. */
export function ToolsKey({ onOpen, pencil }: { onOpen: () => void; pencil: boolean }) {
  return <button type="button" className={`pad-tools${pencil ? ' is-on' : ''}`} aria-haspopup="dialog" aria-label={`Tools: erase, notes${pencil ? ' (on)' : ''} and match options`} onClick={onOpen}><span aria-hidden="true">≡</span></button>
}

/**
 * Phone tools sheet (M/05 + M/06 bottom sheet). Holds what the desktop dock shows inline:
 * erase, notes, match menu, resync, home and leave. Leave stays last, apart, and still opens the forfeit confirmation.
 */
export function ToolsSheet({ onClose, disabled, pencil, erase, toggleNotes, menu, resync, forfeit, forfeitLabel, busy }: {
  onClose: () => void; disabled: boolean; pencil: boolean; erase: () => void; toggleNotes: () => void
  menu?: () => void; resync?: () => void; forfeit: () => void; forfeitLabel: string; busy: boolean
}) {
  const run = (action: () => void) => () => { onClose(); action() }
  return <Modal title="TOOLS" onClose={onClose}>
    <div className="tools-grid">
      <button type="button" className="tools-btn" disabled={disabled} onClick={run(erase)}><Eraser size={20} /> ERASE</button>
      <button type="button" className={`tools-btn${pencil ? ' is-on' : ''}`} disabled={disabled} aria-pressed={pencil} onClick={run(toggleNotes)}><Pencil size={20} /> NOTES {pencil ? 'ON' : 'OFF'}</button>
      {menu && <button type="button" className="tools-btn" onClick={run(menu)} aria-label="Match menu"><Settings size={20} /> MATCH MENU</button>}
      {resync && <button type="button" className="tools-btn" onClick={run(resync)} aria-label="Resync boards"><RefreshCw size={20} /> RESYNC</button>}
      <Link to="/" className="tools-btn" aria-label="SUDUEL home"><Home size={20} /> HOME</Link>
    </div>
    <button type="button" className="button button-red tools-leave" disabled={busy} onClick={run(forfeit)} aria-label={forfeitLabel}><LogOut size={18} /> {forfeitLabel.toUpperCase()}</button>
  </Modal>
}
