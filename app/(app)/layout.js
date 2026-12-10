import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';
import { inisial } from '@/lib/format';
import { Icon, Logo } from '@/components/Icons';
import SidebarLinks from '@/components/SidebarLinks';
import LogoutButton from '@/components/LogoutButton';

const PERAN = { masyarakat: 'Masyarakat', petugas: 'Petugas Layanan', admin: 'Administrator' };

export default async function AppLayout({ children }) {
  const s = await getSession();
  if (!s) redirect('/login');
  const belum = (await query('SELECT COUNT(*)::int AS n FROM notifikasi WHERE pengguna_id=$1 AND NOT sudah_dibaca', [s.id])).rows[0].n;
  const items = [{ href: '/dashboard', label: 'Dashboard', icon: 'home' }];
  if (s.peran === 'masyarakat') items.push({ href: '/pengaduan/baru', label: 'Buat Pengaduan', icon: 'plus' });
  if (s.peran === 'admin') items.push({ href: '/admin/pengguna', label: 'Manajemen Pengguna', icon: 'users' });
  items.push({ href: '/notifikasi', label: 'Notifikasi', icon: 'bell', badge: belum || null });
  items.push({ href: '/lacak', label: 'Lacak Tiket', icon: 'search' });
  if (s.peran !== 'masyarakat') items.push({ href: '/api/laporan?format=csv', label: 'Unduh Laporan', icon: 'download', unduh: true });
  return (
    <div className="shell">
      <aside className="side">
        <Link href="/" className="side-logo"><Logo light /></Link>
        <SidebarLinks items={items} />
        <div className="side-user">
          <div className="avatar">{inisial(s.nama)}</div>
          <div><b>{s.nama}</b><small>{PERAN[s.peran]}</small></div>
        </div>
        <LogoutButton />
      </aside>
      <div className="content">
        <header className="topbar">
          <span className="muted">Selamat datang, <b>{s.nama.split(' ')[0]}</b></span>
          <Link href="/notifikasi" className="bell" aria-label="Notifikasi"><Icon name="bell" />{belum ? <i>{belum}</i> : null}</Link>
        </header>
        <main className="page">{children}</main>
      </div>
    </div>
  );
}
