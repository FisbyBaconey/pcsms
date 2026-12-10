import bcrypt from 'bcryptjs';
import { query } from '@/lib/db';
import { json, requireUser } from '@/lib/auth';
import { validasiEmail, validasiPassword } from '@/lib/rules';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { error } = await requireUser(['admin']);
  if (error) return error;
  const r = await query('SELECT id,nama,email,peran,aktif,dibuat_pada FROM pengguna ORDER BY id');
  return json(r.rows);
}

export async function POST(req) {
  const { error } = await requireUser(['admin']);
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  const email = String(b.email || '').trim().toLowerCase();
  if (!['petugas', 'admin'].includes(b.peran)) return json({ error: 'Peran harus petugas atau admin' }, 400);
  if (String(b.nama || '').trim().length < 3) return json({ error: 'Nama minimal 3 karakter' }, 400);
  if (!validasiEmail(email)) return json({ error: 'Email tidak valid' }, 400);
  const e = validasiPassword(b.password);
  if (e) return json({ error: e }, 400);
  if ((await query('SELECT 1 FROM pengguna WHERE email=$1', [email])).rowCount) return json({ error: 'Email sudah terdaftar' }, 409);
  await query('INSERT INTO pengguna (nama,email,password_hash,peran) VALUES ($1,$2,$3,$4)', [b.nama.trim(), email, await bcrypt.hash(b.password, 10), b.peran]);
  return json({ ok: true }, 201);
}

export async function PATCH(req) {
  const { user, error } = await requireUser(['admin']);
  if (error) return error;
  const b = await req.json().catch(() => ({}));
  const id = Number(b.id);
  if (id === user.id) return json({ error: 'Tidak dapat mengubah akun sendiri' }, 400);
  if (typeof b.aktif === 'boolean') await query('UPDATE pengguna SET aktif=$1 WHERE id=$2', [b.aktif, id]);
  if (['masyarakat', 'petugas', 'admin'].includes(b.peran)) await query('UPDATE pengguna SET peran=$1 WHERE id=$2', [b.peran, id]);
  return json({ ok: true });
}
