# PCSMS - Public Complaint and Service Management System
Kelompok 11 · Rekayasa Perangkat Lunak 2026 (Next.js 14 + PostgreSQL)

## Menjalankan
1. Prasyarat: Node.js 20+, PostgreSQL 14+
2. `createdb pcsms`
3. `npm install`
4. Salin `.env.example` → `.env`, isi `DATABASE_URL` dan `JWT_SECRET`
5. `npm run setup` (membuat skema + data sintetis)
6. `npm run dev` → http://localhost:3000  (produksi: `npm run build && npm start`)

## Akun demo (kata sandi: Password123)
admin@pcsms.test · petugas1@pcsms.test · petugas2@pcsms.test · warga1@pcsms.test · warga2@pcsms.test

## Pengujian
- `npm test` — uji unit aturan bisnis
- `npm run build && bash tests/e2e.sh` — uji integrasi API (butuh psql & curl); hasil terakhir: tests/hasil-uji-terakhir.txt

## Struktur
app/ (halaman + API) · components/ · lib/ (auth, rules, db) · db/ (schema.sql) · scripts/ · tests/ · uploads/
