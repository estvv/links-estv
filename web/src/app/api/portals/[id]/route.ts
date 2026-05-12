import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcrypt'

const idSchema = z.object({
  id: z.string().uuid('Invalid project ID'),
})

async function verifyAdmin(portalId: string, adminToken: string) {
  const portal = await prisma.portal.findUnique({
    where: { id: portalId },
    include: { links: { orderBy: { position: 'asc' } } },
  })
  if (!portal) return null
  const isValid = await bcrypt.compare(adminToken, portal.adminToken)
  if (!isValid) return null
  return portal
}

function formatPortal(portal: any) {
  return {
    id: portal.id,
    slug: portal.slug,
    projectName: portal.projectName,
    pinHash: !!portal.pinHash,
    accentColor: portal.accentColor,
    links: portal.links,
    createdAt: portal.createdAt,
    recoveryEmail: portal.recoveryEmail,
  }
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const parsed = idSchema.safeParse({ id })
    if (!parsed.success) {
      return NextResponse.json({ error: { code: 'validation_error', message: 'Invalid parameters' } }, { status: 400 })
    }

    const adminToken = request.headers.get('x-admin-token')
    if (!adminToken) {
      return NextResponse.json({ error: { code: 'unauthorized', message: 'Admin token required' } }, { status: 401 })
    }

    const portal = await verifyAdmin(id, adminToken)
    if (!portal) {
      return NextResponse.json({ error: { code: 'not_found', message: 'Portal not found' } }, { status: 404 })
    }

    return NextResponse.json({ data: formatPortal(portal) })
  } catch (err) {
    console.error('Error getting portal:', err)
    return NextResponse.json({ error: { code: 'internal_error', message: 'An unexpected error occurred' } }, { status: 500 })
  }
}

const updatePortalSchema = z.object({
  projectName: z.string().min(1).max(100).optional(),
  pin: z.string().length(4).regex(/^\d{4}$/, 'PIN must be 4 digits').optional(),
  accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid color format').optional(),
})

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const parsedParams = idSchema.safeParse({ id })
    if (!parsedParams.success) {
      return NextResponse.json({ error: { code: 'validation_error', message: 'Invalid parameters' } }, { status: 400 })
    }

    const adminToken = request.headers.get('x-admin-token')
    if (!adminToken) {
      return NextResponse.json({ error: { code: 'unauthorized', message: 'Admin token required' } }, { status: 401 })
    }

    const body = await request.json()
    const parsed = updatePortalSchema.safeParse(body)
    if (!parsed.success) {
      const messages = parsed.error.errors.map(e => e.message).join('; ')
      return NextResponse.json({ error: { code: 'validation_error', message: messages } }, { status: 400 })
    }

    const portal = await prisma.portal.findUnique({ where: { id } })
    if (!portal) {
      return NextResponse.json({ error: { code: 'not_found', message: 'Portal not found' } }, { status: 404 })
    }

    const isValid = await bcrypt.compare(adminToken, portal.adminToken)
    if (!isValid) {
      return NextResponse.json({ error: { code: 'not_found', message: 'Portal not found' } }, { status: 404 })
    }

    const updateData: Record<string, unknown> = {}
    if (parsed.data.projectName) updateData.projectName = parsed.data.projectName.trim()
    if (parsed.data.accentColor) updateData.accentColor = parsed.data.accentColor
    if (parsed.data.pin) updateData.pinHash = await bcrypt.hash(parsed.data.pin, 10)

    const updated = await prisma.portal.update({
      where: { id },
      data: updateData,
      include: { links: { orderBy: { position: 'asc' } } },
    })

    return NextResponse.json({ data: formatPortal(updated) })
  } catch (err) {
    console.error('Error updating portal:', err)
    return NextResponse.json({ error: { code: 'internal_error', message: 'An unexpected error occurred' } }, { status: 500 })
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const parsed = idSchema.safeParse({ id })
    if (!parsed.success) {
      return NextResponse.json({ error: { code: 'validation_error', message: 'Invalid parameters' } }, { status: 400 })
    }

    const adminToken = request.headers.get('x-admin-token')
    if (!adminToken) {
      return NextResponse.json({ error: { code: 'unauthorized', message: 'Admin token required' } }, { status: 401 })
    }

    const portal = await prisma.portal.findUnique({ where: { id } })
    if (!portal) {
      return NextResponse.json({ error: { code: 'not_found', message: 'Portal not found' } }, { status: 404 })
    }

    const isValid = await bcrypt.compare(adminToken, portal.adminToken)
    if (!isValid) {
      return NextResponse.json({ error: { code: 'not_found', message: 'Portal not found' } }, { status: 404 })
    }

    await prisma.portal.delete({ where: { id } })

    return NextResponse.json({ data: { message: 'Portal deleted' } })
  } catch (err) {
    console.error('Error deleting portal:', err)
    return NextResponse.json({ error: { code: 'internal_error', message: 'An unexpected error occurred' } }, { status: 500 })
  }
}