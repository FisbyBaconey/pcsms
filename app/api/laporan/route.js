import { query } from '@/lib/db';
import { json, requireUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const esc = (v) => {
  let s = v == null ? '' : String(v instanceof Date ? v.toISOString() : v);
  if (/^[=+\-@]/.test(s)) s = "'" + s; // cegah CSV/formula injection
  return `"${s.replaceAll('"', '""')}"`;
};

// Laporan pengaduan per periode. ?dari=YYYY-MM-DD&sampai=YYYY-MM-DD (opsional)
export async function GET(req) {
  const { user, error } = await requireUser(['petugas', 'admin']);
  if (error) return error;
  const sp = new URL(req.url).searchParams;
  const w = [];
  const p = [];
  const tgl = /^\d{4}-\d{2}-\d{2}$/;
  if (tgl.test(sp.get('dari') || '')) { p.push(sp.get('dari')); w.push(`g.dibuat_pada >= $${p.length}::date`); }
  if (tgl.test(sp.get('sampai') || '')) { p.push(sp.get('sampai')); w.push(`g.dibuat_pada < ($${p.length}::date + 1)`); }
  if (user.peran === 'petugas') { p.push(user.id); w.push(`g.petugas_id=$${p.length}`); }
  const r = await query(
    `SELECT g.kode_tiket,g.judul,k.nama AS kategori,g.status,g.prioritas,u.nama AS pelapor,pt.nama AS petugas,g.dibuat_pada,g.diperbarui_pada
       FROM pengaduan g JOIN kategori k ON k.id=g.kategori_id JOIN pengguna u ON u.id=g.pelapor_id
       LEFT JOIN pengguna pt ON pt.id=g.petugas_id ${w.length ? 'WHERE ' + w.join(' AND ') : ''} ORDER BY g.dibuat_pada DESC`, p);
  if (sp.get('format') !== 'csv') return json({ jumlah: r.rowCount, data: r.rows });
  const kolom = ['kode_tiket', 'judul', 'kategori', 'status', 'prioritas', 'pelapor', 'petugas', 'dibuat_pada', 'diperbarui_pada'];
  const csv = [kolom.join(','), ...r.rows.map((x) => kolom.map((c) => esc(x[c])).join(','))].join('\r\n');
  return new Response('\uFEFF' + csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="laporan-pengaduan.csv"' } });
}
