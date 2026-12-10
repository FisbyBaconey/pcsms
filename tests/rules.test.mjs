import test from 'node:test';
import assert from 'node:assert/strict';
import { bolehPindahStatus, validasiPassword, validasiEmail, cocokMagicBytes, terkunci, catatGagal } from '../lib/rules.js';

test('alur status valid', () => {
  assert.equal(bolehPindahStatus('diajukan', 'diverifikasi'), true);
  assert.equal(bolehPindahStatus('diproses', 'selesai'), true);
});
test('alur status tidak valid ditolak', () => {
  assert.equal(bolehPindahStatus('diajukan', 'selesai'), false);
  assert.equal(bolehPindahStatus('selesai', 'diproses'), false);
  assert.equal(bolehPindahStatus('ditolak', 'diproses'), false);
});
test('validasi password', () => {
  assert.ok(validasiPassword('abc'));
  assert.ok(validasiPassword('abcdefgh'));
  assert.equal(validasiPassword('Password123'), null);
});
test('validasi email', () => {
  assert.equal(validasiEmail('a@b.co'), true);
  assert.equal(validasiEmail('bukan-email'), false);
});
test('magic bytes', () => {
  assert.equal(cocokMagicBytes(Buffer.from('%PDF-1.4'), 'application/pdf'), true);
  assert.equal(cocokMagicBytes(Buffer.from('MZ-exe-disguised'), 'image/png'), false);
  assert.equal(cocokMagicBytes(Buffer.from([0xff, 0xd8, 0xff, 0xe0]), 'image/jpeg'), true);
});
test('penguncian login setelah 5 kegagalan', () => {
  const e = 'x@y.com';
  for (let i = 0; i < 5; i++) catatGagal(e);
  assert.equal(terkunci(e), true);
});
