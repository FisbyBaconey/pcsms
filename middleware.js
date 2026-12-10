import { NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

export async function middleware(req) {
  const token = req.cookies.get('token')?.value;
  const secret = new TextEncoder().encode(process.env.JWT_SECRET || 'dev-secret-ganti-di-produksi');
  let payload = null;
  try {
    if (token) payload = (await jwtVerify(token, secret)).payload;
  } catch {}
  if (!payload) {
    const url = req.nextUrl.clone();
    url.pathname = '/login';
    return NextResponse.redirect(url);
  }
  if (req.nextUrl.pathname.startsWith('/admin') && payload.peran !== 'admin') {
    const url = req.nextUrl.clone();
    url.pathname = '/dashboard';
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ['/dashboard/:path*', '/pengaduan/:path*', '/admin/:path*', '/notifikasi'] };
