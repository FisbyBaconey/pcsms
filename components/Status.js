const LABEL = { diajukan: 'Diajukan', diverifikasi: 'Diverifikasi', diproses: 'Diproses', selesai: 'Selesai', ditolak: 'Ditolak' };
export default function Status({ s }) {
  return <span className={`badge b-${s}`}>{LABEL[s] || s}</span>;
}
export const Prioritas = ({ p }) => <span className={`prio p-${p}`}>{p}</span>;
export function Stepper({ status }) {
  if (status === 'ditolak') return <div className="alert alert-red">Pengaduan ini ditolak. Lihat catatan pada riwayat status.</div>;
  const steps = ['diajukan', 'diverifikasi', 'diproses', 'selesai'];
  const cur = steps.indexOf(status);
  return (
    <ol className="stepper">
      {steps.map((s, i) => (
        <li key={s} className={i < cur ? 'done' : i === cur ? 'cur' : ''}><span>{i < cur || status === 'selesai' ? '✓' : i + 1}</span>{LABEL[s]}</li>
      ))}
    </ol>
  );
}
