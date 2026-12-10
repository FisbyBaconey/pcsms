// Data sintetis (fiktif). Password semua akun: Password123
const bcrypt = require('bcryptjs');
const { Client } = require('pg');

const AKUN = [
  ['Dewi Kartika', 'admin@pcsms.test', 'admin'],
  ['Hendra Wijaya', 'petugas1@pcsms.test', 'petugas'],
  ['Nurul Hidayah', 'petugas2@pcsms.test', 'petugas'],
  ['Andi Pratama', 'warga1@pcsms.test', 'masyarakat'],
  ['Siti Rahmawati', 'warga2@pcsms.test', 'masyarakat'],
];
const KATEGORI = [
  ['Infrastruktur', 'Jalan rusak, drainase, jembatan, penerangan jalan'],
  ['Pelayanan Administrasi', 'Pengurusan dokumen, antrean, perizinan'],
  ['Lingkungan', 'Sampah, pencemaran, ruang terbuka hijau'],
  ['Fasilitas Umum', 'Taman, halte, toilet umum'],
  ['Keamanan dan Ketertiban', 'Gangguan ketertiban umum'],
];
// [judul, deskripsi, lokasi, kategori(1-5), pelapor(0|1), petugas(0|1|null), status, hariLalu, prioritas, tanggapan[[siapa,isi]]]
const DATA = [
  ['Jalan berlubang membahayakan pengendara', 'Terdapat beberapa lubang besar di badan jalan yang tergenang saat hujan sehingga sulit terlihat. Sudah ada pengendara motor yang terjatuh.', 'Jl. Perintis Kemerdekaan, depan pasar', 1, 0, 0, 'diproses', 9, 'tinggi', [['p', 'Terima kasih atas laporannya. Tim survei dijadwalkan meninjau lokasi besok pagi.'], ['w', 'Baik Pak, mohon dipercepat karena lubangnya makin lebar.']]],
  ['Lampu penerangan jalan padam', 'Lampu jalan di sepanjang lorong tidak menyala selama lebih dari seminggu sehingga rawan kejahatan pada malam hari.', 'Lorong Mawar, RW 04', 1, 0, 0, 'selesai', 21, 'sedang', [['p', 'Lampu telah diganti pada pemeriksaan lapangan kemarin.'], ['w', 'Sudah menyala kembali, terima kasih.']]],
  ['Antrean pelayanan KTP elektronik terlalu lama', 'Menunggu lebih dari empat jam di loket tanpa kejelasan nomor antrean dan estimasi waktu layanan.', 'Kantor Kelurahan Contoh', 2, 1, 1, 'diverifikasi', 5, 'sedang', [['p', 'Pengaduan Anda sudah kami verifikasi dan diteruskan ke bagian pelayanan.']]],
  ['Sampah menumpuk di tepi sungai', 'Tumpukan sampah rumah tangga menimbulkan bau menyengat dan mulai menyumbat aliran air.', 'Tepi Sungai Contoh, dekat jembatan', 3, 1, null, 'diajukan', 2, 'sedang', []],
  ['Atap halte bocor saat hujan', 'Atap halte bocor sehingga penumpang tidak dapat berteduh dan kursi selalu basah.', 'Halte Pasar Contoh', 4, 0, null, 'diajukan', 1, 'rendah', []],
  ['Kebisingan hingga tengah malam', 'Suara musik keras dari tempat usaha mengganggu warga sekitar hampir setiap malam.', 'Perumahan Contoh Blok C', 5, 1, 1, 'ditolak', 14, 'rendah', [['p', 'Mohon maaf, laporan ini sebaiknya disampaikan ke RT setempat terlebih dahulu sesuai prosedur.']]],
  ['Drainase tersumbat menyebabkan genangan', 'Saluran air di depan sekolah tersumbat sehingga setiap hujan terjadi genangan setinggi mata kaki.', 'Jl. Contoh Raya No. 22', 1, 1, 1, 'diproses', 12, 'tinggi', [['p', 'Petugas kebersihan telah dikirim, pembersihan dilakukan bertahap.']]],
  ['Pengurusan izin usaha mikro tidak ada kejelasan', 'Berkas sudah dilengkapi sejak tiga minggu lalu namun belum ada kabar dan tidak ada nomor tiket.', 'Kantor Pelayanan Terpadu', 2, 0, 0, 'selesai', 30, 'sedang', [['p', 'Izin telah terbit dan dapat diambil pada loket 2.']]],
  ['Taman kota tidak terawat', 'Rumput tinggi, bangku taman patah, dan tempat sampah tidak pernah diangkut.', 'Taman Kota Contoh', 4, 1, 1, 'diverifikasi', 6, 'rendah', []],
  ['Pohon tumbang menutup separuh jalan', 'Pohon besar tumbang akibat angin kencang dan menutup separuh badan jalan.', 'Jl. Contoh Indah', 3, 0, 1, 'selesai', 18, 'tinggi', [['p', 'Pohon sudah dievakuasi oleh tim kebersihan.']]],
  ['Pungutan tidak resmi pada layanan parkir', 'Juru parkir meminta tarif jauh di atas ketentuan tanpa memberikan karcis.', 'Area parkir Pasar Contoh', 5, 1, 0, 'diproses', 7, 'sedang', []],
  ['Jembatan penyeberangan rusak', 'Beberapa papan jembatan penyeberangan lapuk dan berlubang, berbahaya bagi pejalan kaki.', 'JPO Jl. Contoh Raya', 1, 0, null, 'diajukan', 3, 'tinggi', []],
];

