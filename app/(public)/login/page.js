'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Icon } from '@/components/Icons';

export default function Login() {
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setBusy(true); setErr('');
    const r = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(e.target))) });
    const d = await r.json();
    if (r.ok) location.href = '/dashboard'; else { setErr(d.error); setBusy(false); }
  }
  return (
    <div className="auth">
      <div className="auth-side"><h2>Selamat datang kembali</h2><p>Masuk untuk memantau pengaduan Anda atau menindaklanjuti pengaduan yang ditugaskan.</p>
        <ul><li><Icon name="check" />Status pengaduan real-time</li><li><Icon name="check" />Riwayat tindak lanjut transparan</li><li><Icon name="check" />Akses sesuai peran pengguna</li></ul></div>
      <div className="auth-main"><form className="auth-form" onSubmit={submit}>
        <h1>Masuk</h1><p className="muted">Gunakan akun yang terdaftar pada sistem.</p>
        <label>Email</label><input name="email" type="email" autoComplete="username" required />
        <label>Kata sandi</label><input name="password" type="password" autoComplete="current-password" required />
        {err && <div className="err">{err}</div>}
        <p><button disabled={busy} style={{ width: '100%', justifyContent: 'center' }}>{busy ? 'Memproses…' : 'Masuk'}</button></p>
        <p className="muted">Belum punya akun? <Link href="/register">Daftar sebagai masyarakat</Link></p>
      </form></div>
    </div>
  );
}
