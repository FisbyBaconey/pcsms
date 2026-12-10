'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function Baru() {
  const [kat, setKat] = useState([]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { fetch('/api/kategori').then((r) => r.json()).then(setKat); }, []);
  async function submit(e) {
    e.preventDefault(); setBusy(true); setErr('');
    const r = await fetch('/api/pengaduan', { method: 'POST', body: new FormData(e.target) });
    const d = await r.json();
    if (r.ok) location.href = `/pengaduan/${d.id}`; else { setErr(d.error); setBusy(false); }
  }
  return (
    <>
      <div className="page-head"><div><h1>Buat Pengaduan</h1><p className="muted" style={{ margin: 0 }}>Jelaskan masalah dengan jelas agar dapat segera ditindaklanjuti.</p></div></div>
      <form className="card" onSubmit={submit} style={{ maxWidth: 760 }}>
        <label style={{ marginTop: 0 }}>Judul pengaduan</label><input name="judul" required minLength={5} maxLength={150} placeholder="Contoh: Lampu jalan padam di Lorong Mawar" />
        <div className="grid2"><div><label>Kategori</label><select name="kategori_id" required defaultValue=""><option value="" disabled>Pilih kategori</option>{kat.map((k) => <option key={k.id} value={k.id}>{k.nama}</option>)}</select></div>
          <div><label>Lokasi kejadian</label><input name="lokasi" maxLength={200} placeholder="Jalan / kelurahan / patokan" /></div></div>
        <label>Uraian pengaduan</label><textarea name="deskripsi" rows={6} required minLength={10} placeholder="Ceritakan kronologi dan dampaknya…" />
        <label>Bukti pendukung (opsional)</label><input name="berkas" type="file" multiple accept=".jpg,.jpeg,.png,.pdf" />
        <div className="hint">Maksimal 3 berkas JPG, PNG, atau PDF, masing-masing hingga 2 MB.</div>
        {err && <div className="err">{err}</div>}
        <div className="row" style={{ marginTop: 18 }}><button disabled={busy}>{busy ? 'Mengirim…' : 'Kirim Pengaduan'}</button><Link href="/dashboard" className="btn btn-ghost">Batal</Link></div>
      </form>
    </>
  );
}
