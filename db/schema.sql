-- PCSMS - Public Complaint and Service Management System
-- Kelompok 11 - Rekayasa Perangkat Lunak 2026
-- Skema PostgreSQL (3NF). Jalankan: psql -U postgres -d pcsms -f db/schema.sql

DROP TABLE IF EXISTS notifikasi, riwayat_status, tanggapan, lampiran, pengaduan, kategori, pengguna CASCADE;
DROP TYPE IF EXISTS peran_enum, status_enum, prioritas_enum;

CREATE TYPE peran_enum AS ENUM ('masyarakat', 'petugas', 'admin');
CREATE TYPE status_enum AS ENUM ('diajukan', 'diverifikasi', 'diproses', 'selesai', 'ditolak');
CREATE TYPE prioritas_enum AS ENUM ('rendah', 'sedang', 'tinggi');

CREATE TABLE pengguna (
  id            SERIAL PRIMARY KEY,
  nama          VARCHAR(100) NOT NULL,
  email         VARCHAR(120) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  peran         peran_enum NOT NULL DEFAULT 'masyarakat',
  aktif         BOOLEAN NOT NULL DEFAULT TRUE,
  dibuat_pada   TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE kategori (
  id         SERIAL PRIMARY KEY,
  nama       VARCHAR(80) NOT NULL UNIQUE,
  deskripsi  TEXT
);

CREATE TABLE pengaduan (
  id             SERIAL PRIMARY KEY,
  kode_tiket     VARCHAR(20) NOT NULL UNIQUE,
  pelapor_id     INT NOT NULL REFERENCES pengguna(id),
  kategori_id    INT NOT NULL REFERENCES kategori(id),
  petugas_id     INT REFERENCES pengguna(id),
  judul          VARCHAR(150) NOT NULL,
  deskripsi      TEXT NOT NULL,
  lokasi         VARCHAR(200),
  status         status_enum NOT NULL DEFAULT 'diajukan',
  prioritas      prioritas_enum NOT NULL DEFAULT 'sedang',
  dibuat_pada    TIMESTAMP NOT NULL DEFAULT NOW(),
  diperbarui_pada TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_pengaduan_pelapor ON pengaduan(pelapor_id);
CREATE INDEX idx_pengaduan_petugas ON pengaduan(petugas_id);
CREATE INDEX idx_pengaduan_status ON pengaduan(status);

CREATE TABLE lampiran (
  id            SERIAL PRIMARY KEY,
  pengaduan_id  INT NOT NULL REFERENCES pengaduan(id) ON DELETE CASCADE,
  nama_asli     VARCHAR(200) NOT NULL,
  nama_tersimpan VARCHAR(200) NOT NULL,
  tipe_mime     VARCHAR(80) NOT NULL,
  ukuran_byte   INT NOT NULL CHECK (ukuran_byte > 0),
  diunggah_pada TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE tanggapan (
  id            SERIAL PRIMARY KEY,
  pengaduan_id  INT NOT NULL REFERENCES pengaduan(id) ON DELETE CASCADE,
  penulis_id    INT NOT NULL REFERENCES pengguna(id),
  isi           TEXT NOT NULL,
  dibuat_pada   TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE riwayat_status (
  id            SERIAL PRIMARY KEY,
  pengaduan_id  INT NOT NULL REFERENCES pengaduan(id) ON DELETE CASCADE,
  status_lama   status_enum,
  status_baru   status_enum NOT NULL,
  diubah_oleh   INT NOT NULL REFERENCES pengguna(id),
  catatan       TEXT,
  diubah_pada   TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE notifikasi (
  id            SERIAL PRIMARY KEY,
  pengguna_id   INT NOT NULL REFERENCES pengguna(id) ON DELETE CASCADE,
  pengaduan_id  INT REFERENCES pengaduan(id) ON DELETE CASCADE,
  pesan         VARCHAR(255) NOT NULL,
  sudah_dibaca  BOOLEAN NOT NULL DEFAULT FALSE,
  dibuat_pada   TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_notif_pengguna ON notifikasi(pengguna_id, sudah_dibaca);
