'use client';
import { useEffect, useState } from 'react';
import Status, { Stepper } from '@/components/Status';
import { tgl } from '@/lib/format';

export default function Lacak() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [kode, setKode] = useState('');
  async function cari(k) {
    setErr(''); setD(null);
    const r = await fetch(`/api/track/${encodeURIComponent(k.trim())}`);
    const j = await r.json();
    if (r.ok) setD(j); else setErr(j.error);
  }
  useEffect(() => { const k = new URLSearchParams(location.search).get('kode'); if (k) { setKode(k); cari(k); } }, []);
  return (
    <div className="container" style={{ maxWidth: 760, padding: '40px 20px 80px' }}>
      <h1>Lacak Status Pengaduan</h1><p className="muted">Masukkan kode tiket untuk melihat perkembangan pengaduan. Data pribadi pelapor tidak ditampilkan.</p>
      <form onSubmit={(e) => { e.preventDefault(); cari(kode); }} className="track card" style={{ padding: 14 }}><input value={kode} onChange={(e) => setKode(e.target.value)} placeholder="PCS-20261201-A1B2C3" required /><button>Cari</button></form>
      {err && <div className="err">{err}</div>}
      {d && (
        <div className="card">
          <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}><div><div className="kode">{d.kode_tiket}</div><h2 style={{ margin: '4px 0' }}>{d.judul}</h2></div><Status s={d.status} /></div>
          <p className="muted">Diajukan {tgl(d.dibuat_pada)}</p>
          <div style={{ margin: '22px 0' }}><Stepper status={d.status} /></div>
          <h3>Riwayat</h3>
          <ul className="tl">{d.riwayat.map((r, i) => <li key={i}><Status s={r.status_baru} /> <span className="muted">{tgl(r.diubah_pada)}</span></li>)}</ul>
        </div>
      )}
    </div>
  );
}
