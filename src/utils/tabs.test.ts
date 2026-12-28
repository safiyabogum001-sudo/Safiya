import assert from 'node:assert/strict';
import test from 'node:test';
import {
  closeTabById,
  createAloshHistoryState,
  createEmptyTab,
  getActiveTab,
  getTabDisplayInfo,
  navigateTabToEntry,
  parseAloshHistoryState,
  resetTabToHome,
  stepTabBack,
  stepTabForward,
  syncTabToNavIndex,
  type BrowserTabEntry,
} from './tabs';

function makeEntry(url: string, title: string, isPrivateLaunch = false): BrowserTabEntry {
  return {
    url,
    title,
    security: {
      level: 'safe',
      scheme: url.startsWith('https://') ? 'https' : 'http',
      reasons: [],
    },
    removedTrackersCount: 0,
    upgradedHttps: false,
    isPrivateLaunch,
    warningDismissed: false,
  };
}

test('createEmptyTab initializes a clean dashboard tab', () => {
  const tab = createEmptyTab('tab-1', 'mobile', 1000);
  assert.equal(tab.id, 'tab-1');
  assert.equal(tab.navIndex, -1);
  assert.deepEqual(tab.navStack, []);
  assert.equal(tab.activeSearchQuery, null);
  assert.equal(tab.urlInput, '');
  const info = getTabDisplayInfo(tab);
  assert.equal(info.isDashboard, true);
  assert.equal(info.title, 'New Tab');
});

test('navigateTabToEntry pushes entries and stepTabBack/Forward traverse cleanly', () => {
  let tab = createEmptyTab('tab-1', 'mobile', 1000);
  tab = navigateTabToEntry(tab, makeEntry('https://en.wikipedia.org/', 'Wikipedia'), 'mobile');
  assert.equal(tab.navIndex, 0);
  assert.equal(tab.urlInput, 'https://en.wikipedia.org/');

  tab = navigateTabToEntry(tab, makeEntry('https://github.com/', 'GitHub'), 'mobile');
  assert.equal(tab.navIndex, 1);
  assert.equal(tab.navStack.length, 2);

  tab = stepTabBack(tab, 'mobile');
  assert.equal(tab.navIndex, 0);
  assert.equal(tab.urlInput, 'https://en.wikipedia.org/');

  tab = stepTabForward(tab, 'mobile');
  assert.equal(tab.navIndex, 1);
  assert.equal(tab.urlInput, 'https://github.com/');

  // Back from index 0 returns to dashboard
  tab = stepTabBack(stepTabBack(tab, 'mobile'), 'mobile');
  assert.equal(tab.navIndex, -1);
  assert.equal(tab.urlInput, '');
  assert.equal(getTabDisplayInfo(tab).isDashboard, true);
});

test('private launch entries mask title and URL in tab switcher info', () => {
  const tab = navigateTabToEntry(
    createEmptyTab('tab-priv', 'mobile', 1000),
    makeEntry('https://secret.example.com/chat', 'Secret Chat', true),
    'mobile'
  );
  assert.equal(tab.urlInput, '');
  const info = getTabDisplayInfo(tab);
  assert.equal(info.isPrivate, true);
  assert.equal(info.title, 'Private Page');
  assert.equal(info.logoUrl, null);
});

test('resetTabToHome returns tab to dashboard without erasing forward history', () => {
  let tab = navigateTabToEntry(
    createEmptyTab('tab-1', 'mobile', 1000),
    makeEntry('https://en.wikipedia.org/', 'Wikipedia'),
    'mobile'
  );
  tab = resetTabToHome(tab, 'mobile');
  assert.equal(tab.navIndex, -1);
  assert.equal(tab.urlInput, '');
  assert.equal(tab.navStack.length, 1);
});

test('closeTabById picks neighbor tab and keeps at least one fresh tab', () => {
  const t1 = createEmptyTab('tab-1', 'mobile', 1);
  const t2 = createEmptyTab('tab-2', 'mobile', 2);
  const t3 = createEmptyTab('tab-3', 'mobile', 3);

  const r1 = closeTabById([t1, t2, t3], 'tab-2', 'tab-2', 'tab-fallback');
  assert.deepEqual(
    r1.tabs.map((t) => t.id),
    ['tab-1', 'tab-3']
  );
  assert.equal(r1.activeTabId, 'tab-3');

  const r2 = closeTabById([t1, t3], 'tab-1', 'tab-3', 'tab-fallback');
  assert.deepEqual(
    r2.tabs.map((t) => t.id),
    ['tab-1']
  );
  assert.equal(r2.activeTabId, 'tab-1');

  const r3 = closeTabById([t1], 'tab-1', 'tab-1', 'tab-fresh');
  assert.equal(r3.tabs.length, 1);
  assert.equal(r3.activeTabId, 'tab-fresh');
  assert.equal(getActiveTab(r3.tabs, 'missing-id').id, 'tab-fresh');
});

test('parseAloshHistoryState validates shape strictly', () => {
  const valid = createAloshHistoryState('tab-1', 2, null);
  assert.deepEqual(parseAloshHistoryState(valid), valid);

  const searchState = createAloshHistoryState('tab-1', -1, 'weather');
  assert.deepEqual(parseAloshHistoryState(searchState), searchState);

  assert.equal(parseAloshHistoryState(null), null);
  assert.equal(parseAloshHistoryState({ aloshWeb: false, tabId: 't', navIndex: 0, searchQuery: null }), null);
  assert.equal(parseAloshHistoryState({ aloshWeb: true, tabId: '', navIndex: 0, searchQuery: null }), null);
  assert.equal(parseAloshHistoryState({ aloshWeb: true, tabId: 't', navIndex: 1.5, searchQuery: null }), null);
});

test('syncTabToNavIndex steps accurately to earlier entries or dashboard/search', () => {
  let tab = createEmptyTab('tab-1', 'mobile', 1);
  tab = navigateTabToEntry(tab, makeEntry('https://en.wikipedia.org/', 'Wikipedia'), 'mobile');
  tab = navigateTabToEntry(tab, makeEntry('https://github.com/', 'GitHub'), 'mobile');

  const atFirst = syncTabToNavIndex(tab, 0, null, 'mobile');
  assert.equal(atFirst.navIndex, 0);
  assert.equal(atFirst.urlInput, 'https://en.wikipedia.org/');

  const atSearch = syncTabToNavIndex(tab, -1, 'cats', 'mobile');
  assert.equal(atSearch.navIndex, -1);
  assert.equal(atSearch.activeSearchQuery, 'cats');
  assert.equal(atSearch.urlInput, 'cats');

  const atHome = syncTabToNavIndex(tab, -1, null, 'mobile');
  assert.equal(atHome.navIndex, -1);
  assert.equal(atHome.activeSearchQuery, null);
  assert.equal(atHome.urlInput, '');
});

