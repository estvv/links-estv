'use client'

import { cn } from '@/lib/utils'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'main' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  color?: string
}

export function Button({
  children,
  variant = 'main',
  size = 'md',
  className,
  disabled,
  color,
  style,
  ...props
}: ButtonProps) {
  const baseStyles = 'inline-flex items-center justify-center font-medium rounded-lg transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed'

  const variants = {
    main: 'border border-neutral-200 text-neutral-700 hover:bg-neutral-50 hover:border-neutral-300',
    ghost: 'bg-transparent hover:bg-neutral-100 text-neutral-600',
  }

  const sizes = {
    sm: 'px-3 py-1.5 text-xs min-h-[32px]',
    md: 'px-4 py-2 text-sm min-h-[36px]',
    lg: 'px-6 py-2.5 text-sm min-h-[40px]',
  }

  if (color) {
    return (
      <button
        className={cn(baseStyles, 'border-2 hover:bg-[var(--btn-color)]', sizes[size], className)}
        disabled={disabled}
        style={{ 
          ...style, 
          borderColor: color,
          color: color,
          '--btn-color': `${color}15`,
        } as React.CSSProperties}
        {...props}
      >
        {children}
      </button>
    )
  }

  return (
    <button
      className={cn(baseStyles, variants[variant], sizes[size], className)}
      disabled={disabled}
      style={style}
      {...props}
    >
      {children}
    </button>
  )
}