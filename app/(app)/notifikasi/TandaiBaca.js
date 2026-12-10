'use client';
export default function TandaiBaca() {
  return <button className="sec" onClick={async () => { await fetch('/api/notifikasi', { method: 'PATCH' }); location.reload(); }}>Tandai semua dibaca</button>;
}
