'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import { api, PublicPortal } from '@/lib/api'
import { ExternalLink } from 'lucide-react'
import { LinkLogo } from '@/components/LinkLogo'
import { getThemeStyle, resetThemeColor } from '@/lib/theme'

const DEFAULT_COLOR = '#64748b'

export default function PublicProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params)
  const router = useRouter()

  const [project, setProject] = useState<PublicPortal | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    return () => resetThemeColor()
  }, [])

  useEffect(() => {
    const fetchProject = async () => {
      try {
        const data = await api.getPublicPortal(slug)

        if ('requiresPin' in data && data.requiresPin) {
          router.push(`/p/${slug}/verify`)
          return
        }

        const portal = data as PublicPortal
        setProject(portal)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load project')
      } finally {
        setIsLoading(false)
      }
    }

    fetchProject()
  }, [slug, router])

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="h-6 w-48 bg-neutral-100 rounded" />
          <div className="w-full max-w-lg space-y-3">
            <div className="h-14 bg-neutral-100 rounded-lg" />
            <div className="h-14 bg-neutral-100 rounded-lg" />
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <div className="bg-white rounded-lg border border-neutral-200 p-8 text-center max-w-md">
          <h1 className="text-lg font-semibold text-black mb-2">Project not found</h1>
          <p className="text-neutral-500 text-sm">{error}</p>
        </div>
      </div>
    )
  }

  if (!project) return null

  const accentColor = project.accentColor || DEFAULT_COLOR
  const themeStyle = getThemeStyle(accentColor)

  return (
    <div style={themeStyle}>
      <div
        className="h-2"
        style={{ backgroundColor: accentColor }}
      />
      <div className="min-h-screen py-8 sm:py-12 px-6">
      <div className="max-w-lg mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-lg font-semibold text-black">
            {project.projectName}
          </h1>
        </div>

        {project.links.length > 0 ? (
          <div className="space-y-3">
            {project.links.map((link) => (
              <a
                key={link.id}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-3 sm:gap-4 bg-white rounded-lg border border-neutral-200 p-3 sm:p-4 hover:bg-neutral-50 transition-colors"
              >
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: accentColor + '20' }}>
                   <LinkLogo url={link.url} className="w-4 h-4 sm:w-5 sm:h-5" accentColor={project.accentColor || DEFAULT_COLOR} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-black truncate text-sm sm:text-base">
                    {link.label}
                  </p>
                  <p className="text-xs text-neutral-400 truncate">
                    {link.url}
                  </p>
                </div>
                <ExternalLink className="w-4 h-4 text-neutral-400 group-hover:text-neutral-600 transition-colors flex-shrink-0" />
              </a>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-lg border border-neutral-200 p-8 text-center">
            <p className="text-neutral-500 text-sm">No links available</p>
          </div>
        )}

        <footer className="mt-10 text-center">
          <p className="text-xs text-neutral-400">
            Powered by{' '}
            <a
              href="/"
              className="font-medium hover:underline"
              style={{ color: accentColor }}
            >
              Shareo
            </a>
          </p>
        </footer>
      </div>
    </div>
    </div>
  )
}