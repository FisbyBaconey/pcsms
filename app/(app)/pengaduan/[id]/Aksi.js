'use client';
import { useState } from 'react';

async function kirim(url, method, body) {
  const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return { ok: r.ok, d: await r.json() };
}
const LABEL = { diverifikasi: 'Verifikasi', diproses: 'Mulai proses', selesai: 'Tandai selesai', ditolak: 'Tolak' };

export function Tanggapan({ id }) {
  const [err, setErr] = useState('');
  async function submit(e) {
    e.preventDefault();
    const { ok, d } = await kirim(`/api/pengaduan/${id}/tanggapan`, 'POST', { isi: new FormData(e.target).get('isi') });
    if (ok) location.reload(); else setErr(d.error);
  }
  return (
    <form onSubmit={submit} style={{ marginTop: 8 }}>
      <textarea name="isi" rows={3} placeholder="Tulis tanggapan…" required />
      {err && <div className="err">{err}</div>}
      <p style={{ marginBottom: 0 }}><button>Kirim tanggapan</button></p>
    </form>
  );
}

export default function Aksi({ id, peran, berikut, petugas, petugasId, prioritas }) {
  const [err, setErr] = useState('');
  const [catatan, setCatatan] = useState('');
  async function ubah(st) {
    const { ok, d } = await kirim(`/api/pengaduan/${id}`, 'PATCH', { aksi: 'status', status: st, catatan });
    if (ok) location.reload(); else setErr(d.error);
  }
  async function tugaskan(e) {
    e.preventDefault();
    const { ok, d } = await kirim(`/api/pengaduan/${id}`, 'PATCH', { aksi: 'tugaskan', ...Object.fromEntries(new FormData(e.target)) });
    if (ok) location.reload(); else setErr(d.error);
  }
  return (
    <div className="card"><h3>Tindak lanjut</h3>
      {peran === 'admin' && (
        <form onSubmit={tugaskan} className="row" style={{ marginBottom: 16, flexWrap: 'wrap' }}>
          <select name="petugas_id" defaultValue={petugasId || ''} required style={{ flex: 2, minWidth: 180 }}><option value="" disabled>Pilih petugas</option>{petugas.map((p) => <option key={p.id} value={p.id}>{p.nama}</option>)}</select>
          <select name="prioritas" defaultValue={prioritas} style={{ flex: 1, minWidth: 110 }}><option value="rendah">Rendah</option><option value="sedang">Sedang</option><option value="tinggi">Tinggi</option></select>
          <button className="sec">Tugaskan</button>
        </form>)}
      {berikut.length ? (<>
        <label style={{ marginTop: 0 }}>Catatan perubahan status</label><input value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Wajib diisi jika menolak pengaduan" />
        <div className="row" style={{ marginTop: 12, flexWrap: 'wrap' }}>{berikut.map((st) => <button key={st} className={st === 'ditolak' ? 'red' : ''} onClick={() => ubah(st)}>{LABEL[st]}</button>)}</div></>)
        : <p className="muted" style={{ margin: 0 }}>Pengaduan berstatus akhir dan tidak dapat diubah lagi.</p>}
      {err && <div className="err">{err}</div>}
    </div>
  );
}
