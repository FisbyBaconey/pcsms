#!/usr/bin/env bash
# Uji integrasi API PCSMS. Prasyarat: `npm run build`, database sudah `npm run setup`.
# Jalankan: bash tests/e2e.sh   (menjalankan server di port 3100 lalu mematikannya)
# Ganti PGPASSWORD=postgres menjadi PGPASSWORD=kata_sandi_kamu

set -u
cd "$(dirname "$0")/.."
export $(grep -v '^#' .env | xargs)
PORT=3100; B="http://localhost:$PORT"; J=/tmp/pcsms-jars; rm -rf $J; mkdir -p $J
npx next start -p $PORT > /tmp/pcsms-server.log 2>&1 &
SP=$!; trap 'kill $SP 2>/dev/null' EXIT
for i in $(seq 1 40); do curl -s -o /dev/null $B/api/kategori && break; sleep 0.5; done

PASS=0; FAIL=0
chk() { # id deskripsi diharapkan aktual
  if [ "$3" = "$4" ]; then PASS=$((PASS+1)); echo "PASS $1 | $2 | harapan=$3 aktual=$4"; else FAIL=$((FAIL+1)); echo "FAIL $1 | $2 | harapan=$3 aktual=$4"; fi; }
code() { curl -s -o /tmp/body -w '%{http_code}' "$@"; }
login() { code -c $J/$1 -H 'Content-Type: application/json' -d "{\"email\":\"$2\",\"password\":\"${3:-Password123}\"}" $B/api/auth/login; }

TS=$(date +%s); EM="uji$TS@contoh.test"
chk TC-01 "Registrasi valid" 201 $(code -H 'Content-Type: application/json' -d "{\"nama\":\"Penguji Uji\",\"email\":\"$EM\",\"password\":\"Abcdef12\"}" $B/api/auth/register)
chk TC-02 "Registrasi email duplikat" 409 $(code -H 'Content-Type: application/json' -d "{\"nama\":\"Penguji Uji\",\"email\":\"$EM\",\"password\":\"Abcdef12\"}" $B/api/auth/register)
chk TC-03 "Registrasi kata sandi lemah" 400 $(code -H 'Content-Type: application/json' -d "{\"nama\":\"Penguji Dua\",\"email\":\"lemah$TS@contoh.test\",\"password\":\"abc\"}" $B/api/auth/register)
code -H 'Content-Type: application/json' -d "{\"nama\":\"Penyusup\",\"email\":\"esk$TS@contoh.test\",\"password\":\"Abcdef12\",\"peran\":\"admin\"}" $B/api/auth/register >/dev/null
PERAN=$(PGPASSWORD=postgres psql -h localhost -U postgres -d pcsms -Atc "select peran from pengguna where email='esk$TS@contoh.test'")
chk TC-04 "Registrasi publik tidak bisa menjadi admin" masyarakat "$PERAN"
chk TC-05 "Login valid" 200 $(login w1 warga1@pcsms.test)
chk TC-06 "Login kata sandi salah" 401 $(login x warga1@pcsms.test Salah123)
for i in 1 2 3 4 5; do login x "kunci$TS@contoh.test" Salah123 >/dev/null; done
chk TC-07 "Penguncian setelah 5 login gagal" 429 $(login x "kunci$TS@contoh.test" Salah123)
chk TC-08 "Akses API tanpa login" 401 $(code $B/api/pengaduan)
login w2 warga2@pcsms.test >/dev/null; login ad admin@pcsms.test >/dev/null; login p1 petugas1@pcsms.test >/dev/null; login p2 petugas2@pcsms.test >/dev/null

