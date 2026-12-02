import { NextResponse } from 'next/server';

// Public routes that don't require authentication
const publicRoutes = ['/login', '/signup', '/', '/features', '/working', '/contact', '/forgetPassword', '/getStarted', '/pricing'];

// Admin-only routes
const adminRoutes = ['/admin'];

// Protected routes (require authentication). Upload / results allow guests (trial limits enforced in API).
const protectedRoutes = ['/chatbot'];

export function middleware(request) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get('session');

  // Check if route is public
  const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route));
  
  // Check if route is admin-only
  const isAdminRoute = adminRoutes.some(route => pathname.startsWith(route));
  
  // Check if route is protected
  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route));

  // If accessing admin route, check authentication and role
  if (isAdminRoute) {
    if (!token) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    
    try {
      const session = JSON.parse(token.value);
      if (session.role !== 'admin') {
        return NextResponse.redirect(new URL('/upload', request.url));
      }
    } catch (error) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
  }

  // If accessing protected route, check authentication
  if (isProtectedRoute && !token) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // If logged in user tries to access login/signup, redirect to dashboard
  if ((pathname === '/login' || pathname === '/signup') && token) {
    try {
      const session = JSON.parse(token.value);
      if (session.role === 'admin') {
        return NextResponse.redirect(new URL('/admin', request.url));
      }
      return NextResponse.redirect(new URL('/upload', request.url));
    } catch (error) {
      // Invalid token, allow access
    }
  }

  return NextResponse.next();
}

export const config = {
  // Limit middleware to only routes that need auth/redirect logic.
  // This reduces per-request overhead in dev (and avoids running on every public page).
  matcher: [
    "/admin/:path*",
    "/chatbot/:path*",
    "/login",
    "/signup",
  ],
};
