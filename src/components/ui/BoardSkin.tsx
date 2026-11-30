import type { ReactNode } from 'react'
import { BOARD_SKINS, type BoardSkinId } from './kit'

// V3 / Board Skin: restyles the frame, cells and digit colors of whatever board it wraps.
/** Wraps a SudokuGrid (or any .sudoku-board) and applies the skin's frame, cell and digit tokens. */
export function BoardSkin({ skin = 'classic', children, className = '' }: { skin?: BoardSkinId; children: ReactNode; className?: string }) {
  return <div className={`board-skin skin-${skin}${className ? ` ${className}` : ''}`} data-skin={skin}>{children}</div>
}

// A fixed, valid-looking sample used for previews (Locker, Shop). 0 = empty; negative = player entry.
const SAMPLE = [
  0, 0, 4, 6, -7, 0, 0, 1, -2,
  0, -7, 2, 0, 0, 0, 3, -4, 0,
  -1, 9, 0, 0, 4, -2, 0, 0, 0,
  0, 0, 0, -7, 6, 0, 0, 2, -3,
  0, 2, -6, 0, 0, 0, 7, -9, 0,
  -7, 1, 0, 0, 2, -4, 8, 0, 0,
  0, 0, 0, 5, -3, 0, 0, 0, 4,
  0, 8, -7, 0, 0, 0, 6, -3, 0,
  3, -4, 0, 0, 0, 6, -1, 0, 0,
]

/**
 * Static, non-interactive 9×9 board for previews and decoration.
 * `values`: 81 numbers, 0 = empty, negative = player entry. `selected` outlines one cell.
 */
export function MiniBoard({ values = SAMPLE, selected, label, className = '' }: { values?: number[]; selected?: number; label?: string; className?: string }) {
  return <div className={`sudoku-board preview-board${className ? ` ${className}` : ''}`} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
    {Array.from({ length: 9 }, (_, row) => <div className="sudoku-row" key={row}>{Array.from({ length: 9 }, (_, col) => {
      const index = row * 9 + col, value = values[index] ?? 0
      return <span key={col} className={`sudoku-cell ${value < 0 ? 'entered' : 'given'}${index === selected ? ' selected' : ''}${col === 2 || col === 5 ? ' box-right' : ''}${row === 2 || row === 5 ? ' box-bottom' : ''}`}>{value ? Math.abs(value) : ''}</span>
    })}</div>)}
  </div>
}

/** Static, non-interactive skin preview board for collections and shop shelves. */
export function BoardSkinPreview({ skin, label }: { skin: BoardSkinId; label?: string }) {
  return <BoardSkin skin={skin} className="skin-preview"><MiniBoard label={label ?? `${BOARD_SKINS[skin].name} board skin preview`} /></BoardSkin>
}
