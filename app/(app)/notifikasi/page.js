import Link from 'next/link';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';
import { tgl } from '@/lib/format';
import { Icon } from '@/components/Icons';
import TandaiBaca from './TandaiBaca';

export default async function Notifikasi() {
  const s = await getSession();
  const r = await query('SELECT id,pengaduan_id,pesan,sudah_dibaca,dibuat_pada FROM notifikasi WHERE pengguna_id=$1 ORDER BY dibuat_pada DESC LIMIT 50', [s.id]);
  return (
    <>
      <div className="page-head"><div><h1>Notifikasi</h1></div><TandaiBaca /></div>
      {r.rows.map((n) => (
        <Link key={n.id} href={n.pengaduan_id ? `/pengaduan/${n.pengaduan_id}` : '/notifikasi'} className={`notif ${n.sudah_dibaca ? '' : 'baru'}`}>
          <span className="ic"><Icon name="bell" size={16} /></span><div><div style={{ fontWeight: n.sudah_dibaca ? 500 : 700 }}>{n.pesan}</div><div className="muted">{tgl(n.dibuat_pada)}</div></div></Link>))}
      {!r.rows.length && <div className="card empty"><Icon name="bell" size={36} /><div>Belum ada notifikasi.</div></div>}
    </>
  );
}
