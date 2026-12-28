import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  DEFAULT_SHORTCUTS,
  type BookmarkItem,
  type HistoryItem,
  type ShortcutItem,
  type ThemeMode,
} from '../utils/storage';
import type { UserAgentMode } from '../utils/browser';
import { DEFAULT_PRIVACY_SETTINGS, type PrivacySettings } from '../utils/security';
import {
  decryptVaultPayload,
  encryptVaultPayload,
  type VaultVerifierRecord,
} from '../utils/crypto';

export interface UserProfileRecord {
  ownerId: string;
  profileName: string;
  photoUrl: string;
  theme: ThemeMode;
  defaultViewMode: UserAgentMode;
  privateSession: boolean;
  forceHttps: boolean;
  stripTrackers: boolean;
  safeLinkGuard: boolean;
  vaultConfigured: boolean;
  vaultSalt: string;
  vaultVerifier: string;
  vaultIterations: number;
}

export interface EncryptedVaultDoc {
  id: string;
  cipherText: string;
  iv: string;
  savedAt: number;
}

export interface DecryptedVaultItem {
  id: string;
  title: string;
  url: string;
  addedAt: number;
}

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

function clampStr(val: string, max: number): string {
  return val.trim().slice(0, max);
}

export function sanitizeDocId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
  return cleaned || `item-${Date.now()}`;
}

export function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return sanitizeDocId(`${prefix}-${Date.now()}-${rand}`);
}

export function isTransientFirestoreError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return (
    msg.includes('the client is offline') ||
    msg.includes('unavailable') ||
    msg.includes('network') ||
    msg.includes('deadline-exceeded')
  );
}

async function retryOnceOnOffline<T>(fn: () => Promise<T>, delayMs = 1200): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (!isTransientFirestoreError(error)) {
      throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    return fn();
  }
}

