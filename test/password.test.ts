import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hashPassword, verifyPassword } from '../src/server/password';

test('şifre özeti: doğru şifre geçer, yanlış geçmez', async () => {
  const h = await hashPassword('kedi-köpek-42');
  assert.match(h, /^scrypt\$32768\$8\$1\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+$/);
  assert.equal(await verifyPassword('kedi-köpek-42', h), true);
  assert.equal(await verifyPassword('kedi-kopek-42', h), false);
  assert.equal(await verifyPassword('', h), false);
});

test('şifre özeti: aynı şifre farklı tuz → farklı özet', async () => {
  assert.notEqual(await hashPassword('aynı'), await hashPassword('aynı'));
});

test('bozuk/bilinmeyen biçim reddedilir', async () => {
  assert.equal(await verifyPassword('x', 'bcrypt$...'), false);
  assert.equal(await verifyPassword('x', ''), false);
});
