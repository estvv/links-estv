import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { generateSlug } from '@/lib/slug-generator'
import bcrypt from 'bcrypt'
import crypto from 'crypto'

const PORTAL_CREATION_RATE_LIMITS = new Map<string, { count: number; firstAttempt: number }>()
const MAX_PORTALS_PER_HOUR = 10

const createPortalSchema = z.object({
  projectName: z.string().min(1).max(100),
  pin: z.string().regex(/^\d{4,8}$/, 'PIN must be 4-8 digits'),
  accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid color format').optional(),
  recoveryEmail: z.string().email('Invalid email').max(255).optional().or(z.literal('')),
})

function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) {
    const ips = forwarded.split(',').map(ip => ip.trim()).filter(Boolean)
    const lastTrusted = ips.length > 1 ? ips[ips.length - 1] : ips[0]
    if (lastTrusted) return lastTrusted
  }
  return request.headers.get('x-real-ip') || 'unknown'
}

function isRateLimited(ip: string): boolean {
  const record = PORTAL_CREATION_RATE_LIMITS.get(ip)
  if (!record) return false

  const hourMs = 60 * 60 * 1000
  if (Date.now() - record.firstAttempt > hourMs) {
    PORTAL_CREATION_RATE_LIMITS.delete(ip)
    return false
  }

  if (record.count >= MAX_PORTALS_PER_HOUR) return true
  return false
}

function recordCreation(ip: string): void {
  const record = PORTAL_CREATION_RATE_LIMITS.get(ip)
  if (!record) {
    PORTAL_CREATION_RATE_LIMITS.set(ip, { count: 1, firstAttempt: Date.now() })
  } else {
    record.count++
  }
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request)

    if (isRateLimited(ip)) {
      return NextResponse.json({ error: { code: 'rate_limited', message: 'Too many projects created. Please try again later.' } }, { status: 429 })
    }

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

    recordCreation(ip)

    const response = NextResponse.json({
      data: {
        id: portal.id,
        slug: portal.slug,
        adminToken,
        projectName: portal.projectName,
        accentColor: portal.accentColor,
        createdAt: portal.createdAt.toISOString(),
      },
    }, { status: 201 })

    response.cookies.set(`admin_token_${portal.id}`, adminToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
      maxAge: 365 * 24 * 60 * 60,
      path: '/',
    })

    return response
  } catch (err) {
    console.error('Error creating portal:', err)
    return NextResponse.json({ error: { code: 'internal_error', message: 'An unexpected error occurred' } }, { status: 500 })
  }
}