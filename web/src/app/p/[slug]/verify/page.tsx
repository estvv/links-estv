'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/api'
import { Button } from '@/components'

export default function PinVerifyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params)
  const router = useRouter()

  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [accentColor, setAccentColor] = useState('#374151')

  useEffect(() => {
    const fetchPortal = async () => {
      try {
        const data = await api.getPublicPortal(slug)
        console.log('Portal data:', data)
        if ('accentColor' in data) {
          setAccentColor(data.accentColor)
        }
      } catch (err) {
        console.error('Error fetching portal:', err)
      }
    }
    fetchPortal()
  }, [slug])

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
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="max-w-sm w-full">
        <div className="bg-white rounded-lg border border-neutral-200 p-6 sm:p-8">
            <h2 className="text-lg font-semibold text-black text-center mb-2">
              Enter PIN
            </h2>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-600 text-center">{error}</p>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <input
                type="password"
                inputMode="numeric"
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
                className="w-full text-center text-xl font-medium tracking-[0.5em] border border-neutral-200 rounded-lg p-3 focus:outline-none focus:border-neutral-400 bg-white text-black"
                placeholder="····"
                maxLength={8}
                disabled={isLoading}
                autoFocus
              />

              <Button
                type="submit"
                size="lg"
                disabled={isLoading || pin.length < 4}
                className="w-full mt-4"
                color={accentColor}
              >
                {isLoading ? 'Verifying...' : 'Access Project'}
              </Button>
            </form>
          </div>
        </div>
    </div>
  )
}