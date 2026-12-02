export interface Portal {
  id: string
  slug: string
  adminToken?: string
  projectName: string
  pinHash?: boolean
  accentColor: string
  links: PortalLink[]
  createdAt: string
}

export interface PortalLink {
  id: string
  portalId: string
  label: string
  url: string
  icon: string
  position: number
  createdAt: string
  updatedAt: string
}

export interface PublicPortal {
  id: string
  projectName: string
  accentColor: string
  links: PortalLink[]
}

export interface PublicPortalRequiresPin {
  requiresPin: true
  accentColor: string
}

const PROJECT_IDS_KEY = 'shareo_project_ids'

function normalizeUrl(url: string): string {
  const trimmed = url.trim()
  if (!trimmed) return trimmed
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  return `https://${trimmed}`
}

export function getStoredProjectIds(): string[] {
  if (typeof window === 'undefined') return []
  const stored = localStorage.getItem(PROJECT_IDS_KEY)
  return stored ? JSON.parse(stored) : []
}

export function saveProjectId(id: string) {
  const ids = getStoredProjectIds()
  if (!ids.includes(id)) {
    ids.push(id)
    localStorage.setItem(PROJECT_IDS_KEY, JSON.stringify(ids))
  }
}

export function removeProjectId(id: string) {
  const ids = getStoredProjectIds()
  const filtered = ids.filter(i => i !== id)
  localStorage.setItem(PROJECT_IDS_KEY, JSON.stringify(filtered))
}

async function request<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
    body?: unknown
  } = {}
): Promise<T> {
  const { method = 'GET', body } = options

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }

  const res = await fetch(path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'include',
  })

  const data = await res.json()

  if (!res.ok) {
    throw new Error(data.error?.message || 'Request failed')
  }

  return data.data
}

export const api = {
  async createProject(data: {
    projectName: string
    pin: string
    accentColor?: string
  }): Promise<Portal> {
    const result = await request<Portal & { adminToken: string }>('/api/portals', {
      method: 'POST',
      body: data,
    })
    saveProjectId(result.id)
    return {
      ...result,
      adminToken: result.adminToken,
    }
  },

  async getProject(id: string): Promise<Portal | null> {
    const ids = getStoredProjectIds()
    if (!ids.includes(id)) return null
    return request<Portal>(`/api/portals/${id}`)
  },

  async updateProject(id: string, data: {
    projectName?: string
    pin?: string
    accentColor?: string
  }): Promise<Portal> {
    return request<Portal>(`/api/portals/${id}`, {
      method: 'PATCH',
      body: data,
    })
  },

  async deleteProject(id: string): Promise<void> {
    await request(`/api/portals/${id}`, {
      method: 'DELETE',
    })
    removeProjectId(id)
  },

  async regenerateSlug(id: string): Promise<string> {
    const result = await request<{ slug: string }>(`/api/portals/${id}/regenerate-slug`, {
      method: 'POST',
    })
    return result.slug
  },

  async updateSlug(id: string, slug: string): Promise<string> {
    const result = await request<{ slug: string }>(`/api/portals/${id}/update-slug`, {
      method: 'POST',
      body: { slug },
    })
    return result.slug
  },

  async regenerateAdminToken(id: string): Promise<string> {
    const result = await request<{ adminToken: string }>(`/api/portals/${id}/regenerate-admin`, {
      method: 'POST',
    })
    return result.adminToken
  },

  async addLink(portalId: string, data: { label: string; url: string }): Promise<PortalLink> {
    return request<PortalLink>(`/api/portals/${portalId}/links`, {
      method: 'POST',
      body: { ...data, url: normalizeUrl(data.url) },
    })
  },

  async updateLink(portalId: string, linkId: string, data: { label: string; url: string }): Promise<PortalLink> {
    return request<PortalLink>(`/api/portals/${portalId}/links/${linkId}`, {
      method: 'PATCH',
      body: { ...data, url: normalizeUrl(data.url) },
    })
  },

  async deleteLink(portalId: string, linkId: string): Promise<void> {
    await request(`/api/portals/${portalId}/links/${linkId}`, {
      method: 'DELETE',
    })
  },

  async getPublicPortal(slug: string): Promise<PublicPortal | { requiresPin: true }> {
    const res = await fetch(`/api/public/${slug}`, {
      credentials: 'include',
    })
    const data = await res.json()
    if (!res.ok) {
      throw new Error(data.error?.message || 'Failed to load portal')
    }
    return data.data
  },

  async verifyPin(slug: string, pin: string): Promise<{ valid: boolean; error?: string }> {
    const res = await fetch(`/api/public/${slug}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin }),
      credentials: 'include',
    })
    const data = await res.json()
    return data.data
  },
}