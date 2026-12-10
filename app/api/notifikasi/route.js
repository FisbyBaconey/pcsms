import { query } from '@/lib/db';
import { json, requireUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { user, error } = await requireUser();
  if (error) return error;
  const r = await query('SELECT id,pengaduan_id,pesan,sudah_dibaca,dibuat_pada FROM notifikasi WHERE pengguna_id=$1 ORDER BY dibuat_pada DESC LIMIT 50', [user.id]);
  return json({ belum_dibaca: r.rows.filter((n) => !n.sudah_dibaca).length, data: r.rows });
}

export async function PATCH() {
  const { user, error } = await requireUser();
  if (error) return error;
  await query('UPDATE notifikasi SET sudah_dibaca=TRUE WHERE pengguna_id=$1', [user.id]);
  return json({ ok: true });
}
