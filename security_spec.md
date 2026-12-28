# Alosh Web — Firestore Security Specification

## 1. Data Invariants
1. Strict zero-admin isolation: No `isAdmin()` bypass exists. Only the authenticated, email-verified owner (`request.auth.uid == userId`) can read, list, create, update, or delete `/users/{userId}` and its subcollections.
2. Identity Integrity: Every document stores `ownerId` matching `request.auth.uid` on create and immutable on update.
3. Temporal Integrity: `createdAt`, `updatedAt`, `savedAt`, and `visitedAt` must equal `request.time`.
4. Strict Schema Keys: `keys().hasAll(...)` + `keys().hasOnly(...)` on create, plus `affectedKeys().hasOnly(...)` action branches on update.
5. Zero Plaintext Vault Data: Personal Vault entries store only base64 AES-GCM-256 `cipherText` and `iv`, never plaintext URLs or titles. The user document stores only a salted PBKDF2 verifier (`vaultSalt`, `vaultVerifier`, `vaultIterations`).
6. Path ID Hardening: All single-document path IDs pass `isValidId()` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).

## 2. The "Dirty Dozen" Rejected Payloads
1. Cross-user read on `/users/{otherUid}` → `PERMISSION_DENIED`.
2. Unverified email write (`email_verified: false`) on `/users/{uid}` → `PERMISSION_DENIED`.
3. Spoofed `ownerId` on shortcut create (`ownerId: "victim"`) → `PERMISSION_DENIED`.
4. Shadow field injection (`isAdmin: true`) on profile create or update → `PERMISSION_DENIED`.
5. Client-forged `createdAt` timestamp (`createdAt != request.time`) → `PERMISSION_DENIED`.
6. Mutating immutable `ownerId` or `createdAt` on profile update → `PERMISSION_DENIED`.
7. Oversized `url` (`> 1024` chars) in bookmark create → `PERMISSION_DENIED`.
8. Oversized `cipherText` (`> 4096` chars) in personalVault create → `PERMISSION_DENIED`.
9. Malicious document ID (`../bad!id` or `> 128` chars) → `PERMISSION_DENIED`.
10. Invalid `theme` enum (`"rainbow"`) on profile update → `PERMISSION_DENIED`.
11. Weak `vaultIterations` (`< 100000`) on vault setup update → `PERMISSION_DENIED`.
12. Unauthenticated list query on `/users/{uid}/personalVault` → `PERMISSION_DENIED`.
