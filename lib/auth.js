import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

const secret = () =>
  new TextEncoder().encode(process.env.JWT_SECRET || 'dev-secret-ganti-di-produksi');

export async function createToken(user) {
  return new SignJWT({ uid: user.id, peran: user.peran, nama: user.nama })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('8h')
    .sign(secret());
}

export async function getSession() {
  const token = cookies().get('token')?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return { id: payload.uid, peran: payload.peran, nama: payload.nama };
  } catch {
    return null;
  }
}

export const json = (data, status = 200) => Response.json(data, { status });

/** Pemeriksaan RBAC untuk route handler. Mengembalikan { user } atau { error } */
export async function requireUser(roles) {
  const s = await getSession();
  if (!s) return { error: json({ error: 'Belum login' }, 401) };
  if (roles && !roles.includes(s.peran)) return { error: json({ error: 'Akses ditolak' }, 403) };
  return { user: s };
}
