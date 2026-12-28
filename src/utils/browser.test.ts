import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDestinationUrl,
  buildDirectSearchLinks,
  buildSosMessage,
  deriveTitleFromUrl,
  extractHostname,
  extractYouTubeEmbedUrl,
  formatTimestamp,
  getRecommendedUserAgent,
  isExternalDeepLink,
  isLikelyFrameBlocked,
  isSearchQuery,
  isAndroidWebView,
  sanitizePhoneInput,
  validateShortcutInput,
} from './browser';

test('buildDestinationUrl preserves full http/https URLs', () => {
  assert.equal(buildDestinationUrl('https://www.wikipedia.org'), 'https://www.wikipedia.org');
  assert.equal(buildDestinationUrl('http://example.com/path'), 'http://example.com/path');
});

test('buildDestinationUrl prefixes bare domains with https', () => {
  assert.equal(buildDestinationUrl('bbc.com'), 'https://bbc.com');
  assert.equal(buildDestinationUrl('web.whatsapp.com'), 'https://web.whatsapp.com');
  assert.equal(buildDestinationUrl('docs.example.org/start'), 'https://docs.example.org/start');
});

test('buildDestinationUrl converts search phrases into Google search URLs', () => {
  assert.equal(
    buildDestinationUrl('dhaka weather today'),
    'https://www.google.com/search?q=dhaka%20weather%20today'
  );
  assert.equal(buildDestinationUrl('   '), '');
});

test('isExternalDeepLink detects supported Android schemes', () => {
  assert.equal(isExternalDeepLink('tel:999'), true);
  assert.equal(isExternalDeepLink('mailto:hello@example.com'), true);
  assert.equal(isExternalDeepLink('whatsapp://send?text=hi'), true);
  assert.equal(isExternalDeepLink('fb-messenger://user-thread/1'), true);
  assert.equal(isExternalDeepLink('intent://scan/#Intent;end'), true);
  assert.equal(isExternalDeepLink('https://google.com'), false);
});

test('getRecommendedUserAgent switches to desktop for WhatsApp Web', () => {
  assert.equal(getRecommendedUserAgent('https://web.whatsapp.com'), 'desktop');
  assert.equal(getRecommendedUserAgent('https://m.youtube.com'), 'mobile');
  assert.equal(getRecommendedUserAgent('https://www.wikipedia.org'), 'mobile');
});

test('isLikelyFrameBlocked flags major frame-restricted hosts', () => {
  assert.equal(isLikelyFrameBlocked('https://www.google.com'), true);
  assert.equal(isLikelyFrameBlocked('https://m.facebook.com'), true);
  assert.equal(isLikelyFrameBlocked('https://web.whatsapp.com'), true);
  assert.equal(isLikelyFrameBlocked('https://www.wikipedia.org'), false);
  assert.equal(isLikelyFrameBlocked('https://en.m.wikipedia.org/wiki/Main_Page'), false);
});

test('validateShortcutInput rejects empty and invalid inputs', () => {
  const empty = validateShortcutInput('', '');
  assert.equal(empty.valid, false);
  assert.ok(empty.titleError);
  assert.ok(empty.urlError);

  const badUrl = validateShortcutInput('News', 'not a domain');
  assert.equal(badUrl.valid, false);
  assert.ok(badUrl.urlError);

  const ok = validateShortcutInput('BBC News', 'bbc.com');
  assert.equal(ok.valid, true);
  assert.equal(ok.normalizedUrl, 'https://bbc.com/');
});

test('extractHostname and deriveTitleFromUrl format cleanly', () => {
  assert.equal(extractHostname('https://www.wikipedia.org/wiki/Test'), 'wikipedia.org');
  assert.equal(deriveTitleFromUrl('https://m.youtube.com'), 'Youtube');
  assert.equal(deriveTitleFromUrl('https://www.google.com/search?q=alosh'), 'Search: alosh');
});

test('sanitizePhoneInput strips letters and keeps dial characters', () => {
  assert.equal(sanitizePhoneInput('+880 1711-abc123#'), '+8801711123#');
});

test('buildSosMessage includes coordinates when available', () => {
  const msg = buildSosMessage('Need help', { latitude: 23.81033, longitude: 90.41252 });
  assert.match(msg, /Need help/);
  assert.match(msg, /23\.81033,90\.41252/);
});

test('formatTimestamp formats human readable relative labels', () => {
  const now = 1_000_000;
  assert.equal(formatTimestamp(now - 20_000, now), 'Just now');
  assert.equal(formatTimestamp(now - 5 * 60_000, now), '5m ago');
  assert.equal(formatTimestamp(now - 2 * 3_600_000, now), '2h ago');
  assert.equal(formatTimestamp(now - 26 * 3_600_000, now), 'Yesterday');
});

test('extractYouTubeEmbedUrl converts watch, shorts, youtu.be, and embed links to privacy-enhanced embeds', () => {
  assert.equal(
    extractYouTubeEmbedUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
    'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'
  );
  assert.equal(
    extractYouTubeEmbedUrl('https://m.youtube.com/watch?v=dQw4w9WgXcQ&t=42'),
    'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'
  );
  assert.equal(
    extractYouTubeEmbedUrl('https://youtu.be/dQw4w9WgXcQ'),
    'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'
  );
  assert.equal(
    extractYouTubeEmbedUrl('https://www.youtube.com/shorts/abcDEF_1234'),
    'https://www.youtube-nocookie.com/embed/abcDEF_1234'
  );
  assert.equal(extractYouTubeEmbedUrl('https://m.youtube.com/'), null);
  assert.equal(extractYouTubeEmbedUrl('https://www.google.com/'), null);
});

test('isSearchQuery separates search phrases from URLs, bare domains, and deep links', () => {
  assert.equal(isSearchQuery('bangladesh news today'), true);
  assert.equal(isSearchQuery('weather'), true);
  assert.equal(isSearchQuery('   '), false);
  assert.equal(isSearchQuery('https://www.wikipedia.org'), false);
  assert.equal(isSearchQuery('bbc.com'), false);
  assert.equal(isSearchQuery('web.whatsapp.com'), false);
  assert.equal(isSearchQuery('tel:999'), false);
});

test('buildDirectSearchLinks encodes query across supported search engines', () => {
  const links = buildDirectSearchLinks('alosh web browser');
  assert.equal(links.google, 'https://www.google.com/search?q=alosh%20web%20browser');
  assert.equal(links.brave, 'https://search.brave.com/search?q=alosh%20web%20browser');
  assert.equal(links.youtube, 'https://m.youtube.com/results?search_query=alosh%20web%20browser');
  assert.equal(links.duckduckgo, 'https://duckduckgo.com/?q=alosh%20web%20browser');
});

test('isAndroidWebView detects AloshWebAndroid UA or bridge and stays false on regular browsers', () => {
  assert.equal(
    isAndroidWebView('Mozilla/5.0 Chrome/126.0 Mobile Safari/537.36', false),
    false
  );
  assert.equal(
    isAndroidWebView('Mozilla/5.0 Chrome/126.0 Mobile Safari/537.36 AloshWebAndroid/1.0', false),
    true
  );
  assert.equal(
    isAndroidWebView('Mozilla/5.0 Chrome/126.0', true),
    true
  );
});

