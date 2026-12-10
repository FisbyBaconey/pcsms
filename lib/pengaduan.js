import { query } from '@/lib/db';

export async function ambilDetail(id, user) {
  const r = await query(
    `SELECT g.*, k.nama AS kategori, u.nama AS pelapor, pt.nama AS petugas
       FROM pengaduan g JOIN kategori k ON k.id=g.kategori_id JOIN pengguna u ON u.id=g.pelapor_id
       LEFT JOIN pengguna pt ON pt.id=g.petugas_id WHERE g.id=$1`, [id]);
  const g = r.rows[0];
  if (!g) return null;
  const boleh = user.peran === 'admin' || (user.peran === 'masyarakat' && g.pelapor_id === user.id) || (user.peran === 'petugas' && g.petugas_id === user.id);
  if (!boleh) return 'dilarang';
  const [lamp, tang, riw] = await Promise.all([
    query('SELECT id,nama_asli,tipe_mime,ukuran_byte FROM lampiran WHERE pengaduan_id=$1 ORDER BY id', [id]),
    query('SELECT t.id,t.isi,t.dibuat_pada,u.nama AS penulis,u.peran FROM tanggapan t JOIN pengguna u ON u.id=t.penulis_id WHERE t.pengaduan_id=$1 ORDER BY t.dibuat_pada', [id]),
    query('SELECT r.status_lama,r.status_baru,r.catatan,r.diubah_pada,u.nama AS pengubah FROM riwayat_status r JOIN pengguna u ON u.id=r.diubah_oleh WHERE r.pengaduan_id=$1 ORDER BY r.diubah_pada,r.id', [id]),
  ]);
  return { ...g, lampiran: lamp.rows, tanggapan: tang.rows, riwayat: riw.rows };
}
