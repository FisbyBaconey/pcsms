'use client';
import { Icon } from './Icons';
export default function LogoutButton() {
  return (
    <button className="side-logout" onClick={async () => { await fetch('/api/auth/logout', { method: 'POST' }); location.href = '/login'; }}>
      <Icon name="logout" />Keluar
    </button>
  );
}
