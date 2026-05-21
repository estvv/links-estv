import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { cookies } from 'next/headers'
import { verifyHmacCookieValue } from '@/lib/crypto'

const slugSchema = z.object({
  slug: z.string().regex(/^[a-zA-Z0-9_-]{3,20}$/, 'Invalid slug format'),
})

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params
    const parsed = slugSchema.safeParse({ slug })
    if (!parsed.success) {
      return NextResponse.json({ error: { code: 'not_found', message: 'Portal not found' } }, { status: 404 })
    }

    const portal = await prisma.portal.findUnique({
      where: { slug },
      include: { links: { orderBy: { position: 'asc' } } },
    })

    if (!portal) {
      return NextResponse.json({ error: { code: 'not_found', message: 'Portal not found' } }, { status: 404 })
    }

    if (portal.pinHash) {
      const cookieName = `portal_access_${slug}`
      const cookieStore = await cookies()
      const cookieValue = cookieStore.get(cookieName)?.value

      if (!cookieValue || !verifyHmacCookieValue(cookieValue)) {
        return NextResponse.json({ 
          data: { 
            requiresPin: true,
            accentColor: portal.accentColor,
          } 
        })
      }
    }

    return NextResponse.json({
      data: {
        id: portal.id,
        projectName: portal.projectName,
        accentColor: portal.accentColor,
        links: portal.links.map(link => ({
          id: link.id,
          label: link.label,
          url: link.url,
          icon: link.icon,
          position: link.position,
        })),
      },
    })
  } catch (err) {
    console.error('Error getting public portal:', err)
    return NextResponse.json({ error: { code: 'internal_error', message: 'An unexpected error occurred' } }, { status: 500 })
  }
}