(async () => {
  const c = new Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  const hash = await bcrypt.hash('Password123', 10);
  for (const [n, d] of KATEGORI) await c.query('INSERT INTO kategori (nama,deskripsi) VALUES ($1,$2) ON CONFLICT (nama) DO NOTHING', [n, d]);
  for (const [n, e, p] of AKUN) await c.query('INSERT INTO pengguna (nama,email,password_hash,peran) VALUES ($1,$2,$3,$4) ON CONFLICT (email) DO NOTHING', [n, e, hash, p]);
  const id = async (e) => (await c.query('SELECT id FROM pengguna WHERE email=$1', [e])).rows[0].id;
  const adm = await id('admin@pcsms.test');
  const pet = [await id('petugas1@pcsms.test'), await id('petugas2@pcsms.test')];
  const war = [await id('warga1@pcsms.test'), await id('warga2@pcsms.test')];
  const urut = ['diajukan', 'diverifikasi', 'diproses', 'selesai'];

  let i = 0;
  for (const [judul, desk, lok, kat, pl, pt, st, hari, prio, tang] of DATA) {
    i++;
    const kode = `PCS-SEED-${String(i).padStart(4, '0')}`;
    const pelapor = war[pl];
    const petugas = pt === null ? null : pet[pt];
    const dibuat = new Date(Date.now() - hari * 86400000);
    const jalur = st === 'ditolak' ? ['diajukan', 'ditolak'] : urut.slice(0, urut.indexOf(st) + 1);
    const akhir = new Date(dibuat.getTime() + (jalur.length - 1) * 86400000 * 1.5);
    const r = await c.query(
      `INSERT INTO pengaduan (kode_tiket,pelapor_id,kategori_id,petugas_id,judul,deskripsi,lokasi,status,prioritas,dibuat_pada,diperbarui_pada)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT (kode_tiket) DO NOTHING RETURNING id`,
      [kode, pelapor, kat, petugas, judul, desk, lok, st, prio, dibuat, akhir]);
    if (!r.rows[0]) continue;
    const pid = r.rows[0].id;
    const aktor = petugas || adm;
    const cat = { diverifikasi: 'Data lengkap dan sesuai lingkup layanan', diproses: 'Ditindaklanjuti oleh tim lapangan', selesai: 'Pekerjaan selesai dan telah diperiksa', ditolak: 'Di luar lingkup layanan' };
    for (let k = 0; k < jalur.length; k++) {
      await c.query(`INSERT INTO riwayat_status (pengaduan_id,status_lama,status_baru,diubah_oleh,catatan,diubah_pada) VALUES ($1,$2,$3,$4,$5,$6)`,
        [pid, k ? jalur[k - 1] : null, jalur[k], k ? aktor : pelapor, k ? cat[jalur[k]] : null, new Date(dibuat.getTime() + k * 86400000 * 1.5)]);
    }
    let t = 0;
    for (const [siapa, isi] of tang) {
      t++;
      await c.query('INSERT INTO tanggapan (pengaduan_id,penulis_id,isi,dibuat_pada) VALUES ($1,$2,$3,$4)', [pid, siapa === 'p' ? aktor : pelapor, isi, new Date(dibuat.getTime() + t * 86400000 * 0.8)]);
    }
    {
      await c.query('INSERT INTO notifikasi (pengguna_id,pengaduan_id,pesan,sudah_dibaca,dibuat_pada) VALUES ($1,$2,$3,$4,$5)',
        [pelapor, pid, `Status ${kode} kini: ${jalur[jalur.length - 1]}`, hari > 8, akhir]);
    }
    if (!petugas && st === 'diajukan')
      await c.query('INSERT INTO notifikasi (pengguna_id,pengaduan_id,pesan,sudah_dibaca,dibuat_pada) VALUES ($1,$2,$3,FALSE,$4)', [adm, pid, `Pengaduan baru ${kode}: ${judul}`.slice(0, 255), dibuat]);
    if (petugas && ['diverifikasi', 'diproses'].includes(st))
      await c.query('INSERT INTO notifikasi (pengguna_id,pengaduan_id,pesan,sudah_dibaca,dibuat_pada) VALUES ($1,$2,$3,$4,$5)', [petugas, pid, `Anda ditugaskan menangani ${kode}`, hari > 8, dibuat]);
  }
  console.log('Seed selesai. Akun: admin@pcsms.test, petugas1@pcsms.test, petugas2@pcsms.test, warga1@pcsms.test, warga2@pcsms.test (Password123)');
  await c.end();
})().catch((e) => { console.error(e); process.exit(1); });
