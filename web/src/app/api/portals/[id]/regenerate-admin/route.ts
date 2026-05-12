import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcrypt'
import crypto from 'crypto'
import { cookies } from 'next/headers'

const idSchema = z.object({
  id: z.string().uuid('Invalid project ID'),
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
    const parsed = idSchema.safeParse({ id })
    if (!parsed.success) {
      return NextResponse.json({ error: { code: 'validation_error', message: 'Invalid parameters' } }, { status: 400 })
    }

    const adminToken = await getAdminToken(id, request)
    if (!adminToken) {
      return NextResponse.json({ error: { code: 'not_found', message: 'Portal not found' } }, { status: 404 })
    }

    const portal = await prisma.portal.findUnique({ where: { id } })
    if (!portal) {
      return NextResponse.json({ error: { code: 'not_found', message: 'Portal not found' } }, { status: 404 })
    }

    const isValid = await bcrypt.compare(adminToken, portal.adminToken)
    if (!isValid) {
      return NextResponse.json({ error: { code: 'not_found', message: 'Portal not found' } }, { status: 404 })
    }

    const newAdminToken = crypto.randomBytes(32).toString('base64url')
    const adminTokenHash = await bcrypt.hash(newAdminToken, 12)

    await prisma.portal.update({
      where: { id },
      data: { adminToken: adminTokenHash },
    })

    const response = NextResponse.json({ data: { adminToken: newAdminToken } })
    response.cookies.set(`admin_token_${id}`, newAdminToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
      maxAge: 365 * 24 * 60 * 60,
      path: '/',
    })

    return response
  } catch (err) {
    console.error('Error regenerating admin token:', err)
    return NextResponse.json({ error: { code: 'internal_error', message: 'An unexpected error occurred' } }, { status: 500 })
  }
}