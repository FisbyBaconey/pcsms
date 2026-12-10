// Aturan bisnis murni (tanpa dependensi) agar mudah diuji.
export const ALUR_STATUS = {
  diajukan: ['diverifikasi', 'ditolak'],
  diverifikasi: ['diproses', 'ditolak'],
  diproses: ['selesai'],
  selesai: [],
  ditolak: [],
};

export function bolehPindahStatus(dari, ke) {
  return (ALUR_STATUS[dari] || []).includes(ke);
}

export const MAKS_FILE = 3;
export const MAKS_UKURAN = 2 * 1024 * 1024; // 2 MB
const TIPE = { 'image/jpeg': 'jpg', 'image/png': 'png', 'application/pdf': 'pdf' };

export function ekstensiTipe(mime) {
  return TIPE[mime] || null;
}

/** Validasi magic bytes agar ekstensi/mime tidak bisa dipalsukan. */
export function cocokMagicBytes(buf, mime) {
  if (mime === 'image/jpeg') return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  if (mime === 'image/png')
    return buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (mime === 'application/pdf') return buf.subarray(0, 5).toString('latin1') === '%PDF-';
  return false;
}

export function validasiPassword(pw) {
  if (typeof pw !== 'string' || pw.length < 8) return 'Kata sandi minimal 8 karakter';
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return 'Kata sandi harus mengandung huruf dan angka';
  return null;
}

export function validasiEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 120;
}

// Pembatas percobaan login (in-memory): 5 gagal / 15 menit per email
const gagal = new Map();
const JENDELA = 15 * 60 * 1000;
export function terkunci(email) {
  const r = (gagal.get(email) || []).filter((t) => Date.now() - t < JENDELA);
  gagal.set(email, r);
  return r.length >= 5;
}
export function catatGagal(email) {
  gagal.set(email, [...(gagal.get(email) || []), Date.now()]);
}
export function resetGagal(email) {
  gagal.delete(email);
}
