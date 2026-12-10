import Link from 'next/link';
import { getSession } from '@/lib/auth';
import { Logo } from '@/components/Icons';

export default async function PublicLayout({ children }) {
  const s = await getSession();
  return (
    <>
      <header className="pub-header">
        <div className="container pub-bar">
          <Link href="/"><Logo /></Link>
          <nav className="pub-nav">
            <Link href="/">Beranda</Link>
            <Link href="/lacak">Lacak Tiket</Link>
            <Link href="/#alur">Alur Pengaduan</Link>
            <Link href="/#kategori">Kategori</Link>
          </nav>
          <div className="pub-actions">
            {s ? <Link className="btn" href="/dashboard">Buka Dashboard</Link> : (<><Link className="btn btn-ghost" href="/login">Masuk</Link><Link className="btn" href="/register">Daftar</Link></>)}
          </div>
        </div>
      </header>
      {children}
      <footer className="footer">
        <div className="container foot-grid">
          <div><Logo light /><p>Kanal pengaduan pelayanan publik yang transparan, mudah diakses, dan dapat dipantau dari pengajuan sampai penyelesaian.</p></div>
          <div><h4>Tautan</h4><Link href="/lacak">Lacak tiket</Link><Link href="/register">Buat akun</Link><Link href="/login">Masuk petugas</Link></div>
          <div><h4>Layanan</h4><span>Infrastruktur</span><span>Pelayanan administrasi</span><span>Lingkungan</span><span>Fasilitas umum</span></div>
        </div>
        <div className="container foot-copy">© 2026 PCSMS · Proyek Rekayasa Perangkat Lunak Kelompok 11 · Seluruh data pada sistem ini adalah data sintetis.</div>
      </footer>
    </>
  );
}
