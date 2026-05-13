'use client'

import { useState, use } from 'react'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/api'

export default function PinVerifyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params)
  const router = useRouter()

  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    if (pin.length < 4 || pin.length > 8) {
      setError('PIN must be 4-8 digits')
      setIsLoading(false)
      return
    }

    try {
      const result = await api.verifyPin(slug, pin)
      if (result.valid) {
        router.push(`/p/${slug}`)
      } else {
        setError(result.error || 'Invalid PIN')
        setPin('')
      }
    } catch {
      setError('Invalid PIN. Please try again.')
      setPin('')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="max-w-sm w-full">
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-8">
            <h2 className="text-xl font-semibold text-gray-900 text-center mb-2">
              Enter PIN
            </h2>
            <p className="text-gray-600 text-center text-sm mb-6">
              This project is protected. Enter the PIN to access it.
            </p>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl">
                <p className="text-sm text-red-600 text-center">{error}</p>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <input
                type="password"
                inputMode="numeric"
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
                className="w-full text-center text-2xl font-bold tracking-[0.5em] border border-gray-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 bg-white text-gray-900"
                placeholder="····"
                maxLength={8}
                disabled={isLoading}
                autoFocus
              />

              <button
                type="submit"
                disabled={isLoading || pin.length < 4}
                className="w-full mt-4 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium py-2.5 px-4 rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2"
              >
                {isLoading ? 'Verifying...' : 'Access Project'}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-gray-500">
              Don&apos;t have the PIN? Contact the person who shared this link with you.
            </p>
          </div>
        </div>
    </div>
  )
}