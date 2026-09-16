import type { ReactNode } from 'react'

interface BigButtonProps {
  children: ReactNode
  onClick: () => void
  variant?: 'primary' | 'secondary' | 'accent' | 'ghost'
  fullWidth?: boolean
  disabled?: boolean
  icon?: ReactNode
}

export function BigButton({ children, onClick, variant = 'primary', fullWidth, disabled, icon }: BigButtonProps) {
  const classNames = ['big-button', `big-button--${variant}`, fullWidth ? 'big-button--full' : ''].filter(Boolean).join(' ')

  return (
    <button type="button" className={classNames} onClick={onClick} disabled={disabled}>
      {icon}
      <span>{children}</span>
    </button>
  )
}
