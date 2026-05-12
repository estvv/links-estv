export interface Portal {
  id: string
  slug: string
  adminToken: string
  projectName: string
  pinHash?: boolean
  accentColor: string
  links: PortalLink[]
  createdAt: string
  recoveryEmail?: string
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

const STORAGE_KEY = 'shareo_projects'

export function getStoredProjects(): { id: string; adminToken: string }[] {
  if (typeof window === 'undefined') return []
  const stored = localStorage.getItem(STORAGE_KEY)
  return stored ? JSON.parse(stored) : []
}

export function saveProject(id: string, adminToken: string) {
  const projects = getStoredProjects()
  const existingIndex = projects.findIndex(p => p.id === id)
  if (existingIndex >= 0) {
    projects[existingIndex].adminToken = adminToken
  } else {
    projects.push({ id, adminToken })
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects))
}

export function removeProject(id: string) {
  const projects = getStoredProjects()
  const filtered = projects.filter(p => p.id !== id)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered))
}

export function getAdminToken(id: string): string | null {
  const projects = getStoredProjects()
  return projects.find(p => p.id === id)?.adminToken || null
}

async function request<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
    body?: unknown
    adminToken?: string
  } = {}
): Promise<T> {
  const { method = 'GET', body, adminToken } = options

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }

  if (adminToken) {
    headers['x-admin-token'] = adminToken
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
    recoveryEmail?: string
  }): Promise<Portal> {
    const result = await request<Portal & { adminToken: string }>('/api/portals', {
      method: 'POST',
      body: data,
    })
    saveProject(result.id, result.adminToken)
    return {
      ...result,
      adminToken: result.adminToken,
    }
  },

  async getProject(id: string): Promise<Portal | null> {
    const adminToken = getAdminToken(id)
    if (!adminToken) return null
    return request<Portal>(`/api/portals/${id}`, { adminToken })
  },

  async updateProject(id: string, data: {
    projectName?: string
    pin?: string
    accentColor?: string
  }): Promise<Portal> {
    const adminToken = getAdminToken(id)
    if (!adminToken) throw new Error('Admin token not found')
    return request<Portal>(`/api/portals/${id}`, {
      method: 'PATCH',
      body: data,
      adminToken,
    })
  },

  async deleteProject(id: string): Promise<void> {
    const adminToken = getAdminToken(id)
    if (!adminToken) throw new Error('Admin token not found')
    await request(`/api/portals/${id}`, {
      method: 'DELETE',
      adminToken,
    })
    removeProject(id)
  },

  async regenerateSlug(id: string): Promise<string> {
    const adminToken = getAdminToken(id)
    if (!adminToken) throw new Error('Admin token not found')
    const result = await request<{ slug: string }>(`/api/portals/${id}/regenerate-slug`, {
      method: 'POST',
      adminToken,
    })
    return result.slug
  },

  async addLink(portalId: string, data: { label: string; url: string }): Promise<PortalLink> {
    const adminToken = getAdminToken(portalId)
    if (!adminToken) throw new Error('Admin token not found')
    return request<PortalLink>(`/api/portals/${portalId}/links`, {
      method: 'POST',
      body: data,
      adminToken,
    })
  },

  async updateLink(portalId: string, linkId: string, data: { label: string; url: string }): Promise<PortalLink> {
    const adminToken = getAdminToken(portalId)
    if (!adminToken) throw new Error('Admin token not found')
    return request<PortalLink>(`/api/portals/${portalId}/links/${linkId}`, {
      method: 'PATCH',
      body: data,
      adminToken,
    })
  },

  async deleteLink(portalId: string, linkId: string): Promise<void> {
    const adminToken = getAdminToken(portalId)
    if (!adminToken) throw new Error('Admin token not found')
    await request(`/api/portals/${portalId}/links/${linkId}`, {
      method: 'DELETE',
      adminToken,
    })
  },

  async getPublicPortal(slug: string): Promise<PublicPortal | { requiresPin: true; portalId: string }> {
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