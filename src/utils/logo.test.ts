import test from 'node:test';
import assert from 'node:assert/strict';
import { getCanonicalLogoDomain, getSiteLogoUrl } from './logo';

test('getCanonicalLogoDomain normalizes mobile and web subdomains to brand root', () => {
  assert.equal(getCanonicalLogoDomain('https://m.facebook.com/home'), 'facebook.com');
  assert.equal(getCanonicalLogoDomain('https://m.youtube.com/watch?v=123'), 'youtube.com');
  assert.equal(getCanonicalLogoDomain('https://web.whatsapp.com'), 'whatsapp.com');
  assert.equal(getCanonicalLogoDomain('https://www.messenger.com'), 'messenger.com');
  assert.equal(getCanonicalLogoDomain('https://www.instagram.com/user'), 'instagram.com');
});

test('getSiteLogoUrl returns valid favicon URL for public domains and null for local/invalid', () => {
  const url = getSiteLogoUrl('https://m.facebook.com');
  assert.equal(url, 'https://www.google.com/s2/favicons?domain=facebook.com&sz=128');
  assert.equal(getSiteLogoUrl('http://localhost:3000'), null);
  assert.equal(getSiteLogoUrl('http://192.168.1.1'), null);
  assert.equal(getSiteLogoUrl('javascript:alert(1)'), null);
});
