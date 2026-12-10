'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Icon } from '@/components/Icons';

export default function Register() {
  const [msg, setMsg] = useState({ t: '', ok: false });
  async function submit(e) {
    e.preventDefault();
    const r = await fetch('/api/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(e.target))) });
    const d = await r.json();
    if (r.ok) { setMsg({ t: 'Pendaftaran berhasil. Mengalihkan ke halaman masuk…', ok: true }); setTimeout(() => (location.href = '/login'), 1200); }
    else setMsg({ t: d.error, ok: false });
  }
  return (
    <div className="auth">
      <div className="auth-side"><h2>Buat akun masyarakat</h2><p>Dengan akun, Anda dapat mengajukan pengaduan, mengunggah bukti, dan memantau tindak lanjutnya.</p>
        <ul><li><Icon name="check" />Gratis dan hanya butuh email</li><li><Icon name="check" />Dapatkan kode tiket untuk setiap pengaduan</li><li><Icon name="check" />Notifikasi saat status berubah</li></ul></div>
      <div className="auth-main"><form className="auth-form" onSubmit={submit}>
        <h1>Daftar</h1>
        <label>Nama lengkap</label><input name="nama" required minLength={3} autoComplete="name" />
        <label>Email</label><input name="email" type="email" required autoComplete="username" />
        <label>Kata sandi</label><input name="password" type="password" required minLength={8} autoComplete="new-password" />
        <div className="hint">Minimal 8 karakter, mengandung huruf dan angka.</div>
        {msg.t && <div className={msg.ok ? 'ok' : 'err'}>{msg.t}</div>}
        <p><button style={{ width: '100%', justifyContent: 'center' }}>Daftar</button></p>
        <p className="muted">Sudah punya akun? <Link href="/login">Masuk</Link></p>
      </form></div>
    </div>
  );
}
