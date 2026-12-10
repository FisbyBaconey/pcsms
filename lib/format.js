const opt = { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Makassar' };
export const tgl = (d) => new Date(d).toLocaleString('id-ID', opt);
export const tglPendek = (d) => new Date(d).toLocaleDateString('id-ID', { dateStyle: 'medium', timeZone: 'Asia/Makassar' });
export const inisial = (nama = '') => nama.split(' ').filter(Boolean).slice(0, 2).map((s) => s[0].toUpperCase()).join('');
