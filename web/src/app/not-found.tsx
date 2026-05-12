import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          404
        </h1>
        <p className="text-gray-600 mb-8">
          This page doesn&apos;t exist.
        </p>
        <Link
          href="/"
          className="bg-brand-600 hover:bg-brand-700 text-white font-medium py-2 px-4 rounded-xl transition-colors"
        >
          Go home
        </Link>
      </div>
    </div>
  )
}