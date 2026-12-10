'use client';
import { useState } from 'react';

export default function Kelola({ data }) {
  const [msg, setMsg] = useState('');
  async function toggle(u) {
    const r = await fetch('/api/admin/pengguna', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: u.id, aktif: !u.aktif }) });
    if (r.ok) location.reload(); else setMsg((await r.json()).error);
  }
  async function buat(e) {
    e.preventDefault();
    const r = await fetch('/api/admin/pengguna', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(e.target))) });
    if (r.ok) location.reload(); else setMsg((await r.json()).error);
  }
  return (
    <>
      <div className="page-head"><div><h1>Manajemen Pengguna</h1><p className="muted" style={{ margin: 0 }}>Kelola akun petugas, administrator, dan masyarakat.</p></div></div>
      <div className="card"><div className="tbl-wrap"><table><thead><tr><th>Nama</th><th>Email</th><th>Peran</th><th>Status</th><th></th></tr></thead>
        <tbody>{data.map((u) => <tr key={u.id}><td><b>{u.nama}</b></td><td>{u.email}</td><td style={{ textTransform: 'capitalize' }}>{u.peran}</td>
          <td><span className={`badge ${u.aktif ? 'b-selesai' : 'b-ditolak'}`}>{u.aktif ? 'Aktif' : 'Nonaktif'}</span></td><td><button className="sec" onClick={() => toggle(u)}>{u.aktif ? 'Nonaktifkan' : 'Aktifkan'}</button></td></tr>)}</tbody></table></div>
        {msg && <div className="err">{msg}</div>}</div>
      <form className="card" onSubmit={buat}><h3>Tambah petugas atau administrator</h3>
        <div className="grid2"><div><label style={{ marginTop: 0 }}>Nama</label><input name="nama" required /></div><div><label style={{ marginTop: 0 }}>Email</label><input name="email" type="email" required /></div>
          <div><label>Kata sandi</label><input name="password" type="password" required /></div><div><label>Peran</label><select name="peran"><option value="petugas">Petugas</option><option value="admin">Admin</option></select></div></div>
        <p style={{ marginBottom: 0 }}><button>Tambah akun</button></p>
      </form>
    </>
  );
}
