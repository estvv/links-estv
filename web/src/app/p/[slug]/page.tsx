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
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="h-7 w-56 bg-gray-200 rounded-lg" />
          <div className="w-full max-w-sm space-y-3">
            <div className="h-16 bg-gray-200 rounded-2xl" />
            <div className="h-16 bg-gray-200 rounded-2xl" />
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8 text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Project not found</h1>
          <p className="text-gray-600">{error}</p>
        </div>
      </div>
    )
  }

  if (!project) return null

  const accentColor = project.accentColor || DEFAULT_COLOR
  const themeStyle = getThemeStyle(accentColor)

  return (
    <div style={themeStyle}>
      <div className="min-h-screen py-6 sm:py-12 px-4 bg-gray-50">
      <div className="max-w-lg mx-auto">
        <div className="text-center mb-10">
          <h1 className="text-2xl font-bold text-gray-900">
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
                className="group flex items-center gap-3 sm:gap-4 bg-white rounded-2xl shadow-sm border border-gray-200 p-3 sm:p-4 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
              >
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gray-100 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                   <LinkLogo url={link.url} className="w-5 h-5 sm:w-6 sm:h-6" accentColor={project.accentColor || DEFAULT_COLOR} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900 truncate text-base sm:text-lg">
                    {link.label}
                  </p>
                  <p className="text-sm text-gray-500 truncate">
                    {link.url}
                  </p>
                </div>
                <ExternalLink className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400 group-hover:text-gray-600 transition-colors flex-shrink-0" />
              </a>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8 text-center">
            <p className="text-gray-500">No links available</p>
          </div>
        )}

        <footer className="mt-12 text-center">
          <p className="text-sm text-gray-400">
            Powered by{' '}
            <a
              href="/"
              className="font-medium hover:underline text-brand-600"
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