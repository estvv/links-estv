'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { api } from '@/lib/api'
import { Button, Input, Navbar } from '@/components'
import { ColorPicker } from '@/components/ColorPicker'
import { PRESET_COLORS } from '@/lib/theme'

export default function NewProjectPage() {
  const router = useRouter()
  
  const [projectName, setProjectName] = useState('')
  const [pin, setPin] = useState('')
  const [accentColor, setAccentColor] = useState(PRESET_COLORS[0].hex)
  const [recoveryEmail, setRecoveryEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!pin || pin.length < 4 || pin.length > 8) {
      setError('PIN must be 4-8 digits')
      return
    }
    
    setError('')
    setIsLoading(true)

    try {
      const project = await api.createProject({
        projectName,
        pin,
        accentColor,
        recoveryEmail: recoveryEmail || undefined,
      })
      router.push(`/editor/${project.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create project')
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-4 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto">
        <Navbar title="New Project" action={
          <Link href="/dashboard">
            <Button variant="secondary" size="sm">
              Dashboard
            </Button>
          </Link>
        } />

        <div className="max-w-md mx-auto">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Create Project</h1>
            <p className="text-gray-500 mb-8">Share links with your clients</p>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl">
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <Input
                label="Project Name"
                placeholder="e.g., Client Onboarding"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                required
              />

              <Input
                type="password"
                label="PIN (4-8 digits)"
                placeholder="e.g., 1234"
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
                maxLength={4}
                required
              />
              <p className="text-xs text-gray-500 -mt-3">
                Clients will need this PIN to access the project
              </p>

              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-gray-700">
                  Accent Color
                </label>
                <ColorPicker value={accentColor} onChange={setAccentColor} />
              </div>

              <Input
                type="email"
                label="Recovery Email (optional)"
                placeholder="you@example.com"
                value={recoveryEmail}
                onChange={(e) => setRecoveryEmail(e.target.value)}
              />
              <p className="text-xs text-gray-500 -mt-3">
                We&apos;ll send your admin link here if you lose it
              </p>

              <div className="flex gap-3 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  className="flex-1"
                  onClick={() => router.push('/dashboard')}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  className="flex-1"
                  disabled={isLoading || !projectName || !pin || pin.length < 4}
                >
                  {isLoading ? 'Creating...' : 'Create Project'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}