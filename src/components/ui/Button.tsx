import type { ButtonHTMLAttributes } from 'react'
import { buttonClass, type ButtonSize, type ButtonTone } from './kit'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { tone?: ButtonTone; size?: ButtonSize }

/** V3 / Button: Blue, Red, Gold or Ghost with a hard 5px drop. Use buttonClass() for links. */
export function Button({ tone = 'blue', size = 'md', className = '', type = 'button', ...rest }: Props) {
  return <button type={type} className={buttonClass(tone, size, className)} {...rest} />
}
