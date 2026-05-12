import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { generateSlug } from '@/lib/slug-generator'
import bcrypt from 'bcrypt'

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

    let slug = generateSlug()
    let attempts = 0

    while (attempts < 10) {
      const existing = await prisma.portal.findUnique({ where: { slug } })
      if (!existing) break
      slug = generateSlug()
      attempts++
    }

    if (attempts >= 10) {
      return NextResponse.json({ error: { code: 'internal_error', message: 'Failed to generate unique slug' } }, { status: 500 })
    }

    const updated = await prisma.portal.update({
      where: { id },
      data: { slug },
    })

    return NextResponse.json({ data: { slug: updated.slug } })
  } catch (err) {
    console.error('Error regenerating slug:', err)
    return NextResponse.json({ error: { code: 'internal_error', message: 'An unexpected error occurred' } }, { status: 500 })
  }
}