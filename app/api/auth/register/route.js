import bcrypt from 'bcryptjs';
import { query } from '@/lib/db';
import { json } from '@/lib/auth';
import { validasiEmail, validasiPassword } from '@/lib/rules';

export async function POST(req) {
  const b = await req.json().catch(() => ({}));
  const nama = String(b.nama || '').trim();
  const email = String(b.email || '').trim().toLowerCase();
  if (nama.length < 3 || nama.length > 100) return json({ error: 'Nama 3-100 karakter' }, 400);
  if (!validasiEmail(email)) return json({ error: 'Format email tidak valid' }, 400);
  const errPw = validasiPassword(b.password);
  if (errPw) return json({ error: errPw }, 400);

  const ada = await query('SELECT 1 FROM pengguna WHERE email=$1', [email]);
  if (ada.rowCount) return json({ error: 'Email sudah terdaftar' }, 409);

  const hash = await bcrypt.hash(b.password, 10);
  // Peran selalu 'masyarakat' pada registrasi publik (mencegah eskalasi hak akses)
  await query('INSERT INTO pengguna (nama,email,password_hash,peran) VALUES ($1,$2,$3,$4)', [nama, email, hash, 'masyarakat']);
  return json({ ok: true }, 201);
}
