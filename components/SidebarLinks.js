'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon } from './Icons';

export default function SidebarLinks({ items }) {
  const path = usePathname();
  return (
    <nav className="side-nav">
      {items.map((it) => {
        const aktif = it.href === '/dashboard' ? path === '/dashboard' : path.startsWith(it.href.split('?')[0]);
        const cls = aktif ? 'active' : '';
        return it.unduh
          ? <a key={it.href} href={it.href} className={cls}><Icon name={it.icon} />{it.label}</a>
          : <Link key={it.href} href={it.href} className={cls}><Icon name={it.icon} />{it.label}{it.badge ? <em>{it.badge}</em> : null}</Link>;
      })}
    </nav>
  );
}
