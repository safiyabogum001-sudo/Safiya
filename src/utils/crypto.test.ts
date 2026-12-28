import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createVaultCredentials,
  decryptVaultPayload,
  encryptVaultPayload,
  validateVaultPasswordPair,
  verifyAndUnlockVault,
} from './crypto';

test('validateVaultPasswordPair enforces min length and matching confirmation', () => {
  assert.ok(validateVaultPasswordPair('', ''));
  assert.ok(validateVaultPasswordPair('12345', '12345'));
  assert.ok(validateVaultPasswordPair('secret1', 'secret2'));
  assert.equal(validateVaultPasswordPair('alosh123', 'alosh123'), null);
});

test('createVaultCredentials + verifyAndUnlockVault accepts correct password and rejects wrong one', async () => {
  const { record, key } = await createVaultCredentials('MyVaultPass#99');
  assert.ok(record.salt.length >= 16);
  assert.ok(record.verifier.length >= 32);
  assert.equal(record.verifier.includes('MyVaultPass'), false);

  const wrong = await verifyAndUnlockVault('WrongPassword!', record);
  assert.equal(wrong, null);

  const unlocked = await verifyAndUnlockVault('MyVaultPass#99', record);
  assert.ok(unlocked);

  const sample = { title: 'WhatsApp', url: 'https://web.whatsapp.com', addedAt: 1700000000000 };
  const enc = await encryptVaultPayload(key, sample);
  assert.equal(enc.cipherText.includes('whatsapp'), false);
  assert.equal(enc.cipherText.includes('WhatsApp'), false);

  const dec = await decryptVaultPayload(unlocked!, enc);
  assert.deepEqual(dec, sample);
});

test('decryptVaultPayload fails safely with a different key', async () => {
  const a = await createVaultCredentials('FirstPass123');
  const b = await createVaultCredentials('SecondPass456');
  const enc = await encryptVaultPayload(a.key, {
    title: 'Facebook',
    url: 'https://m.facebook.com',
    addedAt: 1700000000111,
  });
  const dec = await decryptVaultPayload(b.key, enc);
  assert.equal(dec, null);
});