# gambar PNG valid minimal, file palsu, file besar, file teks
mkdir -p tests/.tmp
mkdir -p tests/.tmp
printf '\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15\xc4\x89' > tests/.tmp/ok.png
printf 'MZ-ini-bukan-gambar' > tests/.tmp/palsu.png
head -c 2200000 /dev/urandom > tests/.tmp/besar.png; printf '\x89PNG\r\n\x1a\n' | cat - tests/.tmp/besar.png > tests/.tmp/besar2.png
printf 'halo' > tests/.tmp/a.txt
F="-F judul=Pengaduan_uji_otomatis -F kategori_id=1 -F lokasi=Jl_Uji -F deskripsi=Deskripsi_pengaduan_uji_otomatis"
chk TC-09 "Buat pengaduan tanpa berkas" 201 $(code -b $J/w1 $F $B/api/pengaduan)
ID=$(sed -E 's/.*"id":([0-9]+).*/\1/' /tmp/body); KODE=$(sed -E 's/.*"kode_tiket":"([^"]+)".*/\1/' /tmp/body)
chk TC-10 "Buat pengaduan dengan PNG valid" 201 $(code -b $J/w1 $F -F "berkas=@tests/.tmp/ok.png;type=image/png" $B/api/pengaduan)
ID2=$(sed -E 's/.*"id":([0-9]+).*/\1/' /tmp/body)
chk TC-11 "Tolak berkas dengan isi tidak sesuai tipe" 400 $(code -b $J/w1 $F -F "berkas=@tests/.tmp/palsu.png;type=image/png" $B/api/pengaduan)
chk TC-12 "Tolak tipe berkas tidak diizinkan" 400 $(code -b $J/w1 $F -F "berkas=@tests/.tmp/a.txt;type=text/plain" $B/api/pengaduan)
chk TC-13 "Tolak berkas > 2 MB" 400 $(code -b $J/w1 $F -F "berkas=@tests/.tmp/besar2.png;type=image/png" $B/api/pengaduan)
chk TC-14 "Pengaduan tanpa judul ditolak" 400 $(code -b $J/w1 -F kategori_id=1 -F deskripsi=Deskripsi_cukup_panjang $B/api/pengaduan)
chk TC-15 "Admin tidak boleh membuat pengaduan" 403 $(code -b $J/ad $F $B/api/pengaduan)
chk TC-16 "Warga lain tidak boleh melihat detail" 403 $(code -b $J/w2 $B/api/pengaduan/$ID)
LID=$(PGPASSWORD=postgres psql -h localhost -U postgres -d pcsms -Atc "select id from lampiran where pengaduan_id=$ID2 limit 1")
chk TC-17 "Pelapor dapat mengakses lampiran sendiri" 200 $(code -b $J/w1 $B/api/lampiran/$LID)
chk TC-18 "Warga lain tidak boleh mengakses lampiran" 403 $(code -b $J/w2 $B/api/lampiran/$LID)
chk TC-19 "Warga tidak boleh mengubah status" 403 $(code -X PATCH -b $J/w1 -H 'Content-Type: application/json' -d '{"aksi":"status","status":"selesai"}' $B/api/pengaduan/$ID)
chk TC-20 "Petugas belum ditugaskan tidak boleh mengubah" 403 $(code -X PATCH -b $J/p1 -H 'Content-Type: application/json' -d '{"aksi":"status","status":"diverifikasi"}' $B/api/pengaduan/$ID)
chk TC-21 "Petugas tidak boleh menugaskan" 403 $(code -X PATCH -b $J/p1 -H 'Content-Type: application/json' -d '{"aksi":"tugaskan","petugas_id":2}' $B/api/pengaduan/$ID)
P1=$(PGPASSWORD=postgres psql -h localhost -U postgres -d pcsms -Atc "select id from pengguna where email='petugas1@pcsms.test'")
chk TC-22 "Admin menugaskan petugas" 200 $(code -X PATCH -b $J/ad -H 'Content-Type: application/json' -d "{\"aksi\":\"tugaskan\",\"petugas_id\":$P1,\"prioritas\":\"tinggi\"}" $B/api/pengaduan/$ID)
chk TC-23 "Petugas lain tidak boleh mengubah" 403 $(code -X PATCH -b $J/p2 -H 'Content-Type: application/json' -d '{"aksi":"status","status":"diverifikasi"}' $B/api/pengaduan/$ID)
chk TC-24 "Transisi tidak valid (diajukan→selesai)" 422 $(code -X PATCH -b $J/p1 -H 'Content-Type: application/json' -d '{"aksi":"status","status":"selesai"}' $B/api/pengaduan/$ID)
chk TC-25 "Penolakan tanpa alasan" 400 $(code -X PATCH -b $J/p1 -H 'Content-Type: application/json' -d '{"aksi":"status","status":"ditolak","catatan":""}' $B/api/pengaduan/$ID)
chk TC-26 "Transisi valid diajukan→diverifikasi" 200 $(code -X PATCH -b $J/p1 -H 'Content-Type: application/json' -d '{"aksi":"status","status":"diverifikasi","catatan":"Data lengkap"}' $B/api/pengaduan/$ID)
chk TC-27 "Transisi valid diverifikasi→diproses" 200 $(code -X PATCH -b $J/p1 -H 'Content-Type: application/json' -d '{"aksi":"status","status":"diproses"}' $B/api/pengaduan/$ID)
chk TC-28 "Transisi valid diproses→selesai" 200 $(code -X PATCH -b $J/p1 -H 'Content-Type: application/json' -d '{"aksi":"status","status":"selesai"}' $B/api/pengaduan/$ID)
chk TC-29 "Status akhir tidak dapat diubah" 422 $(code -X PATCH -b $J/p1 -H 'Content-Type: application/json' -d '{"aksi":"status","status":"diproses"}' $B/api/pengaduan/$ID)
JR=$(PGPASSWORD=postgres psql -h localhost -U postgres -d pcsms -Atc "select count(*) from riwayat_status where pengaduan_id=$ID")
chk TC-30 "Riwayat status tercatat (4 entri)" 4 "$JR"
NB=$(PGPASSWORD=postgres psql -h localhost -U postgres -d pcsms -Atc "select count(*) from notifikasi where pengaduan_id=$ID and pengguna_id=(select pelapor_id from pengaduan where id=$ID)")
chk TC-31 "Notifikasi perubahan status ke pelapor (3)" 3 "$NB"
chk TC-32 "Pelapor mengirim tanggapan" 201 $(code -b $J/w1 -H 'Content-Type: application/json' -d '{"isi":"Terima kasih atas penanganannya"}' $B/api/pengaduan/$ID/tanggapan)
chk TC-33 "Tanggapan kosong ditolak" 400 $(code -b $J/w1 -H 'Content-Type: application/json' -d '{"isi":" "}' $B/api/pengaduan/$ID/tanggapan)
chk TC-34 "Warga lain tidak boleh menanggapi" 403 $(code -b $J/w2 -H 'Content-Type: application/json' -d '{"isi":"Menyusup"}' $B/api/pengaduan/$ID/tanggapan)
chk TC-35 "Pelacakan publik dengan kode tiket" 200 $(code $B/api/track/$KODE)
HASPEL=$(grep -c pelapor /tmp/body)
chk TC-36 "Pelacakan publik tidak membocorkan data pelapor" 0 "$HASPEL"
chk TC-37 "Kode tiket tidak ada" 404 $(code $B/api/track/PCS-TIDAK-ADA)
chk TC-38 "Statistik untuk admin" 200 $(code -b $J/ad $B/api/statistik)
chk TC-39 "Statistik ditolak untuk warga" 403 $(code -b $J/w1 $B/api/statistik)
chk TC-40 "Pencarian dengan payload SQL injection aman" 200 $(code -b $J/ad -G --data-urlencode "q=' OR 1=1; DROP TABLE pengaduan;--" $B/api/pengaduan)
chk TC-41 "Tabel tetap ada setelah payload injeksi" 1 "$(PGPASSWORD=postgres psql -h localhost -U postgres -d pcsms -Atc "select count(*) from information_schema.tables where table_name='pengaduan'")"
UID_=$(PGPASSWORD=postgres psql -h localhost -U postgres -d pcsms -Atc "select id from pengguna where email='$EM'")
chk TC-42 "Admin menonaktifkan akun" 200 $(code -X PATCH -b $J/ad -H 'Content-Type: application/json' -d "{\"id\":$UID_,\"aktif\":false}" $B/api/admin/pengguna)
chk TC-43 "Akun nonaktif tidak dapat login" 401 $(login z $EM Abcdef12)
chk TC-44 "Daftar pengguna ditolak untuk non-admin" 403 $(code -b $J/w1 $B/api/admin/pengguna)
chk TC-45 "Header nosniff pada lampiran" "x-content-type-options: nosniff" "$(curl -s -D- -o /dev/null -b $J/w1 $B/api/lampiran/$LID | tr -d '\r' | grep -i x-content-type | tr 'A-Z' 'a-z')"
chk TC-46 "Laporan CSV untuk admin" 200 $(code -b $J/ad "$B/api/laporan?format=csv&dari=2020-01-01&sampai=2030-12-31")
chk TC-47 "Laporan ditolak untuk warga" 403 $(code -b $J/w1 "$B/api/laporan?format=csv")
chk TC-48 "Laporan CSV memuat baris header" "kode_tiket" "$(curl -s -b $J/ad "$B/api/laporan?format=csv" | head -1 | sed 's/^\xEF\xBB\xBF//' | tr -d '\r' | cut -d, -f1)"
T0=$(date +%s%N); curl -s -o /dev/null -b $J/ad $B/api/pengaduan; T1=$(date +%s%N); MS=$(( (T1-T0)/1000000 ))
if [ $MS -lt 1000 ]; then chk TC-49 "Waktu respons daftar pengaduan < 1000 ms (${MS} ms)" ok ok; else chk TC-49 "Waktu respons daftar pengaduan < 1000 ms (${MS} ms)" ok lambat; fi
echo "RINGKASAN: PASS=$PASS FAIL=$FAIL"
