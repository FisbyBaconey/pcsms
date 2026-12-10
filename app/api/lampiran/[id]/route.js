import fs from 'fs/promises';
import path from 'path';
import { query } from '@/lib/db';
import { json, requireUser } from '@/lib/auth';

export async function GET(_req, { params }) {
  const { user, error } = await requireUser();
  if (error) return error;
  const r = await query(
    `SELECT l.nama_asli,l.nama_tersimpan,l.tipe_mime,g.pelapor_id,g.petugas_id
       FROM lampiran l JOIN pengaduan g ON g.id=l.pengaduan_id WHERE l.id=$1`, [Number(params.id)]);
  const l = r.rows[0];
  if (!l) return json({ error: 'Tidak ditemukan' }, 404);
  const boleh = user.peran === 'admin' || l.pelapor_id === user.id || l.petugas_id === user.id;
  if (!boleh) return json({ error: 'Akses ditolak' }, 403);
  const buf = await fs.readFile(path.join(process.cwd(), 'uploads', path.basename(l.nama_tersimpan)));
  return new Response(buf, {
    headers: {
      'Content-Type': l.tipe_mime,
      'Content-Disposition': `inline; filename="${encodeURIComponent(l.nama_asli)}"`,
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
