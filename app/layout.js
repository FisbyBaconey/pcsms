import './globals.css';

export const metadata = { title: 'PCSMS - Pengaduan dan Pelayanan Masyarakat', description: 'Sampaikan pengaduan pelayanan publik dan pantau penanganannya secara transparan.' };
export const dynamic = 'force-dynamic';

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
