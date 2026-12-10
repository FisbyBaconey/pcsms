import Link from 'next/link';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';
import { tglPendek } from '@/lib/format';
import Status, { Prioritas } from '@/components/Status';
import { Icon } from '@/components/Icons';

const STATUS = ['diajukan', 'diverifikasi', 'diproses', 'selesai', 'ditolak'];
const IKON = { diajukan: ['inbox', 'i-amber'], diverifikasi: ['check', 'i-blue'], diproses: ['clock', 'i-violet'], selesai: ['shield', 'i-green'], ditolak: ['alert', 'i-red'] };

export default async function Dashboard({ searchParams }) {
  const s = await getSession();
  const filter = STATUS.includes(searchParams.status) ? searchParams.status : null;
  const q = (searchParams.q || '').trim().slice(0, 60);
  const kolom = s.peran === 'masyarakat' ? 'pelapor_id' : s.peran === 'petugas' ? 'petugas_id' : null;
  const base = kolom ? `WHERE g.${kolom}=$1` : 'WHERE $1::int IS NOT NULL';
  const p = [kolom ? s.id : 0];
  const w = []; const dp = [...p];
  if (filter) { dp.push(filter); w.push(`g.status=$${dp.length}`); }
  if (q) { dp.push(`%${q}%`); w.push(`(g.judul ILIKE $${dp.length} OR g.kode_tiket ILIKE $${dp.length})`); }

  const [stat, kat, bln, daftar, belum] = await Promise.all([
    query(`SELECT status, COUNT(*)::int n FROM pengaduan g ${base} GROUP BY status`, p),
    s.peran === 'admin' ? query('SELECT k.nama, COUNT(g.id)::int n FROM kategori k LEFT JOIN pengaduan g ON g.kategori_id=k.id GROUP BY k.nama ORDER BY n DESC') : { rows: [] },
    s.peran !== 'masyarakat' ? query(`SELECT to_char(date_trunc('month',g.dibuat_pada),'Mon') AS b, COUNT(*)::int n FROM pengaduan g ${base} AND g.dibuat_pada > NOW() - interval '6 months' GROUP BY date_trunc('month',g.dibuat_pada) ORDER BY date_trunc('month',g.dibuat_pada)`, p) : { rows: [] },
    query(`SELECT g.id,g.kode_tiket,g.judul,g.status,g.prioritas,g.dibuat_pada,k.nama kategori,pt.nama petugas,u.nama pelapor
             FROM pengaduan g JOIN kategori k ON k.id=g.kategori_id JOIN pengguna u ON u.id=g.pelapor_id LEFT JOIN pengguna pt ON pt.id=g.petugas_id
            ${base} ${w.length ? 'AND ' + w.join(' AND ') : ''} ORDER BY g.dibuat_pada DESC LIMIT 100`, dp),
    s.peran === 'admin' ? query(`SELECT COUNT(*)::int n FROM pengaduan WHERE petugas_id IS NULL AND status NOT IN ('selesai','ditolak')`) : { rows: [{ n: 0 }] },
  ]);
  const hit = Object.fromEntries(stat.rows.map((r) => [r.status, r.n]));
  const total = stat.rows.reduce((a, r) => a + r.n, 0);
  const maks = Math.max(1, ...kat.rows.map((r) => r.n));
  const maksB = Math.max(1, ...bln.rows.map((r) => r.n));
  const judul = s.peran === 'masyarakat' ? 'Pengaduan Saya' : s.peran === 'petugas' ? 'Tugas Saya' : 'Ringkasan Pengaduan';
  const href = (st) => `/dashboard?${new URLSearchParams({ ...(st ? { status: st } : {}), ...(q ? { q } : {}) })}`;

  return (
    <>
      <div className="page-head"><div><h1>{judul}</h1><p className="muted" style={{ margin: 0 }}>{s.peran === 'masyarakat' ? 'Pantau pengaduan yang pernah Anda ajukan.' : s.peran === 'petugas' ? 'Pengaduan yang ditugaskan kepada Anda.' : 'Gambaran seluruh pengaduan pada sistem.'}</p></div>
        {s.peran === 'masyarakat' && <Link href="/pengaduan/baru" className="btn"><Icon name="plus" />Buat Pengaduan</Link>}</div>
      {s.peran === 'admin' && belum.rows[0].n > 0 && <div className="alert" style={{ background: '#fffbeb', border: '1px solid #fde68a', color: '#92400e', marginBottom: 16 }}><b>{belum.rows[0].n} pengaduan</b> belum memiliki petugas penanggung jawab. Buka pengaduan lalu pilih petugas pada panel Tindak Lanjut.</div>}
      <div className="stats">
        <div className="stat"><span className="ic i-slate"><Icon name="file" /></span><div><b>{total}</b><span>Total pengaduan</span></div></div>
        {STATUS.map((x) => <Link key={x} href={href(x)} className="stat"><span className={`ic ${IKON[x][1]}`}><Icon name={IKON[x][0]} /></span><div><b>{hit[x] || 0}</b><span style={{ textTransform: 'capitalize' }}>{x}</span></div></Link>)}
      </div>
      {s.peran !== 'masyarakat' && (
        <div className="cols">
          <div className="card"><h3>Tren pengaduan 6 bulan terakhir</h3>
            {bln.rows.length ? <div className="cols-chart">{bln.rows.map((r) => <div key={r.b}><b>{r.n}</b><i style={{ height: `${(r.n / maksB) * 100}%`, minHeight: 6 }} />{r.b}</div>)}</div> : <div className="empty">Belum ada data.</div>}</div>
          {s.peran === 'admin' && <div className="card bars"><h3>Per kategori</h3>{kat.rows.map((r) => <div className="row" key={r.nama}><span>{r.nama}</span><div className="bar" style={{ width: `${(r.n / maks) * 90}px`, minWidth: 4 }} /><b>{r.n}</b></div>)}</div>}
        </div>)}
      <div className="card">
        <div className="chips"><Link href={href(null)} className={`chip ${!filter ? 'on' : ''}`}>Semua</Link>{STATUS.map((x) => <Link key={x} href={href(x)} className={`chip ${filter === x ? 'on' : ''}`} style={{ textTransform: 'capitalize' }}>{x}</Link>)}</div>
        <form className="filter" action="/dashboard" method="get">{filter && <input type="hidden" name="status" value={filter} />}<input name="q" defaultValue={q} placeholder="Cari judul atau kode tiket…" /><button className="sec"><Icon name="search" />Cari</button></form>
        <div className="tbl-wrap"><table>
          <thead><tr><th>Pengaduan</th><th>Status</th><th>Prioritas</th><th>{s.peran === 'masyarakat' ? 'Petugas' : 'Pelapor'}</th><th>Tanggal</th></tr></thead>
          <tbody>
            {daftar.rows.map((r) => (
              <tr key={r.id}><td><Link href={`/pengaduan/${r.id}`}><b>{r.judul}</b></Link><small><span className="kode">{r.kode_tiket}</span> · {r.kategori}</small></td><td><Status s={r.status} /></td><td><Prioritas p={r.prioritas} /></td><td>{s.peran === 'masyarakat' ? r.petugas || <span className="muted">Belum ditugaskan</span> : r.pelapor}</td><td className="muted">{tglPendek(r.dibuat_pada)}</td></tr>))}
          </tbody>
        </table></div>
        {!daftar.rows.length && <div className="empty"><Icon name="inbox" size={36} /><div>Tidak ada pengaduan yang sesuai.</div></div>}
      </div>
    </>
  );
}
