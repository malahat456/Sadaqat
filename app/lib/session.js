// Session utility functions for managing user sessions
import { cookies } from 'next/headers';

export function createSessionCookie(userData) {
  const sessionData = {
    email: userData.email,
    username: userData.username,
    role: userData.role || 'user',
  };
  
  return {
    name: 'session',
    value: JSON.stringify(sessionData),
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: '/',
  };
}

export async function getSession() {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get('session');
  
  if (!sessionCookie) {
    return null;
  }
  
  try {
    return JSON.parse(sessionCookie.value);
  } catch (error) {
    return null;
  }
}

export function deleteSessionCookie() {
  return {
    name: 'session',
    value: '',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 0,
    path: '/',
  };
}

export async function requireAuth() {
  const session = await getSession();
  if (!session) {
    return { error: 'Unauthorized', status: 401 };
  }
  return { session };
}

export async function requireRole(allowedRoles) {
  const session = await getSession();
  if (!session) {
    return { error: 'Unauthorized', status: 401 };
  }
  if (!allowedRoles.includes(session.role)) {
    return { error: 'Forbidden', status: 403 };
  }
  return { session };
}

// Client-side session helper (for use in client components)
export function getSessionFromCookie() {
  if (typeof window === 'undefined') return null;
  const cookies = document.cookie.split(';');
  const sessionCookie = cookies.find(c => c.trim().startsWith('session='));
  if (!sessionCookie) return null;
  try {
    const value = decodeURIComponent(sessionCookie.split('=')[1]);
    return JSON.parse(value);
  } catch {
    return null;
  }
}
