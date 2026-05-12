import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcrypt'
import crypto from 'crypto'

const idSchema = z.object({
  id: z.string().uuid('Invalid project ID'),
})

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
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

    const newAdminToken = crypto.randomBytes(32).toString('base64url')
    const adminTokenHash = await bcrypt.hash(newAdminToken, 12)

    await prisma.portal.update({
      where: { id },
      data: { adminToken: adminTokenHash },
    })

    return NextResponse.json({ data: { adminToken: newAdminToken } })
  } catch (err) {
    console.error('Error regenerating admin token:', err)
    return NextResponse.json({ error: { code: 'internal_error', message: 'An unexpected error occurred' } }, { status: 500 })
  }
}