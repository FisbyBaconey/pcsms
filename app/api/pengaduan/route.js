import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { pool, query } from '@/lib/db';
import { json, requireUser } from '@/lib/auth';
import { MAKS_FILE, MAKS_UKURAN, ekstensiTipe, cocokMagicBytes } from '@/lib/rules';

export const dynamic = 'force-dynamic';
const UPLOAD_DIR = path.join(process.cwd(), 'uploads');

export async function GET(req) {
  const { user, error } = await requireUser();
  if (error) return error;
  const sp = new URL(req.url).searchParams;
  const w = [];
  const p = [];
  if (user.peran === 'masyarakat') { p.push(user.id); w.push(`g.pelapor_id=$${p.length}`); }
  if (user.peran === 'petugas') { p.push(user.id); w.push(`g.petugas_id=$${p.length}`); }
  if (sp.get('status')) { p.push(sp.get('status')); w.push(`g.status=$${p.length}`); }
  if (sp.get('kategori')) { p.push(Number(sp.get('kategori'))); w.push(`g.kategori_id=$${p.length}`); }
  if (sp.get('q')) { p.push(`%${sp.get('q')}%`); w.push(`(g.judul ILIKE $${p.length} OR g.kode_tiket ILIKE $${p.length})`); }
  const r = await query(
    `SELECT g.id,g.kode_tiket,g.judul,g.status,g.prioritas,g.dibuat_pada,k.nama AS kategori,
            u.nama AS pelapor, pt.nama AS petugas
       FROM pengaduan g JOIN kategori k ON k.id=g.kategori_id
       JOIN pengguna u ON u.id=g.pelapor_id LEFT JOIN pengguna pt ON pt.id=g.petugas_id
      ${w.length ? 'WHERE ' + w.join(' AND ') : ''} ORDER BY g.dibuat_pada DESC LIMIT 200`, p);
  return json(r.rows);
}

export async function POST(req) {
  const { user, error } = await requireUser(['masyarakat']);
  if (error) return error;

  const fd = await req.formData().catch(() => null);
  if (!fd) return json({ error: 'Data tidak valid' }, 400);
  const judul = String(fd.get('judul') || '').trim();
  const deskripsi = String(fd.get('deskripsi') || '').trim();
  const lokasi = String(fd.get('lokasi') || '').trim();
  const kategori_id = Number(fd.get('kategori_id'));
  if (judul.length < 5 || judul.length > 150) return json({ error: 'Judul 5-150 karakter' }, 400);
  if (deskripsi.length < 10) return json({ error: 'Deskripsi minimal 10 karakter' }, 400);
  const kat = await query('SELECT 1 FROM kategori WHERE id=$1', [kategori_id]);
  if (!kat.rowCount) return json({ error: 'Kategori tidak valid' }, 400);

  const files = fd.getAll('berkas').filter((f) => typeof f !== 'string' && f.size > 0);
  if (files.length > MAKS_FILE) return json({ error: `Maksimal ${MAKS_FILE} berkas` }, 400);
  const siap = [];
  for (const f of files) {
    const ext = ekstensiTipe(f.type);
    if (!ext) return json({ error: `Tipe berkas ${f.name} tidak diizinkan (JPG, PNG, PDF)` }, 400);
    if (f.size > MAKS_UKURAN) return json({ error: `Berkas ${f.name} melebihi 2 MB` }, 400);
    const buf = Buffer.from(await f.arrayBuffer());
    if (!cocokMagicBytes(buf, f.type)) return json({ error: `Isi berkas ${f.name} tidak sesuai tipenya` }, 400);
    siap.push({ buf, ext, nama: f.name.slice(0, 200), mime: f.type, ukuran: f.size });
  }

  const tgl = new Date().toISOString().slice(0, 10).replaceAll('-', '');
  const kode = `PCS-${tgl}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  await fs.mkdir(UPLOAD_DIR, { recursive: true });

  const client = await pool.connect();
  const tersimpan = [];
  try {
    await client.query('BEGIN');
    const ins = await client.query(
      `INSERT INTO pengaduan (kode_tiket,pelapor_id,kategori_id,judul,deskripsi,lokasi) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
      [kode, user.id, kategori_id, judul, deskripsi, lokasi || null]);
    const id = ins.rows[0].id;
    await client.query(`INSERT INTO riwayat_status (pengaduan_id,status_lama,status_baru,diubah_oleh) VALUES ($1,NULL,'diajukan',$2)`, [id, user.id]);
    for (const f of siap) {
      const nama = `${crypto.randomUUID()}.${f.ext}`;
      await fs.writeFile(path.join(UPLOAD_DIR, nama), f.buf);
      tersimpan.push(nama);
      await client.query(
        `INSERT INTO lampiran (pengaduan_id,nama_asli,nama_tersimpan,tipe_mime,ukuran_byte) VALUES ($1,$2,$3,$4,$5)`,
        [id, f.nama, nama, f.mime, f.ukuran]);
    }
    await client.query(
      `INSERT INTO notifikasi (pengguna_id,pengaduan_id,pesan) SELECT id,$1,$2 FROM pengguna WHERE peran='admin' AND aktif`,
      [id, `Pengaduan baru ${kode}: ${judul}`.slice(0, 255)]);
    await client.query('COMMIT');
    return json({ id, kode_tiket: kode }, 201);
  } catch (e) {
    await client.query('ROLLBACK');
    await Promise.all(tersimpan.map((n) => fs.unlink(path.join(UPLOAD_DIR, n)).catch(() => {})));
    console.error(e);
    return json({ error: 'Gagal menyimpan pengaduan' }, 500);
  } finally {
    client.release();
  }
}
