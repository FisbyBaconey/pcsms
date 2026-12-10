import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { query } from '@/lib/db';
import { json, createToken } from '@/lib/auth';
import { terkunci, catatGagal, resetGagal } from '@/lib/rules';

export async function POST(req) {
  const b = await req.json().catch(() => ({}));
  const email = String(b.email || '').trim().toLowerCase();
  if (terkunci(email)) return json({ error: 'Terlalu banyak percobaan. Coba lagi dalam 15 menit.' }, 429);

  const r = await query('SELECT id,nama,peran,password_hash,aktif FROM pengguna WHERE email=$1', [email]);
  const u = r.rows[0];
  const cocok = u && (await bcrypt.compare(String(b.password || ''), u.password_hash));
  if (!cocok || !u.aktif) {
    catatGagal(email);
    return json({ error: 'Email atau kata sandi salah' }, 401); // pesan sama: tidak membocorkan keberadaan akun
  }
  resetGagal(email);
  const token = await createToken(u);
  cookies().set('token', token, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 8 * 3600, secure: process.env.NODE_ENV === 'production' });
  return json({ ok: true, peran: u.peran });
}
