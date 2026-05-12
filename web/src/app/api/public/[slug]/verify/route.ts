import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcrypt'

const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 // 7 days in seconds

const slugSchema = z.object({
  slug: z.string().regex(/^[a-zA-Z0-9_-]{3,20}$/, 'Invalid slug format'),
})

const pinSchema = z.object({
  pin: z.string().length(4).regex(/^\d{4}$/, 'PIN must be 4 digits'),
})

// In-memory rate limiting for PIN attempts (resets on serverless cold start)
const failedAttempts = new Map<string, { count: number; lastAttempt: number }>()
const MAX_PIN_ATTEMPTS = 5
const PIN_LOCKOUT_MS = 15 * 60 * 1000

function getAttemptKey(ip: string, slug: string): string {
  return `${ip}:${slug}`
}

function isLockedOut(ip: string, slug: string): boolean {
  const key = getAttemptKey(ip, slug)
  const attempts = failedAttempts.get(key)
  if (!attempts) return false

  if (attempts.count >= MAX_PIN_ATTEMPTS) {
    const timeSinceLastAttempt = Date.now() - attempts.lastAttempt
    if (timeSinceLastAttempt < PIN_LOCKOUT_MS) {
      return true
    }
    failedAttempts.delete(key)
  }
  return false
}

function recordFailedAttempt(ip: string, slug: string): void {
  const key = getAttemptKey(ip, slug)
  const attempts = failedAttempts.get(key) || { count: 0, lastAttempt: 0 }
  attempts.count++
  attempts.lastAttempt = Date.now()
  failedAttempts.set(key, attempts)
}

function clearFailedAttempts(ip: string, slug: string): void {
  const key = getAttemptKey(ip, slug)
  failedAttempts.delete(key)
}

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params
    const parsedParams = slugSchema.safeParse({ slug })
    if (!parsedParams.success) {
      return NextResponse.json({ error: { code: 'not_found', message: 'Portal not found' } }, { status: 404 })
    }

    const body = await request.json()
    const parsed = pinSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ data: { valid: false, error: 'PIN must be exactly 4 digits' } })
    }

    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'unknown'

    if (isLockedOut(ip, slug)) {
      return NextResponse.json({ data: { valid: false, error: 'Too many failed attempts. Please try again in 15 minutes.' } })
    }

    const portal = await prisma.portal.findUnique({
      where: { slug },
    })

    if (!portal) {
      return NextResponse.json({ error: { code: 'not_found', message: 'Portal not found' } }, { status: 404 })
    }

    if (!portal.pinHash) {
      return NextResponse.json({ data: { valid: true } })
    }

    const isValid = await bcrypt.compare(parsed.data.pin, portal.pinHash)

    if (isValid) {
      clearFailedAttempts(ip, slug)

      const response = NextResponse.json({ data: { valid: true } })
      const cookieName = `portal_access_${slug}`
      response.cookies.set(cookieName, 'verified', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
        maxAge: COOKIE_MAX_AGE,
        path: '/',
      })

      return response
    } else {
      recordFailedAttempt(ip, slug)
      const key = getAttemptKey(ip, slug)
      const attempts = failedAttempts.get(key)
      const remaining = MAX_PIN_ATTEMPTS - (attempts?.count || 0)

      return NextResponse.json({
        data: {
          valid: false,
          error: remaining > 0
            ? `Incorrect PIN. ${remaining} attempts remaining.`
            : 'Too many failed attempts. Please try again in 15 minutes.',
        },
      })
    }
  } catch (err) {
    console.error('Error verifying PIN:', err)
    return NextResponse.json({ error: { code: 'internal_error', message: 'An unexpected error occurred' } }, { status: 500 })
  }
}