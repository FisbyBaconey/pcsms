import { query } from '@/lib/db';
import { json } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const r = await query('SELECT id,nama,deskripsi FROM kategori ORDER BY nama');
  return json(r.rows);
}
