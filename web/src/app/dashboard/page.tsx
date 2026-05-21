'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { api, getStoredProjectIds, Portal } from '@/lib/api'
import { Button, Navbar, Modal } from '@/components'
import { Plus, ExternalLink, Trash2, Copy, Folder } from 'lucide-react'
import { getPortalUrl, copyToClipboard, formatDate } from '@/lib/utils'

export default function DashboardPage() {
  const [projects, setProjects] = useState<Portal[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [showDelete, setShowDelete] = useState<string | null>(null)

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
    try {
      await api.deleteProject(id)
      setProjects(projects.filter(p => p.id !== id))
      setShowDelete(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete project')
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen py-8 px-6">
        <Navbar title="Projects" />
        <div className="max-w-2xl mx-auto mt-8">
          <div className="h-32 bg-neutral-100 rounded-lg animate-pulse" />
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="py-8 px-6">
        <Navbar title="Projects" action={
          <Link href="/new">
            <Button size="sm">
              <Plus className="w-4 h-4 mr-1.5" />
              New Project
            </Button>
          </Link>
        } />
      </div>

      <div className="px-6 pb-8">
        <div className="max-w-2xl mx-auto">
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {projects.length === 0 ? (
            <div className="bg-white rounded-lg border border-neutral-200 p-8 sm:p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-6 rounded-lg bg-neutral-50 flex items-center justify-center">
                <Folder className="w-8 h-8 text-neutral-400" />
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold text-black mb-3">
                No projects yet
              </h2>
              <Link href="/new">
                <Button size="md">
                  <Plus className="w-4 h-4 mr-2" />
                  Create
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {projects.map((project) => (
                <div
                  key={project.id}
                  className="group rounded-2xl shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden"
                  style={{ backgroundColor: `${project.accentColor || '#374151'}10` }}
                >
                  <Link
                    href={`/editor/${project.id}`}
                    className="block p-6"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <div
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: project.accentColor || '#374151' }}
                      />
                      <h3 className="text-xl font-bold text-neutral-900">
                        {project.projectName}
                      </h3>
                    </div>
                    <p className="text-sm text-neutral-500 ml-4">
                      {project.links?.length || 0} links · Created {formatDate(project.createdAt)}
                    </p>
                  </Link>

                  <div className="flex items-center gap-2 px-6 pb-6">
                    <div className="flex-1 flex items-center gap-2 px-4 py-3 bg-white/60 backdrop-blur-sm rounded-xl">
                      <code className="flex-1 text-sm text-neutral-600 font-mono truncate">
                        {getPortalUrl(project.slug)}
                      </code>
                      <button
                        onClick={() => handleCopyLink(project.slug)}
                        className="p-2 text-neutral-400 hover:text-neutral-700 transition-colors rounded-lg hover:bg-white/80"
                        title="Copy link"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleOpenPreview(project.slug)}
                        className="p-2 text-neutral-400 hover:text-neutral-700 transition-colors rounded-lg hover:bg-white/80"
                        title="Open preview"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </button>
                       <button
                        onClick={() => setShowDelete(project.id)}
                        className="p-2 text-neutral-400 hover:text-red-400 hover:bg-red-50/50 transition-colors rounded-lg"
                        title="Delete project"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                   </div>
                 </div>
               ))}
            </div>
          )}
        </div>
      </div>

      <Modal isOpen={!!showDelete} onClose={() => setShowDelete(null)} title="Delete Project">
        <div className="flex gap-3">
          <Button variant="ghost" className="flex-1" onClick={() => setShowDelete(null)}>
            Cancel
          </Button>
          <Button className="flex-1 text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300" onClick={() => showDelete && handleDeleteProject(showDelete)}>
            Delete Project
          </Button>
        </div>
      </Modal>
    </>
  )
}