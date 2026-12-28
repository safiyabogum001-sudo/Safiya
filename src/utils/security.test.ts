import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PRIVACY_SETTINGS,
  assessUrlSecurity,
  isDangerousScheme,
  prepareSafeNavigation,
  stripTrackingParams,
  upgradeToHttps,
} from './security';

test('isDangerousScheme blocks javascript, data, vbscript, and file links', () => {
  assert.equal(isDangerousScheme('javascript:alert(1)'), true);
  assert.equal(isDangerousScheme('  JavaScript:void(0)'), true);
  assert.equal(isDangerousScheme('data:text/html,<script>alert(1)</script>'), true);
  assert.equal(isDangerousScheme('file:///etc/passwd'), true);
  assert.equal(isDangerousScheme('https://www.facebook.com'), false);
});

test('upgradeToHttps upgrades public http URLs and preserves localhost', () => {
  assert.deepEqual(upgradeToHttps('http://example.com/hello'), {
    url: 'https://example.com/hello',
    upgraded: true,
  });
  assert.deepEqual(upgradeToHttps('http://localhost:3000/test'), {
    url: 'http://localhost:3000/test',
    upgraded: false,
  });
  assert.deepEqual(upgradeToHttps('https://www.youtube.com'), {
    url: 'https://www.youtube.com',
    upgraded: false,
  });
});

test('stripTrackingParams removes ad/tracking params while preserving real params', () => {
  const res = stripTrackingParams(
    'https://www.youtube.com/watch?v=abc123&fbclid=xyz&utm_source=fb&utm_campaign=spring&gclid=999'
  );
  assert.equal(res.url, 'https://www.youtube.com/watch?v=abc123');
  assert.equal(res.removedCount, 4);
});

test('assessUrlSecurity marks official sites safe and flags phishing lookalikes', () => {
  assert.equal(assessUrlSecurity('https://m.facebook.com').level, 'safe');
  assert.equal(assessUrlSecurity('https://www.messenger.com').level, 'safe');
  assert.equal(assessUrlSecurity('https://web.whatsapp.com').level, 'safe');
  assert.equal(assessUrlSecurity('https://m.youtube.com').level, 'safe');
  assert.equal(assessUrlSecurity('https://www.google.com/search?q=news').level, 'safe');

  const spoof = assessUrlSecurity('https://faceb00k-login.xyz/auth');
  assert.equal(spoof.level, 'caution');
  assert.ok(spoof.reasons.some((r) => r.includes('Facebook')));

  const atTrick = assessUrlSecurity('https://facebook.com@evil.example/login');
  assert.equal(atTrick.level, 'caution');
  assert.ok(atTrick.reasons.some((r) => r.includes('@')));

  const rawIp = assessUrlSecurity('https://185.220.101.1/login');
  assert.equal(rawIp.level, 'caution');

  const punycode = assessUrlSecurity('https://xn--80ak6aa92e.com/');
  assert.equal(punycode.level, 'caution');
});

test('prepareSafeNavigation blocks dangerous schemes and upgrades+cleans URLs', () => {
  const blocked = prepareSafeNavigation('javascript:alert(1)', DEFAULT_PRIVACY_SETTINGS);
  assert.equal(blocked.blocked, true);
  assert.equal(blocked.security.level, 'blocked');

  const cleaned = prepareSafeNavigation(
    'http://www.wikipedia.org/wiki/Main_Page?fbclid=123&utm_medium=social',
    DEFAULT_PRIVACY_SETTINGS
  );
  assert.equal(cleaned.blocked, false);
  assert.equal(cleaned.upgradedHttps, true);
  assert.equal(cleaned.url, 'https://www.wikipedia.org/wiki/Main_Page');
  assert.equal(cleaned.removedTrackers.length, 2);
  assert.equal(cleaned.security.level, 'safe');

  const unencrypted = prepareSafeNavigation('http://example.com', {
    ...DEFAULT_PRIVACY_SETTINGS,
    forceHttps: false,
  });
  assert.equal(unencrypted.security.level, 'caution');
});
