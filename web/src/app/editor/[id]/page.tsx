'use client'

import { useState, useEffect, use, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { api, Portal, PortalLink, saveProject, getAdminToken } from '@/lib/api'
import { getPortalUrl, copyToClipboard } from '@/lib/utils'
import { Modal, Button, Input, Navbar } from '@/components'
import { ColorPicker } from '@/components/ColorPicker'
import { LinkLogo } from '@/components/LinkLogo'
import { ArrowLeft, Check, Copy, Plus, Trash2, ExternalLink, Lock, RefreshCw, Palette, Pencil } from 'lucide-react'
import { getThemeStyle, resetThemeColor } from '@/lib/theme'

const DEFAULT_COLOR = '#64748b'

function EditorContent({ id }: { id: string }) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [project, setProject] = useState<Portal | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [error, setError] = useState('')

  const [projectName, setProjectName] = useState('')
  const [pin, setPin] = useState('')
  const [accentColor, setAccentColor] = useState(DEFAULT_COLOR)
  const [links, setLinks] = useState<PortalLink[]>([])
  const [copied, setCopied] = useState(false)

  const [showAddLink, setShowAddLink] = useState(false)
  const [showEditLink, setShowEditLink] = useState<string | null>(null)
  const [showSettings, setShowSettings] = useState(false)
  const [showDelete, setShowDelete] = useState(false)
  const [showRegenerate, setShowRegenerate] = useState(false)
  const [showDeleteLink, setShowDeleteLink] = useState<string | null>(null)

  const [newLinkLabel, setNewLinkLabel] = useState('')
  const [newLinkUrl, setNewLinkUrl] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    return () => resetThemeColor()
  }, [])

  useEffect(() => {
    const fetchProject = async () => {
      // Check for token in URL params (for shareable admin links)
      const tokenParam = searchParams.get('token')
      if (tokenParam) {
        saveProject(id, tokenParam)
        // Clean up URL
        window.history.replaceState({}, '', `/editor/${id}`)
      }

      const adminToken = getAdminToken(id)
      if (!adminToken) {
        setNotFound(true)
        setIsLoading(false)
        return
      }

      try {
        const data = await api.getProject(id)
        if (!data) {
          setNotFound(true)
          return
        }
        setProject(data)
        setProjectName(data.projectName)
        const color = data.accentColor || DEFAULT_COLOR
        setAccentColor(color)
        setLinks(data.links)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load project')
        setNotFound(true)
      } finally {
        setIsLoading(false)
      }
    }

    fetchProject()
  }, [id, searchParams])

  const handleCopyLink = async () => {
    if (!project) return
    await copyToClipboard(getPortalUrl(project.slug))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleOpenPreview = () => {
    if (!project) return
    window.open(getPortalUrl(project.slug), '_blank', 'noopener,noreferrer')
  }

  const handleRegenerateSlug = async () => {
    if (!project) return
    try {
      const newSlug = await api.regenerateSlug(id)
      setProject({ ...project, slug: newSlug })
      setShowRegenerate(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to regenerate link')
    }
  }

  const handleSaveSettings = async () => {
    setIsSaving(true)
    setError('')

    try {
      const data = await api.updateProject(id, {
        projectName,
        pin: pin && /^\d{4}$/.test(pin) ? pin : undefined,
        accentColor,
      })
      setProject(data)
      setPin('')
      setShowSettings(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings')
    } finally {
      setIsSaving(false)
    }
  }

  const openAddLinkModal = () => {
    setNewLinkLabel('')
    setNewLinkUrl('')
    setShowAddLink(true)
  }

  const openEditLinkModal = (link: PortalLink) => {
    setNewLinkLabel(link.label)
    setNewLinkUrl(link.url)
    setShowEditLink(link.id)
  }

  const handleAddLink = async () => {
    if (!newLinkLabel || !newLinkUrl) return

    try {
      const link = await api.addLink(id, { label: newLinkLabel, url: newLinkUrl })
      setLinks([...links, link])
      setShowAddLink(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add link')
    }
  }

  const handleEditLink = async () => {
    if (!showEditLink || !newLinkLabel || !newLinkUrl) return

    try {
      const link = await api.updateLink(id, showEditLink, { label: newLinkLabel, url: newLinkUrl })
      setLinks(links.map(l => l.id === showEditLink ? link : l))
      setShowEditLink(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update link')
    }
  }

  const handleDeleteLink = async () => {
    if (!showDeleteLink) return
    try {
      await api.deleteLink(id, showDeleteLink)
      setLinks(links.filter(l => l.id !== showDeleteLink))
      setShowDeleteLink(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete link')
    }
  }

  const handleDelete = async () => {
    try {
      await api.deleteProject(id)
      router.push('/dashboard')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete project')
    }
  }

  const themeStyle = getThemeStyle(accentColor)

  if (isLoading) {
    return (
      <div style={themeStyle}>
        <div className="min-h-screen bg-gray-50 py-4 px-4 sm:px-6">
          <div className="max-w-5xl mx-auto">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm px-6 py-3 flex items-center justify-between mb-8 animate-pulse">
              <div className="h-6 w-24 bg-gray-200 rounded" />
            </div>
            <div className="h-8 w-48 bg-gray-200 rounded mb-4" />
            <div className="h-32 bg-gray-200 rounded-2xl mb-6" />
            <div className="h-64 bg-gray-200 rounded-2xl" />
          </div>
        </div>
      </div>
    )
  }

  if (notFound) {
    return (
      <div style={themeStyle}>
        <div className="min-h-screen bg-gray-50 py-4 px-4 sm:px-6">
          <div className="max-w-5xl mx-auto">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-12 text-center max-w-md mx-auto">
              <h2 className="text-xl font-semibold text-gray-900 mb-2">Project Not Found</h2>
              <p className="text-gray-600 mb-6">
                This project doesn&apos;t exist or you don&apos;t have access to edit it.
              </p>
              <Link href="/dashboard">
                <Button variant="primary">Go to Dashboard</Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={themeStyle}>
      <div className="min-h-screen bg-gray-50 py-4 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto">
        <Navbar title="Editor" action={
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => setShowSettings(true)}>
              <Palette className="w-4 h-4 mr-1.5" />
              Settings
            </Button>
            <Button variant="secondary" size="sm" onClick={handleOpenPreview}>
              <ExternalLink className="w-4 h-4 mr-1.5" />
              Preview
            </Button>
          </div>
        } />

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        <div className="mb-6">
          <button
            onClick={() => router.push('/dashboard')}
            className="p-2 -ml-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors mb-2"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-2xl font-bold text-gray-900">{projectName}</h1>
          <p className="text-sm text-gray-500">{links.length} links</p>
        </div>

        <div className="bg-gradient-to-r from-brand-50 to-brand-100 rounded-2xl p-4 border border-brand-200 mb-6">
          <div className="flex items-center gap-3">
            <code className="flex-1 px-4 py-2 bg-white rounded-xl text-sm font-mono truncate border border-gray-200">
              {project ? getPortalUrl(project.slug) : ''}
            </code>
            <Button variant="primary" size="sm" onClick={handleCopyLink}>
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setShowRegenerate(true)}>
              <RefreshCw className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden mb-8">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
            <h2 className="font-semibold text-gray-900">Links</h2>
            <Button variant="primary" size="sm" onClick={openAddLinkModal}>
              <Plus className="w-4 h-4 mr-1.5" />
              Add Link
            </Button>
          </div>

          {links.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-gray-600 mb-2">No links yet</p>
              <p className="text-sm text-gray-400">Add links to share with your clients</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {links.map((link) => (
                <div
                  key={link.id}
                  className="flex items-center gap-4 px-6 py-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                    <LinkLogo url={link.url} className="w-5 h-5" accentColor={accentColor} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate">{link.label}</p>
                    <p className="text-sm text-gray-500 truncate">{link.url}</p>
                  </div>
                  <button
                    onClick={() => openEditLinkModal(link)}
                    className="p-2 text-gray-400 hover:text-brand-600 transition-colors"
                    title="Edit link"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setShowDeleteLink(link.id)}
                    className="p-2 text-gray-400 hover:text-red-600 transition-colors"
                    title="Delete link"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <Button variant="ghost" className="text-red-600 hover:text-red-700 hover:bg-red-50" onClick={() => setShowDelete(true)}>
          Delete Project
        </Button>

        <Modal isOpen={showAddLink} onClose={() => setShowAddLink(false)} title="Add Link">
          <div className="space-y-4">
            <Input
              label="Label"
              placeholder="e.g., Notion Workspace"
              value={newLinkLabel}
              onChange={(e) => setNewLinkLabel(e.target.value)}
            />
            <Input
              label="URL"
              placeholder="https://..."
              value={newLinkUrl}
              onChange={(e) => setNewLinkUrl(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && newLinkLabel && newLinkUrl) handleAddLink() }}
            />
            <div className="flex gap-3 pt-2">
              <Button variant="secondary" className="flex-1" onClick={() => setShowAddLink(false)}>
                Cancel
              </Button>
              <Button variant="primary" className="flex-1" onClick={handleAddLink} disabled={!newLinkLabel || !newLinkUrl}>
                Add Link
              </Button>
            </div>
          </div>
        </Modal>

        <Modal isOpen={!!showEditLink} onClose={() => setShowEditLink(null)} title="Edit Link">
          <div className="space-y-4">
            <Input
              label="Label"
              placeholder="e.g., Notion Workspace"
              value={newLinkLabel}
              onChange={(e) => setNewLinkLabel(e.target.value)}
            />
            <Input
              label="URL"
              placeholder="https://..."
              value={newLinkUrl}
              onChange={(e) => setNewLinkUrl(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && newLinkLabel && newLinkUrl) handleEditLink() }}
            />
            <div className="flex gap-3 pt-2">
              <Button variant="secondary" className="flex-1" onClick={() => setShowEditLink(null)}>
                Cancel
              </Button>
              <Button variant="primary" className="flex-1" onClick={handleEditLink} disabled={!newLinkLabel || !newLinkUrl}>
                Save Changes
              </Button>
            </div>
          </div>
        </Modal>

        <Modal isOpen={showSettings} onClose={() => setShowSettings(false)} title="Project Settings">
          <div className="space-y-5">
            <Input
              label="Project Name"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
            />

            <div className="space-y-1.5">
              <ColorPicker value={accentColor} onChange={setAccentColor} />
            </div>

            <div className="pt-5">
              <label className="block text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
                <Lock className="w-4 h-4 text-brand-600" />
                Change PIN
              </label>
              <Input
                type="password"
                maxLength={4}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="Enter new 4-digit PIN"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <Button variant="secondary" className="flex-1" onClick={() => setShowSettings(false)}>
                Cancel
              </Button>
              <Button variant="primary" className="flex-1" onClick={handleSaveSettings} disabled={isSaving}>
                {isSaving ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </div>
        </Modal>

        <Modal isOpen={showRegenerate} onClose={() => setShowRegenerate(false)} title="Regenerate Link">
          <p className="text-gray-600 mb-6">
            This will invalidate the current link. Anyone with the old link will no longer be able to access this project.
          </p>
          <div className="flex gap-3">
            <Button variant="secondary" className="flex-1" onClick={() => setShowRegenerate(false)}>
              Cancel
            </Button>
            <Button variant="danger" className="flex-1" onClick={handleRegenerateSlug}>
              Regenerate Link
            </Button>
          </div>
        </Modal>

        <Modal isOpen={!!showDeleteLink} onClose={() => setShowDeleteLink(null)} title="Delete Link">
          <p className="text-gray-600 mb-6">
            Are you sure you want to delete this link? This action cannot be undone.
          </p>
          <div className="flex gap-3">
            <Button variant="secondary" className="flex-1" onClick={() => setShowDeleteLink(null)}>
              Cancel
            </Button>
            <Button variant="danger" className="flex-1" onClick={handleDeleteLink}>
              Delete Link
            </Button>
          </div>
        </Modal>

        <Modal isOpen={showDelete} onClose={() => setShowDelete(false)} title="Delete Project">
          <p className="text-gray-600 mb-6">
            Are you sure you want to delete this project? This action cannot be undone.
          </p>
          <div className="flex gap-3">
            <Button variant="secondary" className="flex-1" onClick={() => setShowDelete(false)}>
              Cancel
            </Button>
            <Button variant="danger" className="flex-1" onClick={handleDelete}>
              Delete Project
            </Button>
          </div>
        </Modal>
        </div>
      </div>
    </div>
    )
  }

export default function EditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)

  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-50 flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600" /></div>}>
      <EditorContent id={id} />
    </Suspense>
  )
}