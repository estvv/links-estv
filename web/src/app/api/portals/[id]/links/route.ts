import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcrypt'

const MAX_LINKS_PER_PROJECT = 50

const idSchema = z.object({
  id: z.string().uuid('Invalid project ID'),
  linkId: z.string().uuid('Invalid link ID').optional(),
})

const linkCreateSchema = z.object({
  label: z.string().min(1).max(100),
  url: z.string().url('Invalid URL').max(2000),
  icon: z.string().max(50).optional(),
})

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: portalId } = await params
    const parsedParams = idSchema.safeParse({ id: portalId })
    if (!parsedParams.success) {
      return NextResponse.json({ error: { code: 'validation_error', message: 'Invalid parameters' } }, { status: 400 })
    }

    const adminToken = request.headers.get('x-admin-token')
    if (!adminToken) {
      return NextResponse.json({ error: { code: 'unauthorized', message: 'Admin token required' } }, { status: 401 })
    }

    const body = await request.json()
    const parsed = linkCreateSchema.safeParse(body)
    if (!parsed.success) {
      const messages = parsed.error.errors.map(e => e.message).join('; ')
      return NextResponse.json({ error: { code: 'validation_error', message: messages } }, { status: 400 })
    }

    const portal = await prisma.portal.findUnique({
      where: { id: portalId },
      include: { links: true },
    })

    if (!portal) {
      return NextResponse.json({ error: { code: 'not_found', message: 'Portal not found' } }, { status: 404 })
    }

    const isValid = await bcrypt.compare(adminToken, portal.adminToken)
    if (!isValid) {
      return NextResponse.json({ error: { code: 'forbidden', message: 'Invalid token' } }, { status: 403 })
    }

    if (portal.links.length >= MAX_LINKS_PER_PROJECT) {
      return NextResponse.json({ error: { code: 'forbidden', message: `Maximum ${MAX_LINKS_PER_PROJECT} links allowed per project` } }, { status: 400 })
    }

    const maxPosition = await prisma.portalLink.aggregate({
      where: { portalId },
      _max: { position: true },
    })

    const position = (maxPosition._max.position ?? -1) + 1

    const link = await prisma.portalLink.create({
      data: {
        portalId,
        label: parsed.data.label.trim(),
        url: parsed.data.url.trim(),
        icon: parsed.data.icon || 'link',
        position,
      },
    })

    return NextResponse.json({ data: link }, { status: 201 })
  } catch (err) {
    console.error('Error creating link:', err)
    return NextResponse.json({ error: { code: 'internal_error', message: 'An unexpected error occurred' } }, { status: 500 })
  }
}