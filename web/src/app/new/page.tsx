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
      })
      router.push(`/editor/${project.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create project')
      setIsLoading(false)
    }
  }

  return (
    <>
      <div className="py-8 px-6">
        <Navbar title="New Project" action={
          <Link href="/dashboard">
            <Button size="sm">
              Dashboard
            </Button>
          </Link>
        } />
      </div>

      <div className="px-6 pb-8">
        <div className="max-w-md mx-auto">
          <div className="bg-white rounded-lg border border-neutral-200 p-6 sm:p-8">
            <h1 className="text-xl font-bold text-black mb-1">Create Project</h1>
            <p className="text-neutral-400 text-sm mb-6">Share links with your clients</p>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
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
              <p className="text-xs text-neutral-400 -mt-2">
                Clients will need this PIN to access the project
              </p>

              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-black">
                  Accent Color
                </label>
                <ColorPicker value={accentColor} onChange={setAccentColor} />
              </div>

              <div className="flex gap-3 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  className="flex-1"
                  onClick={() => router.push('/dashboard')}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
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
    </>
  )
}