-- Data sintetis (bukan data pribadi nyata). Password semua akun: Password123
-- Hash bcrypt diisi oleh skrip `npm run seed` (lihat scripts/seed.js)
INSERT INTO kategori (nama, deskripsi) VALUES
 ('Infrastruktur', 'Jalan rusak, drainase, jembatan, penerangan jalan'),
 ('Pelayanan Administrasi', 'Pengurusan dokumen, antrean, perizinan'),
 ('Lingkungan', 'Sampah, pencemaran, ruang terbuka hijau'),
 ('Fasilitas Umum', 'Taman, halte, toilet umum, fasilitas kesehatan'),
 ('Keamanan dan Ketertiban', 'Gangguan ketertiban umum');
