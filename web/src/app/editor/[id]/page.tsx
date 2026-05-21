'use client'

import { useState, useEffect, use, Suspense } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { api, Portal, PortalLink, getStoredProjectIds } from '@/lib/api'
import { getPortalUrl, copyToClipboard } from '@/lib/utils'
import { Modal, Button, Input, Navbar } from '@/components'
import { ColorPicker } from '@/components/ColorPicker'
import { LinkLogo } from '@/components/LinkLogo'
import { ArrowLeft, Check, Copy, Plus, Trash2, ExternalLink, Lock, RefreshCw, Palette, Pencil, Link2 } from 'lucide-react'
import { getThemeStyle, resetThemeColor } from '@/lib/theme'

const DEFAULT_COLOR = '#64748b'

function EditorContent({ id }: { id: string }) {
  const router = useRouter()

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
  const [showEditSlug, setShowEditSlug] = useState(false)

  const [newLinkLabel, setNewLinkLabel] = useState('')
  const [newLinkUrl, setNewLinkUrl] = useState('')
  const [newSlug, setNewSlug] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    return () => resetThemeColor()
  }, [])

  useEffect(() => {
    const fetchProject = async () => {
      const ids = getStoredProjectIds()
      if (!ids.includes(id)) {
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
  }, [id])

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

  const handleUpdateSlug = async () => {
    if (!project || !newSlug.trim()) return
    setIsSaving(true)
    setError('')
    try {
      const updatedSlug = await api.updateSlug(id, newSlug.trim())
      setProject({ ...project, slug: updatedSlug })
      setShowEditSlug(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update link')
    } finally {
      setIsSaving(false)
    }
  }

  const handleSaveSettings = async () => {
    setIsSaving(true)
    setError('')

    try {
      const data = await api.updateProject(id, {
        projectName,
        pin: pin && /^\d{4,8}$/.test(pin) ? pin : undefined,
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
        <div className="min-h-screen py-8 px-6">
          <div className="max-w-2xl mx-auto">
            <div className="flex items-center justify-between animate-pulse mb-8">
              <div className="h-5 w-20 bg-neutral-100 rounded" />
            </div>
            <div className="h-6 w-40 bg-neutral-100 rounded mb-4" />
            <div className="h-24 bg-neutral-100 rounded-lg mb-6" />
            <div className="h-48 bg-neutral-100 rounded-lg" />
          </div>
        </div>
      </div>
    )
  }

  if (notFound) {
    return (
      <div style={themeStyle}>
        <div className="min-h-screen py-8 px-6">
          <Navbar />
          <div className="max-w-md mx-auto">
            <div className="bg-white rounded-lg border border-neutral-200 p-8 text-center mt-8">
              <h2 className="text-lg font-semibold text-black mb-2">Project Not Found</h2>
              <p className="text-neutral-500 text-sm mb-6">
                This project doesn&apos;t exist or you don&apos;t have access to edit it.
              </p>
              <Link href="/dashboard">
                <Button>Go to Dashboard</Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={themeStyle}>
      <div className="py-8 px-6">
        <Navbar title="Editor" action={
          <Button size="sm" onClick={() => setShowSettings(true)}>
            <Palette className="w-4 h-4 sm:mr-1.5" />
            <span className="hidden sm:inline">Settings</span>
          </Button>
        } />
      </div>

      <div className="px-6 pb-8">
        <div className="max-w-2xl mx-auto">
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

        <div className="mb-6">
          <button
            onClick={() => router.push('/dashboard')}
            className="p-2 -ml-2 text-neutral-400 hover:text-neutral-600 hover:bg-neutral-50 rounded-lg transition-colors mb-2"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3">
            <div
              className="w-4 h-4 rounded-full flex-shrink-0"
              style={{ backgroundColor: accentColor }}
            />
            <h1 className="text-3xl font-bold text-black">{projectName}</h1>
          </div>
          <p className="text-sm text-neutral-400 ml-7">{links.length} links</p>
        </div>

        <div className="bg-neutral-50 rounded-lg p-4 border border-neutral-200 mb-6">
          <div className="flex items-center gap-3">
            <code className="flex-1 px-4 py-2 bg-white rounded-lg text-sm font-mono truncate border border-neutral-200">
              {project ? getPortalUrl(project.slug) : ''}
            </code>
            <Button size="sm" onClick={() => {
              setNewSlug(project?.slug || '')
              setShowEditSlug(true)
            }}>
              <Link2 className="w-4 h-4" />
            </Button>
            <Button size="sm" onClick={handleCopyLink}>
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            </Button>
            <Button size="sm" onClick={handleOpenPreview}>
              <ExternalLink className="w-4 h-4" />
            </Button>
            <Button size="sm" onClick={() => setShowRegenerate(true)}>
              <RefreshCw className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-neutral-200 overflow-hidden mb-8">
          <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-neutral-200">
            <h2 className="font-medium text-black">Links</h2>
            <Button size="sm" onClick={openAddLinkModal}>
              <Plus className="w-4 h-4 mr-1.5" />
              Add Link
            </Button>
          </div>

          {links.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-neutral-600 text-sm mb-2">No links yet</p>
              <p className="text-xs text-neutral-400">Add links to share with your clients</p>
            </div>
          ) : (
            <div className="divide-y divide-neutral-100">
              {links.map((link) => (
                <div
                  key={link.id}
                  className="flex items-center gap-3 sm:gap-4 px-4 sm:px-6 py-4 hover:bg-neutral-50 transition-colors"
                >
                  <div className="w-8 h-8 rounded-lg bg-neutral-50 flex items-center justify-center flex-shrink-0">
                     <LinkLogo url={link.url} className="w-4 h-4 sm:w-5 sm:h-5" accentColor={accentColor} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-black text-sm truncate">{link.label}</p>
                    <p className="text-xs text-neutral-400 truncate">{link.url}</p>
                  </div>
                  <button
                    onClick={() => window.open(link.url, '_blank', 'noopener,noreferrer')}
                    className="p-2 text-neutral-400 hover:text-neutral-600 transition-colors rounded-lg hover:bg-neutral-100"
                    title="Open link"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => openEditLinkModal(link)}
                    className="p-2 text-neutral-400 hover:text-neutral-600 transition-colors rounded-lg hover:bg-neutral-100"
                    title="Edit link"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setShowDeleteLink(link.id)}
                    className="p-2 text-neutral-400 hover:text-red-400 hover:bg-red-50/50 transition-colors rounded-lg"
                    title="Delete link"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <Button variant="ghost" className="text-neutral-500 hover:text-red-400 hover:bg-red-50/50" onClick={() => setShowDelete(true)}>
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
              <Button variant="ghost" className="flex-1" onClick={() => setShowAddLink(false)}>
                Cancel
              </Button>
              <Button className="flex-1" onClick={handleAddLink} disabled={!newLinkLabel || !newLinkUrl}>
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
              <Button variant="ghost" className="flex-1" onClick={() => setShowEditLink(null)}>
                Cancel
              </Button>
              <Button className="flex-1" onClick={handleEditLink} disabled={!newLinkLabel || !newLinkUrl}>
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
              <label className="block text-sm font-medium text-black mb-3 flex items-center gap-2">
                <Lock className="w-4 h-4 text-neutral-400" />
                Change PIN
              </label>
              <Input
                type="password"
                maxLength={4}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
                placeholder="Enter new PIN (4-8 digits)"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <Button variant="ghost" className="flex-1" onClick={() => setShowSettings(false)}>
                Cancel
              </Button>
              <Button className="flex-1" onClick={handleSaveSettings} disabled={isSaving}>
                {isSaving ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </div>
        </Modal>

        <Modal isOpen={showRegenerate} onClose={() => setShowRegenerate(false)} title="Regenerate Link">
          <p className="text-neutral-500 text-sm mb-6">
            This will invalidate the current link.
          </p>
          <div className="flex gap-3">
            <Button variant="ghost" className="flex-1" onClick={() => setShowRegenerate(false)}>
              Cancel
            </Button>
            <Button className="flex-1" onClick={handleRegenerateSlug}>
              Regenerate Link
            </Button>
          </div>
        </Modal>

        <Modal isOpen={showEditSlug} onClose={() => setShowEditSlug(false)} title="Edit Link">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-sm text-neutral-500">{typeof window !== 'undefined' ? window.location.origin : ''}/p/</span>
            <Input
              value={newSlug}
              onChange={(e) => setNewSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
              placeholder="custom-slug"
              className="flex-1"
            />
          </div>
          <div className="flex gap-3">
            <Button variant="ghost" className="flex-1" onClick={() => setShowEditSlug(false)}>
              Cancel
            </Button>
            <Button className="flex-1" onClick={handleUpdateSlug} disabled={isSaving || !newSlug.trim()}>
              {isSaving ? 'Saving...' : 'Save'}
            </Button>
          </div>
        </Modal>

        <Modal isOpen={!!showDeleteLink} onClose={() => setShowDeleteLink(null)} title="Delete Link">
          <div className="flex gap-3">
            <Button variant="ghost" className="flex-1" onClick={() => setShowDeleteLink(null)}>
              Cancel
            </Button>
            <Button className="flex-1 text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300" onClick={handleDeleteLink}>
              Delete Link
            </Button>
          </div>
        </Modal>

        <Modal isOpen={showDelete} onClose={() => setShowDelete(false)} title="Delete Project">
          <div className="flex gap-3">
            <Button variant="ghost" className="flex-1" onClick={() => setShowDelete(false)}>
              Cancel
            </Button>
            <Button className="flex-1 text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300" onClick={handleDelete}>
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
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="animate-spin rounded-full h-6 w-6 border-2 border-neutral-300 border-t-neutral-600" /></div>}>
      <EditorContent id={id} />
    </Suspense>
  )
}