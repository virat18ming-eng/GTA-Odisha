# GTA ODISHA — Security Specification (Phase 0)

## Collections & Ownership Invariants
1. `/players/{userId}`
   - Contains private user PII (`email`, `photoURL`) and full native Firestore cloud save progression.
   - `get`, `create`, `update`, `delete`: strictly owner-only (`request.auth.uid == userId` AND `request.auth.token.email_verified == true`).
   - `list`: strictly denied (`allow list: if false`) so no user can enumerate other players' profiles or emails.
   - Immutable fields: `uid` (must equal `userId` and `request.auth.uid`), `createdAt`.
   - Server timestamp enforced: `createdAt == request.time` on create; `updatedAt == request.time` on create and update.

2. `/leaderboard/{userId}`
   - Public non-PII ranking card (strictly NO email, phone, or private fields).
   - `read` (`get`, `list`): allowed for authenticated verified users (`isAuthenticated()`) to render the in-game Odisha Leaderboard.
   - `create`, `update`, `delete`: strictly owner-only (`isOwner(userId)`), `uid == request.auth.uid`, strict field allowlist, bounded numeric ranges, and `updatedAt == request.time`.

## Dirty Dozen Adversarial Payloads Tested Against Rules
1. Unauthenticated read/write on `/players/{uid}` or `/leaderboard/{uid}` -> DENIED.
2. Unverified email token (`email_verified == false`) attempting write -> DENIED.
3. Cross-user read or write (`auth.uid != userId`) on `/players/{otherUid}` -> DENIED.
4. Collection enumeration (`list` on `/players`) -> DENIED.
5. Role/privilege field injection (`isAdmin: true`, `role: 'admin'`) in `/players` or `/leaderboard` -> DENIED by `hasOnly` / `affectedKeys().hasOnly`.
6. Owner hijacking (`uid` modified on update) -> DENIED by immutability check.
7. Backdating or spoofing `createdAt` / `updatedAt` -> DENIED (`== request.time` & `createdAt` immutable).
8. Oversized string DoS (`displayName` > 64 chars, `photoURL` > 512 chars) -> DENIED.
9. Oversized list DoS (`inventory` > 40, `transactions` > 35, `ownedVehicles` > 20) -> DENIED.
10. Negative or out-of-bounds economy numbers (`cash < 0`, `xp < 0`, `playerX` outside `[-300, 300]`) -> DENIED.
11. Invalid enum injection (`activeOutfit: 'hacked'`, `weather: 'tornado'`, `festivalMode: 'invalid'`) -> DENIED.
12. PII leakage into `/leaderboard/{uid}` (`email` field added) -> DENIED by `hasOnly`.
