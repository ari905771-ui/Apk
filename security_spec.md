# Web Aridop Security Specification

## Master Invariants
1. Only the verified owner account (`ari905771@gmail.com` with `email_verified == true`) may read, list, create, update, or delete any document under `/owners/{ownerUid}` or `/owners/{ownerUid}/cobySnippets/{snippetId}`.
2. Path variable `ownerUid` must equal `request.auth.uid` and match `^[a-zA-Z0-9_\-]+$` (length `<= 128`).
3. Every `CobySnippet` must reside beneath an existing `/owners/{ownerUid}` document (Master Gate check via `exists()` on `create`).
4. Every string field has strict `.size()` bounds synchronized verbatim with `firebase-blueprint.json`.
5. No shadow/ghost fields are allowed (`hasAll` + `hasOnly` on `create`, `affectedKeys().hasOnly(...)` on `update`).
6. All timestamps (`createdAt`, `updatedAt`) must equal `request.time`.
7. `ownerId` and `createdAt` are immutable across updates.

## Dirty Dozen Test Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read of `/owners/u1/cobySnippets/s1`.
2. Authenticated non-owner (`other@gmail.com`, verified) read of `/owners/u1/cobySnippets/s1`.
3. Spoofed owner email (`ari905771@gmail.com` with `email_verified: false`) read/write.
4. Owner writing to a mismatched path `/owners/otherUid/cobySnippets/s1`.
5. `CobySnippet` create with spoofed `ownerId: "differentUid"`.
6. `CobySnippet` create with extra ghost field `isAdmin: true`.
7. `CobySnippet` create with invalid skill enum `skill: "exploit"`.
8. `CobySnippet` create with client-forged timestamp `createdAt: "2020-01-01T00:00:00Z"`.
9. `CobySnippet` create with oversized `output` (> 20000 chars).
10. `CobySnippet` create with poisoned document ID containing spaces or > 128 chars.
11. `CobySnippet` update modifying immutable `ownerId` or `createdAt`.
12. `OwnerMeta` update modifying `email` or injecting an unapproved field `role: "superadmin"`.
