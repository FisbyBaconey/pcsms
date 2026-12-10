import Link from 'next/link';
import { query } from '@/lib/db';
import { Icon } from '@/components/Icons';

const ICON = { Infrastruktur: 'pin', 'Pelayanan Administrasi': 'file', Lingkungan: 'shield', 'Fasilitas Umum': 'home', 'Keamanan dan Ketertiban': 'alert' };

export default async function Home() {
  const [s, kat] = await Promise.all([
    query(`SELECT COUNT(*)::int total, COUNT(*) FILTER (WHERE status='selesai')::int selesai,
           ROUND(AVG(EXTRACT(EPOCH FROM (diperbarui_pada-dibuat_pada))/86400) FILTER (WHERE status='selesai')::numeric,1) hari FROM pengaduan`),
    query('SELECT nama,deskripsi FROM kategori ORDER BY id'),
  ]);
  const st = s.rows[0];
  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <h1>Suara Anda, layanan yang lebih baik.</h1>
            <p>Sampaikan pengaduan pelayanan publik, lampirkan bukti, dan pantau penanganannya secara transparan dari pengajuan hingga selesai.</p>
            <div className="row"><Link href="/register" className="btn btn-white btn-lg">Buat Pengaduan</Link><Link href="/login" className="btn btn-lg" style={{ background: 'transparent', borderColor: 'rgba(255,255,255,.5)' }}>Masuk</Link></div>
          </div>
          <div className="hero-card">
            <h3>Lacak status pengaduan</h3>
            <p className="muted">Masukkan kode tiket yang Anda terima saat mengajukan pengaduan.</p>
            <form action="/lacak" method="get" className="track"><input name="kode" placeholder="PCS-20261201-A1B2C3" required /><button><Icon name="search" />Cari</button></form>
          </div>
        </div>
      </section>
      <section className="stat-strip"><div className="container">
        <div className="big"><b>{st.total}</b><span>Pengaduan diterima</span></div>
        <div className="big"><b>{st.selesai}</b><span>Pengaduan telah diselesaikan</span></div>
        <div className="big"><b>{st.hari ?? '-'} hari</b><span>Rata-rata waktu penyelesaian</span></div>
      </div></section>
      <section className="sec-block" id="alur"><div className="container">
        <h2>Bagaimana pengaduan diproses</h2><p className="lead">Empat tahap yang jelas, dan setiap perubahan status tercatat serta dapat Anda lihat.</p>
        <div className="steps">
          {[['Ajukan', 'Isi formulir, pilih kategori, dan lampirkan foto atau dokumen sebagai bukti.'], ['Verifikasi', 'Petugas memeriksa kelengkapan dan kelayakan pengaduan Anda.'], ['Proses', 'Pengaduan ditangani oleh petugas penanggung jawab dan Anda dapat berdialog.'], ['Selesai', 'Anda menerima pemberitahuan dan seluruh riwayat tindak lanjut tersimpan.']].map(([t, d], i) => (
            <div className="step" key={t}><i>{i + 1}</i><h3>{t}</h3><p>{d}</p></div>))}
        </div>
      </div></section>
      <section className="sec-block" id="kategori"><div className="container">
        <h2>Kategori pengaduan</h2><p className="lead">Pilih kategori yang paling sesuai agar pengaduan sampai ke petugas yang tepat.</p>
        <div className="cat-grid">{kat.rows.map((k) => <div className="cat" key={k.nama}><span className="ic"><Icon name={ICON[k.nama] || 'file'} /></span><div><b>{k.nama}</b><small>{k.deskripsi}</small></div></div>)}</div>
      </div></section>
      <section className="cta"><div className="container"><div><h2>Siap menyampaikan pengaduan?</h2><p>Daftar gratis dan pantau perkembangannya kapan saja.</p></div><Link href="/register" className="btn btn-white btn-lg">Daftar Sekarang</Link></div></section>
    </>
  );
}
