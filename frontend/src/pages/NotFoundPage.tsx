import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-black mb-4">
          404
        </h1>
        <p className="text-neutral-500 text-sm mb-6">
          This page doesn&apos;t exist.
        </p>
        <Link
          to="/"
          className="inline-flex items-center justify-center font-medium rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-50 hover:border-neutral-300 transition-colors py-2 px-4 text-sm"
        >
          Go home
        </Link>
      </div>
    </div>
  )
}