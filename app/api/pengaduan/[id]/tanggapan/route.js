import { query } from '@/lib/db';
import { json, requireUser } from '@/lib/auth';
import { ambilDetail } from '@/lib/pengaduan';

export async function POST(req, { params }) {
  const { user, error } = await requireUser();
  if (error) return error;
  const id = Number(params.id);
  const d = await ambilDetail(id, user);
  if (!d) return json({ error: 'Tidak ditemukan' }, 404);
  if (d === 'dilarang') return json({ error: 'Akses ditolak' }, 403);
  const b = await req.json().catch(() => ({}));
  const isi = String(b.isi || '').trim();
  if (isi.length < 2 || isi.length > 2000) return json({ error: 'Tanggapan 2-2000 karakter' }, 400);

  await query('INSERT INTO tanggapan (pengaduan_id,penulis_id,isi) VALUES ($1,$2,$3)', [id, user.id, isi]);
  const target = user.id === d.pelapor_id ? d.petugas_id : d.pelapor_id;
  if (target) await query('INSERT INTO notifikasi (pengguna_id,pengaduan_id,pesan) VALUES ($1,$2,$3)', [target, id, `Tanggapan baru pada ${d.kode_tiket}`]);
  return json({ ok: true }, 201);
}
