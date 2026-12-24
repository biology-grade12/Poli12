# Security Specification — Hawl Bda Login Database

## Phase 1: Codebase Analysis & Paths
- `/users/{userId}` — `UserProfile` (`uid`, `displayName`, optional `photoURL`, `provider`, `createdAt`, `updatedAt`). No `list`, no `delete`.
- `/users/{userId}/private/info` — `UserPrivateInfo` (`uid`, `email`, `createdAt`, `updatedAt`). Strictly isolated PII email storage. No `list`, no `delete`.
- `/test/connection` — Health probe only; covered by default-deny catch-all (`allow read, write: if false;`).

## Phase 2: Relationship Mapping (Master Source of Truth)
- The Master Source of Truth for every record is the authenticated Firebase Auth user (`request.auth.uid`) with a verified Google email (`request.auth.token.email_verified == true`).
- `/users/{userId}` and `/users/{userId}/private/info` are created atomically in a single `writeBatch` and verified via `existsAfter(...)` in both directions so no orphaned profile or PII document can exist.

## Phase 0: Data Invariants
1. **Identity Isolation**: Only the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) may read, create, or update `/users/{userId}` or `/users/{userId}/private/info`.
2. **No Blanket Reads or Listing**: `allow list: if false;` on all collections prevents account enumeration and scraping.
3. **Strict Schema & No Shadow Fields**: Only blueprint keys are permitted on `create` (`hasAll` + `hasOnly`), and only action-specific keys are permitted on `update` (`affectedKeys().hasOnly(...)`).
4. **Immutable Fields**: `uid`, `provider`, and `createdAt` can never change after creation.
5. **Email Integrity**: `private/info.email` must strictly match `request.auth.token.email` and satisfy format/length bounds (3–254 chars).
6. **Temporal Integrity**: `createdAt` and `updatedAt` must equal `request.time` on `create`; `updatedAt` must equal `request.time` on `update`.
7. **Volumetric Bounds & URL Hygiene**: `displayName` is 2–32 chars, `photoURL` is `""` or `https://...` (<= 500 chars), and `userId` matches `^[a-zA-Z0-9_\-]+$` (<= 128 chars).
8. **No Deletes**: Client-side `delete` is disabled (`allow delete: if false;`) to prevent orphaned split-collection state.

## The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Create**: User `alice` tries creating `/users/bob` with `{ uid: "bob", ... }` -> `PERMISSION_DENIED`.
2. **Ghost / Shadow Field Injection**: User `alice` creates `/users/alice` with extra `{ isAdmin: true, role: "admin" }` -> `PERMISSION_DENIED`.
3. **Unverified Email Spoof**: User `alice` has `email_verified: false` and tries reading/writing `/users/alice/private/info` -> `PERMISSION_DENIED`.
4. **Cross-User PII Read**: User `alice` executes `get` on `/users/bob/private/info` -> `PERMISSION_DENIED`.
5. **Oversized Display Name (DoW)**: User `alice` writes `displayName` with 5,000 characters -> `PERMISSION_DENIED`.
6. **Poisoned Document ID**: User `alice` writes to `/users/alice$bad!id` -> `PERMISSION_DENIED`.
7. **Client-Spoofed Timestamp**: User `alice` sends `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> `PERMISSION_DENIED`.
8. **Immutable Field Tampering**: User `alice` updates `/users/alice` changing `createdAt`, `uid`, or `provider` -> `PERMISSION_DENIED`.
9. **Missing Required Key**: User `alice` creates `/users/alice` omitting `displayName` -> `PERMISSION_DENIED`.
10. **Value Poisoning (Wrong Type / Unsafe URL)**: User `alice` updates `photoURL` to `"javascript:alert(1)"` or `displayName` to `12345` -> `PERMISSION_DENIED`.
11. **Orphaned Split Write (Missing Batch)**: User `alice` creates `/users/alice` without simultaneously creating `/users/alice/private/info` -> `PERMISSION_DENIED`.
12. **List Scraping & Unauthorized Delete**: User `alice` runs `list` on `/users` or `delete` on `/users/alice` -> `PERMISSION_DENIED`.

## Phase 5: Red Team Audit Checklist
- [x] Global default-deny catch-all is the very first block.
- [x] No `request.resource` / `incoming()` used in `read` or `delete`.
- [x] Every `is string` has a `.size()` bound.
- [x] Every `allow update` begins with `isValid[Entity](incoming())`.
- [x] `email_verified == true` enforced on owner writes and PII reads.
- [x] No `role` / `isAdmin` fields or client-settable claims exist.
- [x] No `list` rules expose user collections.
- [x] `existsAfter` enforces atomic batch creation across `/users/{userId}` and `/users/{userId}/private/info`.