export async function ensureUserProfile(
  uid: string,
  suggestedName: string
): Promise<{ profile: UserProfileRecord; isNew: boolean }> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  let snap;
  try {
    snap = await retryOnceOnOffline(() => getDoc(ref));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (snap.exists()) {
    const data = snap.data();
    return {
      isNew: false,
      profile: {
        ownerId: uid,
        profileName: typeof data.profileName === 'string' ? data.profileName : '',
        photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : '',
        theme: data.theme === 'dark' ? 'dark' : 'light',
        defaultViewMode: data.defaultViewMode === 'desktop' ? 'desktop' : 'mobile',
        privateSession: Boolean(data.privateSession),
        forceHttps:
          typeof data.forceHttps === 'boolean'
            ? data.forceHttps
            : DEFAULT_PRIVACY_SETTINGS.forceHttps,
        stripTrackers:
          typeof data.stripTrackers === 'boolean'
            ? data.stripTrackers
            : DEFAULT_PRIVACY_SETTINGS.stripTrackers,
        safeLinkGuard:
          typeof data.safeLinkGuard === 'boolean'
            ? data.safeLinkGuard
            : DEFAULT_PRIVACY_SETTINGS.safeLinkGuard,
        vaultConfigured: Boolean(data.vaultConfigured),
        vaultSalt: typeof data.vaultSalt === 'string' ? data.vaultSalt : '',
        vaultVerifier: typeof data.vaultVerifier === 'string' ? data.vaultVerifier : '',
        vaultIterations:
          typeof data.vaultIterations === 'number' ? data.vaultIterations : 0,
      },
    };
  }

  const initialName = clampStr(suggestedName, 32);
  const initial: UserProfileRecord = {
    ownerId: uid,
    profileName: initialName,
    photoUrl: '',
    theme: 'light',
    defaultViewMode: 'mobile',
    privateSession: DEFAULT_PRIVACY_SETTINGS.privateSession,
    forceHttps: DEFAULT_PRIVACY_SETTINGS.forceHttps,
    stripTrackers: DEFAULT_PRIVACY_SETTINGS.stripTrackers,
    safeLinkGuard: DEFAULT_PRIVACY_SETTINGS.safeLinkGuard,
    vaultConfigured: false,
    vaultSalt: '',
    vaultVerifier: '',
    vaultIterations: 0,
  };

  try {
    await setDoc(ref, {
      ...initial,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Seed initial default shortcuts once for brand new users (<= 10 docs)
    const batch = writeBatch(db);
    DEFAULT_SHORTCUTS.forEach((sc, idx) => {
      const scRef = doc(db, 'users', uid, 'shortcuts', sanitizeDocId(sc.id));
      batch.set(scRef, {
        ownerId: uid,
        label: clampStr(sc.label, 40),
        url: clampStr(sc.url, 1024),
        glyph: clampStr(sc.glyph || sc.label.charAt(0), 4),
        note: clampStr(sc.note || '', 60),
        isDefault: true,
        sortOrder: idx,
        createdAt: serverTimestamp(),
      });
    });
    await batch.commit();

    return { profile: initial, isNew: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserPreferences(
  uid: string,
  prefs: {
    profileName: string;
    photoUrl?: string;
    theme: ThemeMode;
    defaultViewMode: UserAgentMode;
    privacy: PrivacySettings;
  }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const payload: Record<string, unknown> = {
      profileName: clampStr(prefs.profileName, 32),
      theme: prefs.theme,
      defaultViewMode: prefs.defaultViewMode,
      privateSession: prefs.privacy.privateSession,
      forceHttps: prefs.privacy.forceHttps,
      stripTrackers: prefs.privacy.stripTrackers,
      safeLinkGuard: prefs.privacy.safeLinkGuard,
      updatedAt: serverTimestamp(),
    };
    if (typeof prefs.photoUrl === 'string') {
      payload.photoUrl = prefs.photoUrl.slice(0, 65536);
    }
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveVaultVerifier(
  uid: string,
  record: VaultVerifierRecord
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      vaultConfigured: true,
      vaultSalt: record.salt,
      vaultVerifier: record.verifier,
      vaultIterations: record.iterations,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadUserShortcuts(uid: string): Promise<ShortcutItem[]> {
  const path = `users/${uid}/shortcuts`;
  try {
    const q = query(
      collection(db, 'users', uid, 'shortcuts'),
      where('ownerId', '==', uid),
      limit(60)
    );
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        label: String(data.label || 'Site'),
        url: String(data.url || ''),
        glyph: String(data.glyph || 'S'),
        note: typeof data.note === 'string' && data.note ? data.note : undefined,
        isDefault: Boolean(data.isDefault),
        _sort: typeof data.sortOrder === 'number' ? data.sortOrder : 999,
      };
    });
    rows.sort((a, b) => a._sort - b._sort);
    return rows.map(({ _sort: _ignored, ...rest }) => rest);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createShortcutDoc(
  uid: string,
  item: ShortcutItem,
  sortOrder: number
): Promise<void> {
  const safeId = sanitizeDocId(item.id);
  const path = `users/${uid}/shortcuts/${safeId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'shortcuts', safeId), {
      ownerId: uid,
      label: clampStr(item.label, 40) || 'Site',
      url: clampStr(item.url, 1024),
      glyph: clampStr(item.glyph || item.label.charAt(0), 4) || 'S',
      note: clampStr(item.note || '', 60),
      isDefault: Boolean(item.isDefault),
      sortOrder: Math.max(0, Math.min(10000, Math.round(sortOrder))),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteShortcutDoc(uid: string, id: string): Promise<void> {
  const path = `users/${uid}/shortcuts/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'shortcuts', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function resetShortcutsDocs(
  uid: string,
  existingIds: string[]
): Promise<ShortcutItem[]> {
  const path = `users/${uid}/shortcuts`;
  try {
    const batch = writeBatch(db);
    existingIds.forEach((id) => {
      batch.delete(doc(db, 'users', uid, 'shortcuts', id));
    });
    DEFAULT_SHORTCUTS.forEach((sc, idx) => {
      batch.set(doc(db, 'users', uid, 'shortcuts', sanitizeDocId(sc.id)), {
        ownerId: uid,
        label: clampStr(sc.label, 40),
        url: clampStr(sc.url, 1024),
        glyph: clampStr(sc.glyph, 4),
        note: clampStr(sc.note || '', 60),
        isDefault: true,
        sortOrder: idx,
        createdAt: serverTimestamp(),
      });
    });
    await batch.commit();
    return DEFAULT_SHORTCUTS;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadUserBookmarks(uid: string): Promise<BookmarkItem[]> {
  const path = `users/${uid}/bookmarks`;
  try {
    const q = query(
      collection(db, 'users', uid, 'bookmarks'),
      where('ownerId', '==', uid),
      orderBy('savedAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title || 'Saved Site'),
        url: String(data.url || ''),
        savedAt: toMillis(data.savedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createBookmarkDoc(
  uid: string,
  item: BookmarkItem
): Promise<void> {
  const safeId = sanitizeDocId(item.id);
  const path = `users/${uid}/bookmarks/${safeId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'bookmarks', safeId), {
      ownerId: uid,
      title: clampStr(item.title, 80) || 'Saved Site',
      url: clampStr(item.url, 1024),
      savedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteBookmarkDoc(uid: string, id: string): Promise<void> {
  const path = `users/${uid}/bookmarks/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'bookmarks', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadUserHistory(uid: string): Promise<HistoryItem[]> {
  const path = `users/${uid}/history`;
  try {
    const q = query(
      collection(db, 'users', uid, 'history'),
      where('ownerId', '==', uid),
      orderBy('visitedAt', 'desc'),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title || 'Page'),
        url: String(data.url || ''),
        visitedAt: toMillis(data.visitedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createHistoryDoc(
  uid: string,
  item: HistoryItem
): Promise<void> {
  const safeId = sanitizeDocId(item.id);
  const path = `users/${uid}/history/${safeId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'history', safeId), {
      ownerId: uid,
      title: clampStr(item.title, 120) || 'Page',
      url: clampStr(item.url, 1024),
      visitedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteHistoryDoc(uid: string, id: string): Promise<void> {
  const path = `users/${uid}/history/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'history', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearHistoryDocs(uid: string, ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const path = `users/${uid}/history`;
  try {
    const batch = writeBatch(db);
    ids.forEach((id) => batch.delete(doc(db, 'users', uid, 'history', id)));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadEncryptedVaultDocs(
  uid: string
): Promise<EncryptedVaultDoc[]> {
  const path = `users/${uid}/personalVault`;
  try {
    const q = query(
      collection(db, 'users', uid, 'personalVault'),
      where('ownerId', '==', uid),
      orderBy('savedAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        cipherText: String(data.cipherText || ''),
        iv: String(data.iv || ''),
        savedAt: toMillis(data.savedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function decryptVaultDocs(
  key: CryptoKey,
  docs: EncryptedVaultDoc[]
): Promise<DecryptedVaultItem[]> {
  const results: DecryptedVaultItem[] = [];
  for (const row of docs) {
    const plain = await decryptVaultPayload(key, {
      cipherText: row.cipherText,
      iv: row.iv,
    });
    if (plain) {
      results.push({
        id: row.id,
        title: plain.title,
        url: plain.url,
        addedAt: plain.addedAt,
      });
    }
  }
  return results.sort((a, b) => b.addedAt - a.addedAt);
}

export async function createVaultItemDoc(
  uid: string,
  key: CryptoKey,
  item: DecryptedVaultItem
): Promise<EncryptedVaultDoc> {
  const safeId = sanitizeDocId(item.id);
  const path = `users/${uid}/personalVault/${safeId}`;
  try {
    const encrypted = await encryptVaultPayload(key, {
      title: clampStr(item.title, 80) || 'Private Site',
      url: clampStr(item.url, 1024),
      addedAt: item.addedAt,
    });
    if (encrypted.cipherText.length > 4096 || encrypted.iv.length > 64) {
      throw new Error('Encrypted entry exceeds storage size limits.');
    }
    await setDoc(doc(db, 'users', uid, 'personalVault', safeId), {
      ownerId: uid,
      cipherText: encrypted.cipherText,
      iv: encrypted.iv,
      savedAt: serverTimestamp(),
    });
    return {
      id: safeId,
      cipherText: encrypted.cipherText,
      iv: encrypted.iv,
      savedAt: item.addedAt,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteVaultItemDoc(uid: string, id: string): Promise<void> {
  const path = `users/${uid}/personalVault/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'personalVault', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function reencryptVaultWithNewPassword(
  uid: string,
  newRecord: VaultVerifierRecord,
  newKey: CryptoKey,
  items: DecryptedVaultItem[]
): Promise<EncryptedVaultDoc[]> {
  const path = `users/${uid}/personalVault`;
  try {
    const batch = writeBatch(db);
    const updatedDocs: EncryptedVaultDoc[] = [];

    batch.update(doc(db, 'users', uid), {
      vaultConfigured: true,
      vaultSalt: newRecord.salt,
      vaultVerifier: newRecord.verifier,
      vaultIterations: newRecord.iterations,
      updatedAt: serverTimestamp(),
    });

    for (const item of items) {
      const enc = await encryptVaultPayload(newKey, {
        title: clampStr(item.title, 80) || 'Private Site',
        url: clampStr(item.url, 1024),
        addedAt: item.addedAt,
      });
      batch.update(doc(db, 'users', uid, 'personalVault', item.id), {
        cipherText: enc.cipherText,
        iv: enc.iv,
      });
      updatedDocs.push({
        id: item.id,
        cipherText: enc.cipherText,
        iv: enc.iv,
        savedAt: item.addedAt,
      });
    }

    await batch.commit();
    return updatedDocs;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function clearAllUserDataDocs(
  uid: string,
  bookmarkIds: string[],
  historyIds: string[],
  shortcutIds: string[],
  vaultIds: string[]
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const batch = writeBatch(db);
    bookmarkIds.forEach((id) => batch.delete(doc(db, 'users', uid, 'bookmarks', id)));
    historyIds.forEach((id) => batch.delete(doc(db, 'users', uid, 'history', id)));
    shortcutIds.forEach((id) => batch.delete(doc(db, 'users', uid, 'shortcuts', id)));
    vaultIds.forEach((id) => batch.delete(doc(db, 'users', uid, 'personalVault', id)));
    DEFAULT_SHORTCUTS.forEach((sc, idx) => {
      batch.set(doc(db, 'users', uid, 'shortcuts', sanitizeDocId(sc.id)), {
        ownerId: uid,
        label: clampStr(sc.label, 40),
        url: clampStr(sc.url, 1024),
        glyph: clampStr(sc.glyph, 4),
        note: clampStr(sc.note || '', 60),
        isDefault: true,
        sortOrder: idx,
        createdAt: serverTimestamp(),
      });
    });
    batch.update(doc(db, 'users', uid), {
      profileName: '',
      theme: 'light',
      defaultViewMode: 'mobile',
      privateSession: DEFAULT_PRIVACY_SETTINGS.privateSession,
      forceHttps: DEFAULT_PRIVACY_SETTINGS.forceHttps,
      stripTrackers: DEFAULT_PRIVACY_SETTINGS.stripTrackers,
      safeLinkGuard: DEFAULT_PRIVACY_SETTINGS.safeLinkGuard,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function resetVaultCredentials(
  uid: string,
  vaultIds: string[]
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const batch = writeBatch(db);
    vaultIds.forEach((id) => batch.delete(doc(db, 'users', uid, 'personalVault', id)));
    batch.update(doc(db, 'users', uid), {
      vaultConfigured: false,
      vaultSalt: '',
      vaultVerifier: '',
      vaultIterations: 0,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export type NoticeCategory = 'normal' | 'emergency' | 'event';

export interface SiteNoticeRecord {
  noticeType: NoticeCategory;
  eventTitle: string;
  noticeText: string;
  noticeEnabled: boolean;
  requireApproval: boolean;
}

export async function loadSiteNotice(): Promise<SiteNoticeRecord | null> {
  try {
    const snap = await getDoc(doc(db, 'appConfig', 'siteNotice'));
    if (!snap.exists()) return null;
    const data = snap.data();
    const rawType = data.noticeType;
    const noticeType: NoticeCategory =
      rawType === 'emergency' || rawType === 'event' ? rawType : 'normal';
    return {
      noticeType,
      eventTitle: typeof data.eventTitle === 'string' ? data.eventTitle : '',
      noticeText: typeof data.noticeText === 'string' ? data.noticeText : '',
      noticeEnabled: Boolean(data.noticeEnabled),
      requireApproval: Boolean(data.requireApproval),
    };
  } catch {
    return null;
  }
}

export async function saveSiteNotice(
  uid: string,
  payload: {
    noticeType: NoticeCategory;
    eventTitle: string;
    noticeText: string;
    noticeEnabled: boolean;
    requireApproval?: boolean;
  }
): Promise<SiteNoticeRecord> {
  const path = 'appConfig/siteNotice';
  const cleanText = clampStr(payload.noticeText, 240);
  const cleanTitle = clampStr(payload.eventTitle, 80);
  const enabled = Boolean(payload.noticeEnabled && (cleanText.length > 0 || cleanTitle.length > 0));
  const requireApproval = Boolean(payload.requireApproval);
  try {
    await setDoc(doc(db, 'appConfig', 'siteNotice'), {
      updatedBy: uid,
      noticeType: payload.noticeType,
      eventTitle: cleanTitle,
      noticeText: cleanText,
      noticeEnabled: enabled,
      requireApproval,
      updatedAt: serverTimestamp(),
    });
    return {
      noticeType: payload.noticeType,
      eventTitle: cleanTitle,
      noticeText: cleanText,
      noticeEnabled: enabled,
      requireApproval,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveUserApprovalPolicy(
  uid: string,
  requireApproval: boolean,
  currentNotice?: SiteNoticeRecord | null
): Promise<SiteNoticeRecord> {
  return saveSiteNotice(uid, {
    noticeType: currentNotice?.noticeType || 'normal',
    eventTitle: currentNotice?.eventTitle || '',
    noticeText: currentNotice?.noticeText || '',
    noticeEnabled: Boolean(currentNotice?.noticeEnabled),
    requireApproval,
  });
}

export type UserDirectoryStatus = 'pending' | 'active' | 'restricted' | 'deleted';

export interface UserDirectoryEntry {
  uid: string;
  displayName: string;
  email: string;
  photoUrl: string;
  status: UserDirectoryStatus;
  lastSeenAt: number;
}

function normalizeDirectoryStatus(raw: unknown): UserDirectoryStatus {
  if (raw === 'pending' || raw === 'restricted' || raw === 'deleted') return raw;
  return 'active';
}

export async function syncUserDirectoryEntry(
  uid: string,
  displayName: string,
  email: string,
  photoUrl: string,
  opts?: { isAdmin?: boolean; requireApproval?: boolean }
): Promise<UserDirectoryStatus> {
  const path = `userDirectory/${uid}`;
  const ref = doc(db, 'userDirectory', uid);
  const cleanName = clampStr(displayName, 32);
  const cleanEmail = clampStr(email, 254).toLowerCase();
  const cleanPhoto = photoUrl.slice(0, 65536);

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      const data = existing.data();
      const status = normalizeDirectoryStatus(data.status);
      if (status === 'deleted' && !opts?.isAdmin) {
        return 'deleted';
      }
      await updateDoc(ref, {
        displayName: cleanName,
        email: cleanEmail,
        photoUrl: cleanPhoto,
        lastSeenAt: serverTimestamp(),
      });
      return status;
    }
    const initialStatus: UserDirectoryStatus = opts?.isAdmin
      ? 'active'
      : opts?.requireApproval
      ? 'pending'
      : 'active';
    await setDoc(ref, {
      uid,
      displayName: cleanName,
      email: cleanEmail,
      photoUrl: cleanPhoto,
      status: initialStatus,
      lastSeenAt: serverTimestamp(),
    });
    return initialStatus;
  } catch (error) {
    if (isTransientFirestoreError(error)) return 'active';
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadAllUsersDirectory(): Promise<UserDirectoryEntry[]> {
  const path = 'userDirectory';
  try {
    const q = query(collection(db, 'userDirectory'), orderBy('lastSeenAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: String(data.uid || d.id),
        displayName: typeof data.displayName === 'string' ? data.displayName : '',
        email: typeof data.email === 'string' ? data.email : '',
        photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : '',
        status: normalizeDirectoryStatus(data.status),
        lastSeenAt: toMillis(data.lastSeenAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function setUserDirectoryStatus(
  targetUid: string,
  status: UserDirectoryStatus
): Promise<void> {
  const path = `userDirectory/${targetUid}`;
  try {
    await updateDoc(doc(db, 'userDirectory', targetUid), {
      status,
      lastSeenAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteUserAccountByAdmin(targetUid: string): Promise<void> {
  const path = `userDirectory/${targetUid}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'userDirectory', targetUid), {
      displayName: 'Deleted User',
      photoUrl: '',
      status: 'deleted',
      lastSeenAt: serverTimestamp(),
    });
    batch.delete(doc(db, 'users', targetUid));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteUserDirectoryEntry(targetUid: string): Promise<void> {
  const path = `userDirectory/${targetUid}`;
  try {
    await deleteDoc(doc(db, 'userDirectory', targetUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadAdminEmailSetting(): Promise<string | null> {
  try {
    const snap = await getDoc(doc(db, 'adminMeta', 'settings'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return typeof data.adminEmail === 'string' ? data.adminEmail : null;
  } catch {
    return null;
  }
}

export async function saveAdminEmailSetting(uid: string, newEmail: string): Promise<string> {
  const path = 'adminMeta/settings';
  const cleanEmail = clampStr(newEmail, 254).toLowerCase();
  try {
    await setDoc(doc(db, 'adminMeta', 'settings'), {
      updatedBy: uid,
      adminEmail: cleanEmail,
      updatedAt: serverTimestamp(),
    });
    return cleanEmail;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}



