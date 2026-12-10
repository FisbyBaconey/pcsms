import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';
import { ambilDetail } from '@/lib/pengaduan';
import { ALUR_STATUS } from '@/lib/rules';
import { tgl, inisial } from '@/lib/format';
import Status, { Prioritas, Stepper } from '@/components/Status';
import { Icon } from '@/components/Icons';
import Aksi, { Tanggapan } from './Aksi';

export default async function Detail({ params }) {
  const s = await getSession();
  const d = await ambilDetail(Number(params.id), s);
  if (!d) notFound();
  if (d === 'dilarang') return <div className="alert alert-red">Anda tidak berhak melihat pengaduan ini.</div>;
  const petugas = s.peran === 'admin' ? (await query(`SELECT id,nama FROM pengguna WHERE peran='petugas' AND aktif ORDER BY nama`)).rows : [];
  const bolehUbah = s.peran === 'admin' || (s.peran === 'petugas' && d.petugas_id === s.id);
  return (
    <>
      <p className="muted" style={{ margin: '0 0 8px' }}><Link href="/dashboard">← Kembali ke dashboard</Link></p>
      <div className="page-head"><div><div className="kode">{d.kode_tiket}</div><h1>{d.judul}</h1></div><Status s={d.status} /></div>
      <div className="card"><Stepper status={d.status} /></div>
      <div className="cols">
        <div>
          <div className="card"><h3>Uraian pengaduan</h3><p style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{d.deskripsi}</p>
            {d.lampiran.length > 0 && (<><h3 style={{ marginTop: 20 }}><Icon name="clip" size={15} /> Bukti ({d.lampiran.length})</h3>
              <div className="files">{d.lampiran.map((l) => (
                <a key={l.id} className="file" href={`/api/lampiran/${l.id}`} target="_blank">
                  {l.tipe_mime.startsWith('image/') ? <img src={`/api/lampiran/${l.id}`} alt={l.nama_asli} /> : <div className="pdf">PDF</div>}<span>{l.nama_asli}</span></a>))}</div></>)}
          </div>
          {bolehUbah && <Aksi id={d.id} peran={s.peran} berikut={ALUR_STATUS[d.status]} petugas={petugas} petugasId={d.petugas_id} prioritas={d.prioritas} />}
          <div className="card"><h3>Diskusi dan tanggapan</h3>
            {d.tanggapan.map((t) => (
              <div className="chat" key={t.id}><div className="avatar" style={{ width: 34, height: 34, fontSize: 12 }}>{inisial(t.penulis)}</div>
                <div className={`bubble ${t.peran !== 'masyarakat' ? 'staff' : ''}`}><b>{t.penulis}</b><small>{t.peran !== 'masyarakat' ? 'Petugas · ' : ''}{tgl(t.dibuat_pada)}</small><div>{t.isi}</div></div></div>))}
            {!d.tanggapan.length && <p className="muted">Belum ada tanggapan.</p>}
            <Tanggapan id={d.id} />
          </div>
        </div>
        <div>
          <div className="card"><h3>Informasi</h3>
            <dl className="kv"><dt>Kategori</dt><dd>{d.kategori}</dd><dt>Prioritas</dt><dd><Prioritas p={d.prioritas} /></dd><dt>Lokasi</dt><dd>{d.lokasi || '-'}</dd><dt>Pelapor</dt><dd>{d.pelapor}</dd><dt>Petugas</dt><dd>{d.petugas || <span className="muted">Belum ditugaskan</span>}</dd><dt>Diajukan</dt><dd>{tgl(d.dibuat_pada)}</dd><dt>Diperbarui</dt><dd>{tgl(d.diperbarui_pada)}</dd></dl></div>
          <div className="card"><h3>Riwayat status</h3>
            <ul className="tl">{d.riwayat.map((r, i) => <li key={i}><Status s={r.status_baru} /><div className="muted">{tgl(r.diubah_pada)} · {r.pengubah}</div>{r.catatan && <div style={{ fontSize: 14, marginTop: 2 }}>{r.catatan}</div>}</li>)}</ul></div>
        </div>
      </div>
    </>
  );
}
