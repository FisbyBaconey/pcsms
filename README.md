<div align="center">
  <h1>PCSMS</h1>

  <strong>Suara Warga, Layanan Terpantau</strong>

  <em>Sistem informasi pengaduan dan pelayanan masyarakat: ajukan pengaduan, lampirkan bukti, dan pantau tindak lanjutnya sampai selesai.</em>
</div>

---

## Navigasi

- [Tentang PCSMS](#-tentang-pcsms)
- [Fitur Utama Sistem](#-fitur-utama-sistem)
- [Alur Pengaduan](#-alur-pengaduan)
- [Tingkat Pengguna](#-tingkat-pengguna)
- [Teknologi](#️-teknologi-yang-digunakan)
- [Struktur Basis Data](#️-struktur-basis-data)
- [Struktur Direktori](#️-struktur-direktori)
- [Instalasi](#️-panduan-instalasi-dan-menjalankan-project)
- [Akun Demo](#-akun-demo-untuk-pengujian)
- [Pengujian](#-pengujian)

## Tentang PCSMS

**PCSMS (Public Complaint and Service Management System)** adalah aplikasi web untuk menyampaikan dan mengelola pengaduan pelayanan publik. Masyarakat dapat mengajukan pengaduan beserta bukti foto atau dokumen, lalu memantau statusnya. Petugas menindaklanjuti pengaduan yang ditugaskan kepadanya, sedangkan admin menugaskan petugas, mengelola akun, dan memantau statistik serta laporan.

Tagline-nya, *Suara Warga, Layanan Terpantau*, menggambarkan dua hal yang dijaga sistem ini: kemudahan menyampaikan pengaduan dan transparansi penanganannya.

PCSMS dibangun dengan tiga prinsip:

- **Alur yang jelas**: status pengaduan hanya bisa berpindah mengikuti alur yang diizinkan, dan setiap perubahan tercatat sebagai riwayat beserta pengubah dan waktunya.
- **Akses yang tepat**: setiap pengguna hanya melihat data sesuai perannya. Pelapor tidak bisa membuka pengaduan atau lampiran milik orang lain, dan pemeriksaan dilakukan di server.
- **Data yang konsisten**: pengajuan pengaduan dan perubahan status berjalan di dalam transaksi PostgreSQL, sehingga data tidak pernah tersimpan setengah-setengah.

## Fitur Utama Sistem

### 1. Halaman Publik dan Pelacakan Tiket

- **Beranda:** pengantar layanan dan tombol masuk atau daftar.
- **Lacak tiket:** siapa pun dapat memasukkan kode tiket (format `PCS-YYYYMMDD-XXXXXX`) untuk melihat status dan riwayat waktunya, **tanpa login dan tanpa menampilkan data pribadi pelapor**.

### 2. Autentikasi dan Hak Akses

- Satu halaman login untuk **Admin, Petugas, dan Masyarakat**, serta halaman daftar khusus akun masyarakat. Peran pada pendaftaran publik selalu *masyarakat*.
- Password disimpan sebagai hash **bcrypt**. Sesi memakai **JWT** dalam cookie `HttpOnly` dan `SameSite=Lax` yang berlaku 8 jam.
- **Pembatasan percobaan login:** 5 kali gagal dalam 15 menit pada satu email mengunci login sementara. Pesan galat dibuat sama agar keberadaan akun tidak bocor.
- Akses `/dashboard`, `/pengaduan`, `/notifikasi`, dan `/admin` dibatasi di sisi server (`middleware.js`) dan diperiksa ulang di setiap endpoint API.

### 3. Pengajuan Pengaduan dan Bukti

- Masyarakat mengisi **judul, kategori, lokasi, dan uraian**, lalu sistem menerbitkan **kode tiket unik**.
- Dapat melampirkan hingga **3 berkas** (JPG, PNG, atau PDF) dengan ukuran maksimal **2 MB** per berkas.
- Sistem memeriksa **tipe berkas dan isi sebenarnya** (magic bytes), bukan hanya ekstensi, lalu menyimpan berkas dengan nama acak.
- Lampiran hanya dapat dibuka oleh pelapor, petugas yang ditugaskan, dan admin.
- Pengajuan (pengaduan, riwayat awal, lampiran, notifikasi admin) disimpan dalam **satu transaksi**. Bila gagal, semua dibatalkan dan berkas yang sudah tertulis dihapus.

### 4. Penugasan dan Tindak Lanjut

- Admin **menugaskan satu petugas** dan menetapkan **prioritas** (rendah, sedang, tinggi). Petugas menerima notifikasi.
- Petugas yang ditugaskan (atau admin) mengubah status sesuai alur. **Penolakan wajib disertai alasan.** Status akhir tidak dapat diubah lagi.
- Perubahan status memakai `SELECT ... FOR UPDATE`, sehingga dua perubahan bersamaan tidak saling menimpa.
- Pelapor, petugas, dan admin dapat saling menulis **tanggapan** pada pengaduan yang sama.

### 5. Notifikasi

- Notifikasi dalam aplikasi untuk: pengaduan baru (admin), penugasan (petugas), serta perubahan status dan tanggapan baru (pelapor dan petugas).
- Jumlah notifikasi belum dibaca tampil di menu, dan semuanya dapat ditandai sudah dibaca.

### 6. Dashboard, Statistik, dan Laporan

- Ringkasan jumlah pengaduan **per status**. Admin juga melihat **jumlah per kategori**.
- Daftar pengaduan dapat disaring berdasarkan status, kategori, dan kata kunci judul atau kode tiket.
- **Laporan CSV** per periode (admin dan petugas) serta statistik per bulan dan rata-rata waktu penyelesaian lewat `/api/statistik`.
- Ekspor CSV diamankan dari *formula injection*.

### 7. Panel Admin

- Melihat seluruh pengguna, menambah **petugas atau admin**, serta mengaktifkan dan menonaktifkan akun.
- Admin tidak bisa mengubah akunnya sendiri. Akun nonaktif tidak bisa login.

### 8. Dashboard Berdasarkan Peran

| Peran | Fokus Dashboard |
|---|---|
| **Admin** | Seluruh pengaduan, penugasan petugas dan prioritas, statistik per kategori, laporan, dan manajemen pengguna. |
| **Petugas** | Pengaduan yang ditugaskan kepadanya, perubahan status, tanggapan, dan laporan miliknya. |
| **Masyarakat** | Pengaduan milik sendiri, form pengaduan baru, status dan riwayat, tanggapan, dan notifikasi. |
| **Pengunjung** | Beranda dan pelacakan tiket tanpa login. |

## Alur Pengaduan

```text
Masyarakat mengajukan pengaduan (+ bukti)
          │
          ▼
      Diajukan ─────────────────────────────┐
          │                                 │
 Admin menugaskan petugas                   │
 Petugas memeriksa pengaduan                │
          │                                 │
          ├── layak ──► Diverifikasi ───────┤
          │                 │               │
          │                 ▼               │
          │             Diproses            │
          │                 │               │
          │                 ▼               ▼
          │             Selesai          Ditolak
          │                           (alasan wajib)
          └── tidak layak ───────────────────┘

Setiap perubahan status: tercatat di riwayat_status
dan memicu notifikasi ke pelapor.
```

**Prinsip penting:** pengajuan pengaduan dan setiap perubahan status berjalan di dalam **transaksi PostgreSQL** (`BEGIN / COMMIT / ROLLBACK`). Aturan alur status berada di satu modul (`lib/rules.js`) yang dipakai API dan diuji unit, sehingga aturannya tidak ditulis dua kali.

## Tingkat Pengguna

| Role | Hak Akses Utama |
|---|---|
| **Admin** | Menugaskan petugas dan prioritas, mengubah status, mengelola akun pengguna, melihat statistik dan laporan. |
| **Petugas** | Melihat dan menindaklanjuti pengaduan yang ditugaskan kepadanya, menanggapi, serta melihat laporan miliknya. |
| **Masyarakat** | Mengajukan pengaduan beserta bukti, memantau pengaduan sendiri, dan menanggapi. |
| **Pengunjung** | Melacak status tiket tanpa login. |

**Aturan hak akses:**

- **Petugas** hanya dapat mengubah pengaduan yang ditugaskan kepadanya. Hanya admin yang dapat menugaskan petugas.
- **Masyarakat** hanya dapat membuka pengaduan, tanggapan, dan lampiran miliknya sendiri.
- Hanya akun **masyarakat** yang dapat mengajukan pengaduan. Admin dan petugas tidak.
- Akun **nonaktif** tidak bisa login.

**Aturan alur status:**

- `diajukan` → `diverifikasi` atau `ditolak`
- `diverifikasi` → `diproses` atau `ditolak`
- `diproses` → `selesai`
- `selesai` dan `ditolak` adalah status akhir.

## Teknologi yang Digunakan

| Bagian | Teknologi | Peran |
|---|---|---|
| Framework | **Next.js 14 (App Router)** | Routing, Server Components, Route Handlers, dan middleware. |
| Bahasa | **JavaScript (JSX)** | Logika aplikasi dan komponen antarmuka. |
| UI | **React 18** | Halaman dan komponen interaktif. |
| Styling | **CSS** (`app/globals.css`) | Tampilan responsif tanpa pustaka UI tambahan. |
| Database | **PostgreSQL** | Penyimpanan pengguna, pengaduan, lampiran, tanggapan, riwayat status, dan notifikasi. |
| Database Driver | **node-postgres (`pg`)** | Koneksi PostgreSQL dan kueri berparameter (tanpa ORM). |
| Password Hashing | **bcryptjs** | Hash dan verifikasi password pengguna. |
| Sesi | **jose** | Penerbitan dan verifikasi JWT. |
| Pengujian | **node:test**, **curl**, **psql** | Uji unit dan uji integrasi API. |

## Struktur Basis Data

Basis data PCSMS terdiri atas **7 tabel**, **3 tipe enumerasi** (`peran_enum`, `status_enum`, `prioritas_enum`), dan indeks pada kolom yang sering dikueri.

| No. | Tabel | Kegunaan |
|---:|---|---|
| 1 | `pengguna` | Menyimpan akun pengguna: nama, email unik, hash password, peran, dan status aktif. |
| 2 | `kategori` | Menyimpan master kategori pengaduan beserta deskripsinya. |
| 3 | `pengaduan` | Menyimpan data utama pengaduan: kode tiket, pelapor, kategori, petugas, judul, uraian, lokasi, status, dan prioritas. |
| 4 | `lampiran` | Menyimpan metadata berkas bukti (nama asli, nama tersimpan, tipe, ukuran). Isi berkas ada di folder `uploads/`. |
| 5 | `tanggapan` | Menyimpan tanggapan pada pengaduan beserta penulisnya. |
| 6 | `riwayat_status` | Menyimpan log perubahan status: status lama dan baru, pengubah, catatan, dan waktu. Hanya ditambah, tidak diubah. |
| 7 | `notifikasi` | Menyimpan notifikasi dalam aplikasi untuk setiap pengguna beserta status baca. |

> Urutan di atas sama dengan urutan `CREATE TABLE` pada `db/schema.sql`, sehingga tabel induk selalu dibuat sebelum tabel yang merujuknya.

Entitas `pengaduan` menghubungkan pelapor, petugas (opsional), dan kategori. Lampiran, tanggapan, dan riwayat status dihapus bersama pengaduannya (`ON DELETE CASCADE`). Skema memenuhi bentuk normal ketiga, dan aturan integritas ditulis deklaratif: `PRIMARY KEY`, `FOREIGN KEY`, `UNIQUE`, `NOT NULL`, `DEFAULT`, `CHECK`, dan tipe enum. Aturan yang butuh beberapa langkah (pengajuan, perubahan status) dijalankan aplikasi di dalam transaksi.

## Struktur Direktori

```text
pcsms/
├── app/
│   ├── (public)/                # Halaman tanpa login
│   │   ├── page.js              # Beranda
│   │   ├── login/ · register/   # Masuk dan daftar akun masyarakat
│   │   └── lacak/               # Pelacakan tiket publik
│   ├── (app)/                   # Halaman setelah login
│   │   ├── dashboard/           # Dashboard per peran
│   │   ├── pengaduan/           # Form pengaduan baru dan detail [id]
│   │   ├── notifikasi/          # Daftar notifikasi
│   │   └── admin/pengguna/      # Manajemen pengguna (admin)
│   ├── api/                     # Route Handlers: auth, pengaduan, lampiran, track,
│   │                            #   statistik, laporan, notifikasi, kategori, admin
│   ├── globals.css
│   └── layout.js
├── components/                  # Ikon, tautan sidebar, badge status, tombol keluar
├── lib/
│   ├── auth.js                  # JWT, sesi cookie, dan cek peran (requireUser)
│   ├── rules.js                 # Alur status, validasi berkas/password/email, pembatas login
│   ├── pengaduan.js             # Pengambilan detail pengaduan beserta cek kepemilikan
│   ├── format.js                # Format tampilan
│   └── db.js                    # Koneksi PostgreSQL
├── db/
│   ├── schema.sql               # Definisi tabel, relasi, constraint, dan index
│   └── seed.sql                 # Data kategori (data lengkap dibuat scripts/seed.js)
├── scripts/
│   ├── migrate.js               # Menjalankan db/schema.sql
│   └── seed.js                  # Mengisi akun, kategori, dan pengaduan contoh
├── tests/
│   ├── rules.test.mjs           # Uji unit aturan bisnis
│   ├── e2e.sh                   # Uji integrasi API dan keamanan
│   ├── fixtures/                # Berkas contoh untuk uji unggah
│   └── hasil-uji-terakhir.txt   # Keluaran uji integrasi terakhir
├── uploads/                     # Berkas bukti (nama acak, tidak ikut Git)
├── middleware.js                # Pembatasan akses halaman per peran
├── .env.example
├── next.config.js
├── package.json
└── README.md
```

**Aturan pembagian file:**

- `page.js` mengambil data dan menyiapkan isinya.
- Aturan bisnis ada di `lib/rules.js` dan tidak bergantung pada framework, sehingga mudah diuji unit.
- Setiap Route Handler memeriksa peran dan kepemilikan data lewat `requireUser` sebelum memproses permintaan.

Berkas bukti disimpan sebagai **file** di `uploads/` dengan nama acak (UUID), sedangkan database hanya menyimpan **metadata**-nya. Format yang diterima JPG, PNG, atau PDF, maksimal **2 MB** per berkas dan 3 berkas per pengaduan.

## ⚙️ Panduan Instalasi dan Menjalankan Project

### 1. Siapkan Project

```bash
git clone <url-repositori-kelompok>
cd pcsms
```

### 2. Install Dependencies

Pastikan **Node.js 20.6+**, **npm**, dan **PostgreSQL 14+** sudah terpasang, lalu jalankan:

```bash
npm install
```

### 3. Buat dan Isi Database PostgreSQL

Buat database kosong bernama **`pcsms`**, lewat pgAdmin 4 (klik kanan `Databases` → `Create` → `Database...`) atau terminal:

```bash
createdb pcsms
```

Setelah `.env` terisi (langkah berikutnya), jalankan:

```bash
npm run setup
```

Perintah ini menjalankan `db/schema.sql` (membuat tabel, relasi, constraint, dan index) lalu `scripts/seed.js` (mengisi akun dan pengaduan contoh). **Perhatian:** `schema.sql` menghapus (DROP) tabel lama beserta isinya, jadi `npm run setup` juga bisa dipakai untuk mengembalikan data demo ke kondisi awal.

> Alternatif lewat pgAdmin: buka **Query Tool** pada database `pcsms`, jalankan `db/schema.sql` (F5), lalu jalankan `npm run seed` di terminal untuk mengisi data contoh.

### 4. Konfigurasi Environment

Salin `.env.example` menjadi **`.env`** di root project (sejajar dengan `package.json`), lalu sesuaikan nilainya:

```env
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/pcsms
JWT_SECRET=ganti_dengan_kunci_rahasia_yang_panjang
```

Jangan mengunggah `.env` ke GitHub. File ini sudah dikecualikan di `.gitignore`.

### 5. Jalankan Aplikasi

Mode pengembangan (halaman otomatis ter-refresh saat kode diubah):

```bash
npm run dev
```

Mode produksi:

```bash
npm run build
npm start
```

Buka aplikasi di browser:

```text
http://localhost:3000
```

## Akun Demo untuk Pengujian

Semua akun demo memakai password **`Password123`** dan disimpan sebagai hash `bcryptjs`. Seluruh data fiktif. Data demo berisi 9 pengaduan dengan berbagai status, lengkap dengan riwayat, tanggapan, dan notifikasi, sehingga seluruh alur bisa langsung diuji.

| Role | Nama | Email | Password | Kondisi Demo |
| :--- | :--- | :--- | :--- | :--- |
| **Admin** | Rahmat Hidayat | `admin@pcsms.test` | `Password123` | Akses penuh: penugasan, manajemen pengguna, statistik, dan laporan. Ada 3 pengaduan berstatus *diajukan* yang belum ditugaskan. |
| **Petugas** | Dewi Lestari | `petugas1@pcsms.test` | `Password123` | Menangani pengaduan jalan berlubang (*diproses*) dan dua pengaduan *selesai*. |
| **Petugas** | Agus Setiawan | `petugas2@pcsms.test` | `Password123` | Menangani pengaduan *diverifikasi*, *diproses*, dan satu yang *ditolak*. |
| **Masyarakat** | Nurul Fadhilah | `warga1@pcsms.test` | `Password123` | Empat pengaduan dengan status *diproses*, *selesai*, dan *diajukan*. |
| **Masyarakat** | Yusuf Ramadhan | `warga2@pcsms.test` | `Password123` | Pengaduan berstatus *diverifikasi*, *diajukan*, dan *ditolak*. |
| **Masyarakat** | Sari Wulandari | `warga3@pcsms.test` | `Password123` | Satu pengaduan *diproses* dan satu *selesai*. |
| **Pengunjung** | - | - | - | Melacak tiket di `/lacak` tanpa login. |

> **Mencoba alur penuh:** login sebagai `warga1`, buat pengaduan baru dengan satu foto, lalu login sebagai `admin` untuk menugaskan petugas. Login sebagai petugas tersebut untuk memverifikasi, memproses, dan menyelesaikannya. Kode tiket dapat dilacak di `/lacak` tanpa login.

## 🧪 Pengujian

- **Uji unit** aturan bisnis (alur status, validasi, pembatas login):

  ```bash
  npm test
  ```

- **Uji integrasi API dan keamanan** (49 kasus, butuh `psql` dan `curl`, jalankan di Git Bash atau WSL pada Windows):

  ```bash
  npm run setup
  npm run build
  bash tests/e2e.sh
  ```

  Skrip menjalankan server di port 3100, memeriksa fungsi, hak akses, validasi unggahan, dan keamanan dasar, lalu mematikan server. Hasil terakhir ada di `tests/hasil-uji-terakhir.txt`. Skrip memakai `PGPASSWORD=postgres`; ubah bila password PostgreSQL Anda berbeda. Gambar uji dapat diganti di `tests/fixtures/bukti.png`.

---

<div align="center">
  <sub>PCSMS · Suara Warga, Layanan Terpantau</sub>
  <br />
  <sub>Proyek Akhir Rekayasa Perangkat Lunak 2026 · Kelompok 11</sub>
</div>
