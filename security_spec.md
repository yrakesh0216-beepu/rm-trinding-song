# Security Specification — Trinding Song App

## 1. Data Invariants
1. **No PII in Public Catalog**: `/songs/{songId}` documents contain only public song metadata and `ownerId` + display `ownerName` (never email, phone, or private addresses).
2. **Verified Identity on Writes**: Creating, editing, deleting, or incrementing counters on `/songs/{songId}` requires a signed-in user with `request.auth.token.email_verified == true`.
3. **Immutable Ownership & Creation Time**: `ownerId`, `id`, and `createdAt` cannot be modified after creation. `id` in document data must match `{songId}` path parameter.
4. **Strict Key Allowlists**: Every document creation enforces both `hasAll(...)` and `hasOnly(...)` to block shadow fields.
5. **Bounded Engagement Counters**: Non-owners can only increment `playsCount`, `likesCount`, `sharesCount`, or `downloadsCount` by exactly `+1` (or decrement `likesCount` by `-1` down to `0`) alongside `updatedAt == request.time`.
6. **Private Bookmarks**: `/users/{userId}/savedSongs/{songId}` is strictly readable and writable only by `request.auth.uid == userId`.
7. **Temporal Integrity**: `createdAt` on create and `updatedAt` on create/update must strictly equal `request.time`.
8. **Size & Pattern Guards**: All IDs match `^[a-zA-Z0-9_\-]+$` and stay `<= 128` characters. All strings have explicit `size()` bounds.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Create**: Creating `/songs/song-1` without `request.auth`.
2. **Unverified Email Create**: Creating `/songs/song-1` with `email_verified: false`.
3. **Identity Spoofing**: Creating `/songs/song-1` with `ownerId: "victim_uid"` while authenticated as `"attacker_uid"`.
4. **Shadow Field Injection**: Creating `/songs/song-1` with an extra field `isAdmin: true` or `isFeatured: true`.
5. **ID Poisoning**: Creating `/songs/bad id!@#` or a 200-char ID string.
6. **Mismatched Doc ID**: Creating `/songs/abc` with `data.id == "xyz"`.
7. **Timestamp Forgery**: Creating `/songs/song-1` with a client-forged `createdAt` not equal to `request.time`.
8. **Inflated Initial Counters**: Creating `/songs/song-1` with `playsCount: 999999` instead of `0`.
9. **Unauthorized Edit**: User B trying to update User A's song `title` or `audioUrl`.
10. **Unauthorized Delete**: User B trying to delete User A's song.
11. **Counter Jump Attack**: Non-owner updating `playsCount` by `+100` instead of `+1`.
12. **Private Bookmark Snooping**: User B attempting to `get` or `list` `/users/userA/savedSongs`.
