import NextAuth from 'next-auth';
import { authConfig } from './auth.config.js';

const authMiddleware = NextAuth(authConfig).auth;

export function proxy(request, event) {
  return authMiddleware(request, event);
}

export const config = {
  // Protect all /admin routes and sub-routes, except login
  matcher: ['/admin/:path*'],
};
