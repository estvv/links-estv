'use client'

import Link from 'next/link'

interface NavbarProps {
  title?: string
  action?: React.ReactNode
}

export function Navbar({ title, action }: NavbarProps) {
  return (
    <header className="px-4 sm:px-6 py-3 flex items-center justify-between">
      <Link href="/" className="text-lg font-semibold text-black whitespace-nowrap">
        Shareo
      </Link>

      <div className="hidden sm:block absolute left-1/2 -translate-x-1/2">
        {title && (
          <span className="text-sm font-medium text-neutral-400">
            {title}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {title && (
          <span className="sm:hidden text-sm font-medium text-neutral-400 truncate max-w-[120px]">
            {title}
          </span>
        )}
        {action ? action : (
          <Link
            href="/dashboard"
            className="px-3 sm:px-4 py-2 text-sm font-medium border border-neutral-200 text-neutral-700 rounded-lg hover:bg-neutral-50 transition-colors"
          >
            Dashboard
          </Link>
        )}
      </div>
    </header>
  )
}