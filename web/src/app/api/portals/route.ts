import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { generateSlug } from '@/lib/slug-generator'
import bcrypt from 'bcrypt'
import crypto from 'crypto'

const createPortalSchema = z.object({
  projectName: z.string().min(1).max(100),
  pin: z.string().length(4).regex(/^\d{4}$/, 'PIN must be 4 digits'),
  accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid color format').optional(),
  recoveryEmail: z.string().email('Invalid email').max(255).optional().or(z.literal('')),
})

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const parsed = createPortalSchema.safeParse(body)

    if (!parsed.success) {
      const messages = parsed.error.errors.map(e => e.message).join('; ')
      return NextResponse.json({ error: { code: 'validation_error', message: messages } }, { status: 400 })
    }

    const { projectName, pin, accentColor, recoveryEmail } = parsed.data

    let slug = generateSlug()
    let attempts = 0

    while (attempts < 10) {
      const existing = await prisma.portal.findUnique({ where: { slug } })
      if (!existing) break
      slug = generateSlug()
      attempts++
    }

    if (attempts >= 10) {
      return NextResponse.json({ error: { code: 'creation_failed', message: 'Failed to generate unique slug' } }, { status: 400 })
    }

    const adminToken = crypto.randomBytes(32).toString('base64url')
    const adminTokenHash = await bcrypt.hash(adminToken, 12)
    const pinHash = await bcrypt.hash(pin, 10)

    const portal = await prisma.portal.create({
      data: {
        slug,
        adminToken: adminTokenHash,
        projectName: projectName.trim(),
        pinHash,
        accentColor: accentColor || '#374151',
        recoveryEmail: recoveryEmail ? String(recoveryEmail).toLowerCase().trim() : null,
      },
    })

    return NextResponse.json({
      data: {
        id: portal.id,
        slug: portal.slug,
        adminToken,
        projectName: portal.projectName,
        accentColor: portal.accentColor,
        createdAt: portal.createdAt.toISOString(),
      },
    }, { status: 201 })
  } catch (err) {
    console.error('Error creating portal:', err)
    return NextResponse.json({ error: { code: 'internal_error', message: 'An unexpected error occurred' } }, { status: 500 })
  }
}