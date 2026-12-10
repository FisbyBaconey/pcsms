import { query } from '@/lib/db';
import Kelola from './Kelola';

export default async function Pengguna() {
  const r = await query('SELECT id,nama,email,peran,aktif FROM pengguna ORDER BY peran, nama');
  return <Kelola data={r.rows} />;
}
