import { Link } from 'react-router'
import { Eraser, Home, LogOut, Pencil, RefreshCw, Settings } from 'lucide-react'
import { Modal } from '../../components/Modal'

/**
 * Phone pad extras (M/05, 6-column pad): NOTES ends row 1, ERASE and ≡ end row 2.
 * NOTES and ERASE are one tap; ≡ opens the tools sheet.
 */
export function PadExtras({ disabled, pencil, erase, toggleNotes, openTools, toolsLabel = 'Tools: match menu, resync, home and leave' }: { disabled: boolean; pencil: boolean; erase: () => void; toggleNotes: () => void; openTools: () => void; toolsLabel?: string }) {
  return <>
    <button type="button" className={`pad-key pad-notes${pencil ? ' is-on' : ''}`} disabled={disabled} aria-pressed={pencil} aria-label={`Notes, ${pencil ? 'on' : 'off'}`} onClick={toggleNotes}><Pencil size={18} aria-hidden="true" /><span>NOTES</span></button>
    <button type="button" className="pad-key pad-erase" disabled={disabled} aria-label="Erase" onClick={erase}><Eraser size={18} aria-hidden="true" /><span>ERASE</span></button>
    <button type="button" className="pad-key pad-tools" aria-haspopup="dialog" aria-label={toolsLabel} onClick={openTools}><span aria-hidden="true">≡</span></button>
  </>
}

/** Phone tools sheet (M/06 bottom sheet): match menu, resync, home, then Leave (red, last; still confirms). */
export function ToolsSheet({ onClose, menu, resync, forfeit, forfeitLabel, busy }: { onClose: () => void; menu?: () => void; resync?: () => void; forfeit: () => void; forfeitLabel: string; busy: boolean }) {
  const run = (action: () => void) => () => { onClose(); action() }
  return <Modal title="TOOLS" onClose={onClose}>
    <div className="tools-grid">
      {menu && <button type="button" className="tools-btn" onClick={run(menu)} aria-label="Match menu"><Settings size={20} /> MATCH MENU</button>}
      {resync && <button type="button" className="tools-btn" onClick={run(resync)} aria-label="Resync boards"><RefreshCw size={20} /> RESYNC</button>}
      <Link to="/" className="tools-btn" aria-label="SUDUEL home"><Home size={20} /> HOME</Link>
    </div>
    <button type="button" className="button button-red tools-leave" disabled={busy} onClick={run(forfeit)} aria-label={forfeitLabel}><LogOut size={18} /> {forfeitLabel.toUpperCase()}</button>
  </Modal>
}
