'use client'

import Link from 'next/link'

interface NavbarProps {
  title?: string
  action?: React.ReactNode
}

export function Navbar({ title, action }: NavbarProps) {
  return (
    <header className="relative bg-white rounded-2xl border border-gray-200 shadow-sm px-6 py-3 flex items-center justify-between mb-8">
      <Link href="/" className="text-lg font-semibold text-gray-900">
        Shareo
      </Link>

      {title && (
        <span className="absolute left-1/2 -translate-x-1/2 text-sm font-medium text-gray-500">
          {title}
        </span>
      )}

      {action ? action : (
        <Link
          href="/dashboard"
          className="px-4 py-2 text-sm font-medium bg-brand-600 hover:bg-brand-700 text-white rounded-xl transition-colors"
        >
          Dashboard
        </Link>
      )}
    </header>
  )
}