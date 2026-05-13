'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { api, getStoredProjectIds, Portal } from '@/lib/api'
import { Button, Navbar } from '@/components'
import { Plus, ExternalLink, Trash2, Copy, Folder } from 'lucide-react'
import { getPortalUrl, copyToClipboard, formatDate } from '@/lib/utils'

export default function DashboardPage() {
  const [projects, setProjects] = useState<Portal[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchProjects = async () => {
      const stored = getStoredProjectIds()
      
      if (stored.length === 0) {
        setProjects([])
        setIsLoading(false)
        return
      }

      try {
        const results = await Promise.all(
          stored.map(id => api.getProject(id).catch(() => null))
        )
        setProjects(results.filter((p): p is Portal => p !== null))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load projects')
      } finally {
        setIsLoading(false)
      }
    }

    fetchProjects()
  }, [])

  const handleCopyLink = async (slug: string) => {
    await copyToClipboard(getPortalUrl(slug))
  }

  const handleOpenPreview = (slug: string) => {
    window.open(getPortalUrl(slug), '_blank', 'noopener,noreferrer')
  }

  const handleDeleteProject = async (id: string) => {
    if (!confirm('Are you sure you want to delete this project? This cannot be undone.')) return
    
    try {
      await api.deleteProject(id)
      setProjects(projects.filter(p => p.id !== id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete project')
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 py-4 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm px-6 py-3 flex items-center justify-between animate-pulse mb-8">
            <div className="h-6 w-24 bg-gray-200 rounded" />
            <div className="h-8 w-20 bg-gray-200 rounded" />
          </div>
          <div className="h-32 bg-gray-200 rounded-2xl animate-pulse" />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-4 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto">
        <Navbar title="Projects" action={
          <Link href="/new">
            <Button variant="primary" size="sm">
              <Plus className="w-4 h-4 mr-1.5" />
              New Project
            </Button>
          </Link>
        } />

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        {projects.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8 sm:p-12 text-center">
            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-brand-100 flex items-center justify-center">
              <Folder className="w-10 h-10 text-brand-600" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              No projects yet
            </h2>
            <Link href="/new">
              <Button variant="primary" size="lg">
                <Plus className="w-4 h-4 mr-2" />
                Create
              </Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            <h1 className="text-2xl font-bold text-gray-900">My Projects</h1>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {projects.map((project) => (
                <div
                  key={project.id}
                  className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden hover:border-brand-300 hover:shadow-md transition-all duration-200"
                >
                  <div
                    className="h-2"
                    style={{ backgroundColor: project.accentColor || '#374151' }}
                  />
                  <Link
                    href={`/editor/${project.id}`}
                    className="block p-5 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold text-gray-900 truncate">
                          {project.projectName}
                        </h3>
                        <p className="text-sm text-gray-500">
                          {formatDate(project.createdAt)}
                        </p>
                      </div>
                    </div>
                  </Link>

                  <div className="px-5 pb-5 space-y-4">
                    <div className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg">
                      <code className="flex-1 text-xs text-gray-600 truncate">
                        {getPortalUrl(project.slug)}
                      </code>
                      <button
                        onClick={() => handleCopyLink(project.slug)}
                        className="p-2 text-gray-400 hover:text-brand-600 transition-colors rounded-lg hover:bg-gray-100"
                        title="Copy link"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleOpenPreview(project.slug)}
                        className="p-2 text-gray-400 hover:text-brand-600 transition-colors rounded-lg hover:bg-gray-100"
                        title="Open preview"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">
                        {project.links?.length || 0} links
                      </span>
                      <button
                        onClick={() => handleDeleteProject(project.id)}
                        className="p-2 text-gray-400 hover:text-red-600 transition-colors rounded-lg hover:bg-gray-100"
                        title="Delete project"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}