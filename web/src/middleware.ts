import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  const token = request.cookies.get('token')?.value
  const isAuthPage = request.nextUrl.pathname.startsWith('/login') || request.nextUrl.pathname.startsWith('/register')
  const isDashboard = request.nextUrl.pathname.startsWith('/dashboard') || request.nextUrl.pathname.startsWith('/account')

  // Public pages that don't need auth
  const isPublicPage = request.nextUrl.pathname === '/' || request.nextUrl.pathname.startsWith('/p/')

  // Allow public and auth pages
  if (isPublicPage || isAuthPage) {
    return NextResponse.next()
  }

  // Redirect to login if accessing dashboard without token
  if (isDashboard && !token) {
    const url = new URL('/login', request.url)
    return NextResponse.redirect(url)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/account/:path*',
    '/login',
    '/register',
  ],
}