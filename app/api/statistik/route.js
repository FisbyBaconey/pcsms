import { query } from '@/lib/db';
import { json, requireUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { user, error } = await requireUser(['petugas', 'admin']);
  if (error) return error;
  const scope = user.peran === 'petugas' ? 'WHERE petugas_id=$1' : 'WHERE $1::int IS NOT NULL';
  const p = [user.peran === 'petugas' ? user.id : 0];
  const [st, kat, bln, avg] = await Promise.all([
    query(`SELECT status, COUNT(*)::int AS jumlah FROM pengaduan ${scope} GROUP BY status`, p),
    query(`SELECT k.nama, COUNT(g.id)::int AS jumlah FROM kategori k LEFT JOIN pengaduan g ON g.kategori_id=k.id ${user.peran === 'petugas' ? 'AND g.petugas_id=$1' : ''} GROUP BY k.nama ORDER BY jumlah DESC`, user.peran === 'petugas' ? p : []),
    query(`SELECT to_char(date_trunc('month',dibuat_pada),'YYYY-MM') AS bulan, COUNT(*)::int AS jumlah FROM pengaduan ${scope} GROUP BY 1 ORDER BY 1 DESC LIMIT 6`, p),
    query(`SELECT ROUND(AVG(EXTRACT(EPOCH FROM (diperbarui_pada - dibuat_pada))/3600)::numeric,1) AS jam FROM pengaduan ${scope} AND status='selesai'`, p),
  ]);
  return json({ per_status: st.rows, per_kategori: kat.rows, per_bulan: bln.rows.reverse(), rata_penyelesaian_jam: avg.rows[0].jam });
}
