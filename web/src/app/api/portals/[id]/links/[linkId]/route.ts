import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcrypt'

const idSchema = z.object({
  id: z.string().uuid('Invalid project ID'),
  linkId: z.string().uuid('Invalid link ID'),
})

const linkUpdateSchema = z.object({
  label: z.string().min(1).max(100).optional(),
  url: z.string().url('Invalid URL').max(2000).optional(),
  icon: z.string().max(50).optional(),
})

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string; linkId: string }> }) {
  try {
    const { id: portalId, linkId } = await params
    const parsedParams = idSchema.safeParse({ id: portalId, linkId })
    if (!parsedParams.success) {
      return NextResponse.json({ error: { code: 'validation_error', message: 'Invalid parameters' } }, { status: 400 })
    }

    const adminToken = request.headers.get('x-admin-token')
    if (!adminToken) {
      return NextResponse.json({ error: { code: 'unauthorized', message: 'Admin token required' } }, { status: 401 })
    }

    const body = await request.json()
    const parsed = linkUpdateSchema.safeParse(body)
    if (!parsed.success) {
      const messages = parsed.error.errors.map(e => e.message).join('; ')
      return NextResponse.json({ error: { code: 'validation_error', message: messages } }, { status: 400 })
    }

    const portal = await prisma.portal.findUnique({ where: { id: portalId } })
    if (!portal) {
      return NextResponse.json({ error: { code: 'not_found', message: 'Link or portal not found' } }, { status: 404 })
    }

    const isValid = await bcrypt.compare(adminToken, portal.adminToken)
    if (!isValid) {
      return NextResponse.json({ error: { code: 'not_found', message: 'Link or portal not found' } }, { status: 404 })
    }

    const link = await prisma.portalLink.findFirst({
      where: { id: linkId, portalId },
    })
    if (!link) {
      return NextResponse.json({ error: { code: 'not_found', message: 'Link or portal not found' } }, { status: 404 })
    }

    const updateData: Record<string, unknown> = {}
    if (parsed.data.label) updateData.label = parsed.data.label.trim()
    if (parsed.data.url) updateData.url = parsed.data.url.trim()
    if (parsed.data.icon) updateData.icon = parsed.data.icon

    const updated = await prisma.portalLink.update({
      where: { id: linkId },
      data: updateData,
    })

    return NextResponse.json({ data: updated })
  } catch (err) {
    console.error('Error updating link:', err)
    return NextResponse.json({ error: { code: 'internal_error', message: 'An unexpected error occurred' } }, { status: 500 })
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string; linkId: string }> }) {
  try {
    const { id: portalId, linkId } = await params
    const parsedParams = idSchema.safeParse({ id: portalId, linkId })
    if (!parsedParams.success) {
      return NextResponse.json({ error: { code: 'validation_error', message: 'Invalid parameters' } }, { status: 400 })
    }

    const adminToken = request.headers.get('x-admin-token')
    if (!adminToken) {
      return NextResponse.json({ error: { code: 'unauthorized', message: 'Admin token required' } }, { status: 401 })
    }

    const portal = await prisma.portal.findUnique({ where: { id: portalId } })
    if (!portal) {
      return NextResponse.json({ error: { code: 'not_found', message: 'Link or portal not found' } }, { status: 404 })
    }

    const isValid = await bcrypt.compare(adminToken, portal.adminToken)
    if (!isValid) {
      return NextResponse.json({ error: { code: 'not_found', message: 'Link or portal not found' } }, { status: 404 })
    }

    const link = await prisma.portalLink.findFirst({
      where: { id: linkId, portalId },
    })
    if (!link) {
      return NextResponse.json({ error: { code: 'not_found', message: 'Link or portal not found' } }, { status: 404 })
    }

    await prisma.portalLink.delete({ where: { id: linkId } })

    return NextResponse.json({ data: { message: 'Link deleted' } })
  } catch (err) {
    console.error('Error deleting link:', err)
    return NextResponse.json({ error: { code: 'internal_error', message: 'An unexpected error occurred' } }, { status: 500 })
  }
}