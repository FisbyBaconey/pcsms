import { pool, query } from '@/lib/db';
import { json, requireUser } from '@/lib/auth';
import { bolehPindahStatus } from '@/lib/rules';
import { ambilDetail } from '@/lib/pengaduan';

export const dynamic = 'force-dynamic';

export async function GET(_req, { params }) {
  const { user, error } = await requireUser();
  if (error) return error;
  const d = await ambilDetail(Number(params.id), user);
  if (!d) return json({ error: 'Tidak ditemukan' }, 404);
  if (d === 'dilarang') return json({ error: 'Akses ditolak' }, 403);
  return json(d);
}

export async function PATCH(req, { params }) {
  const { user, error } = await requireUser(['petugas', 'admin']);
  if (error) return error;
  const id = Number(params.id);
  const b = await req.json().catch(() => ({}));
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const r = await client.query('SELECT * FROM pengaduan WHERE id=$1 FOR UPDATE', [id]);
    const g = r.rows[0];
    if (!g) { await client.query('ROLLBACK'); return json({ error: 'Tidak ditemukan' }, 404); }
    if (user.peran === 'petugas' && g.petugas_id !== user.id) { await client.query('ROLLBACK'); return json({ error: 'Bukan pengaduan yang ditugaskan kepada Anda' }, 403); }

    if (b.aksi === 'tugaskan') {
      if (user.peran !== 'admin') { await client.query('ROLLBACK'); return json({ error: 'Hanya admin yang dapat menugaskan' }, 403); }
      const pt = await client.query(`SELECT id FROM pengguna WHERE id=$1 AND peran='petugas' AND aktif`, [Number(b.petugas_id)]);
      if (!pt.rowCount) { await client.query('ROLLBACK'); return json({ error: 'Petugas tidak valid' }, 400); }
      const prio = ['rendah', 'sedang', 'tinggi'].includes(b.prioritas) ? b.prioritas : g.prioritas;
      await client.query('UPDATE pengaduan SET petugas_id=$1, prioritas=$2, diperbarui_pada=NOW() WHERE id=$3', [pt.rows[0].id, prio, id]);
      await client.query(`INSERT INTO notifikasi (pengguna_id,pengaduan_id,pesan) VALUES ($1,$2,$3)`, [pt.rows[0].id, id, `Anda ditugaskan menangani ${g.kode_tiket}`]);
    } else if (b.aksi === 'status') {
      if (!bolehPindahStatus(g.status, b.status)) {
        await client.query('ROLLBACK');
        return json({ error: `Perubahan status ${g.status} → ${b.status} tidak diizinkan` }, 422);
      }
      const catatan = String(b.catatan || '').trim();
      if (b.status === 'ditolak' && catatan.length < 5) { await client.query('ROLLBACK'); return json({ error: 'Alasan penolakan wajib diisi' }, 400); }
      await client.query('UPDATE pengaduan SET status=$1, diperbarui_pada=NOW() WHERE id=$2', [b.status, id]);
      await client.query(`INSERT INTO riwayat_status (pengaduan_id,status_lama,status_baru,diubah_oleh,catatan) VALUES ($1,$2,$3,$4,$5)`, [id, g.status, b.status, user.id, catatan || null]);
      await client.query(`INSERT INTO notifikasi (pengguna_id,pengaduan_id,pesan) VALUES ($1,$2,$3)`, [g.pelapor_id, id, `Status ${g.kode_tiket} kini: ${b.status}`]);
    } else {
      await client.query('ROLLBACK');
      return json({ error: 'Aksi tidak dikenal' }, 400);
    }
    await client.query('COMMIT');
    return json({ ok: true });
  } catch (e) {
    await client.query('ROLLBACK');
    console.error(e);
    return json({ error: 'Gagal memperbarui' }, 500);
  } finally {
    client.release();
  }
}
