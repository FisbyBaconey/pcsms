import { query } from '@/lib/db';
import { json } from '@/lib/auth';

// Publik: hanya status & riwayat, tanpa data pribadi pelapor
export const dynamic = 'force-dynamic';

export async function GET(_req, { params }) {
  const r = await query('SELECT id,kode_tiket,judul,status,dibuat_pada FROM pengaduan WHERE kode_tiket=$1', [params.kode.toUpperCase()]);
  const g = r.rows[0];
  if (!g) return json({ error: 'Kode tiket tidak ditemukan' }, 404);
  const riw = await query('SELECT status_baru,diubah_pada FROM riwayat_status WHERE pengaduan_id=$1 ORDER BY diubah_pada,id', [g.id]);
  return json({ kode_tiket: g.kode_tiket, judul: g.judul, status: g.status, dibuat_pada: g.dibuat_pada, riwayat: riw.rows });
}
