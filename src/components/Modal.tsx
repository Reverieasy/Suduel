import { useEffect, useId, useRef, type ReactNode } from 'react'

export type ModalTone = 'edge' | 'blue' | 'red' | 'gold' | 'green'

/** V3 / Modal Header: Russo title plus a square close key. */
export function ModalHeader({ id, title, onClose }: { id?: string; title: ReactNode; onClose: () => void }) {
  return <div className="modal-heading"><h2 id={id}>{title}</h2><button className="modal-close" onClick={onClose} aria-label="Close dialog"><img src="/v3/icon-x.svg" width="16" height="16" alt="" /></button></div>
}

/**
 * V3 modal: panel with a 3px tone border and a hard 12px offset shadow (no blur).
 * With `mobileSheet`, it docks to the bottom as a sheet with a grab handle on small screens.
 */
export function Modal({ title, children, onClose, mobileSheet = true, tone = 'edge' }: { title: string; children: ReactNode; onClose: () => void; mobileSheet?: boolean; tone?: ModalTone }) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const dialog = ref.current!
    const previous = document.activeElement as HTMLElement | null
    dialog.showModal()
    return () => { dialog.close(); previous?.focus() }
  }, [])
  return <dialog ref={ref} className={`modal modal-${tone}${mobileSheet ? ' mobile-sheet' : ''}`} aria-labelledby={titleId} onCancel={(event) => { event.preventDefault(); onClose() }}>
    {mobileSheet && <span className="sheet-handle" aria-hidden="true" />}
    <ModalHeader id={titleId} title={title} onClose={onClose} />
    {children}
  </dialog>
}
