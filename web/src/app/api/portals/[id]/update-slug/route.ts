import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcrypt'
import { cookies } from 'next/headers'

const idSchema = z.object({
  id: z.string().uuid('Invalid project ID'),
})

const slugRegex = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/
const slugSchema = z.string()
  .min(3, 'Slug must be at least 3 characters')
  .max(50, 'Slug must be at most 50 characters')
  .regex(slugRegex, 'Slug can only contain lowercase letters, numbers, and hyphens')

const bodySchema = z.object({
  slug: slugSchema,
})

async function getAdminToken(portalId: string, request: Request): Promise<string | null> {
  const headerToken = request.headers.get('x-admin-token')
  if (headerToken) return headerToken

  const cookieStore = await cookies()
  return cookieStore.get(`admin_token_${portalId}`)?.value || null
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const parsedParams = idSchema.safeParse({ id })
    if (!parsedParams.success) {
      return NextResponse.json({ error: { code: 'validation_error', message: 'Invalid parameters' } }, { status: 400 })
    }

    const body = await request.json()
    const parsedBody = bodySchema.safeParse(body)
    if (!parsedBody.success) {
      const messages = parsedBody.error.errors.map(e => e.message).join('; ')
      return NextResponse.json({ error: { code: 'validation_error', message: messages } }, { status: 400 })
    }

    const adminToken = await getAdminToken(id, request)
    if (!adminToken) {
      return NextResponse.json({ error: { code: 'unauthorized', message: 'Unauthorized' } }, { status: 401 })
    }

    const portal = await prisma.portal.findUnique({ where: { id } })
    if (!portal) {
      return NextResponse.json({ error: { code: 'not_found', message: 'Portal not found' } }, { status: 404 })
    }

    const isValid = await bcrypt.compare(adminToken, portal.adminToken)
    if (!isValid) {
      return NextResponse.json({ error: { code: 'unauthorized', message: 'Unauthorized' } }, { status: 401 })
    }

    const existing = await prisma.portal.findUnique({ where: { slug: parsedBody.data.slug } })
    if (existing && existing.id !== id) {
      return NextResponse.json({ error: { code: 'validation_error', message: 'This slug is already taken' } }, { status: 400 })
    }

    const updated = await prisma.portal.update({
      where: { id },
      data: { slug: parsedBody.data.slug },
    })

    return NextResponse.json({ data: { slug: updated.slug } })
  } catch (err) {
    console.error('Error updating slug:', err)
    return NextResponse.json({ error: { code: 'internal_error', message: 'An unexpected error occurred' } }, { status: 500 })
  }
}