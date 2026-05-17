# Security Specification - Al-Mizan

## Data Invariants
1. A user profile cannot be created by anyone except the owner.
2. A user cannot make themselves an admin.
3. Daily prayer records must belong to a valid user.
4. Qaza counts can only be modified by the owner or an admin.
5. Users can only see their own data (Zero Trust).

## The Dirty Dozen Payloads (Target: DENIED)

1. **Identity Spoofing**: User A tries to create a profile for User B.
   - `setDoc(/users/UserB_UID, { email: "userA@email.com", ... })` as User A.
2. **Privilege Escalation**: User A tries to create their own profile with `isAdmin: true`.
   - `setDoc(/users/UserA_UID, { email: "userA@email.com", isAdmin: true, ... })`.
3. **Admin Lockout**: User A tries to update someone else's profile.
   - `updateDoc(/users/UserB_UID, { displayName: "Hacked" })` as User A.
4. **Shadow Field Injection**: User A tries to update their profile with an extra non-whitelisted field.
   - `updateDoc(/users/UserA_UID, { bossMode: true })`.
5. **PII Blanket Read**: Authenticated user tries to list all user profiles.
   - `getDocs(collection(db, "users"))`.
6. **Orphaned Record**: Creating a prayer record for a non-existent user path.
   - `setDoc(/users/FAKE_UID/prayers/2024-01-01, { ... })`.
7. **Negative Debt Poisoning**: Trying to set qaza debt to -100.
   - `updateDoc(/users/UserA_UID/qaza/counts, { "debt.fajr": -100 })`.
8. **Recursive Cost Attack**: Large string as document ID.
   - `setDoc(/users/VERY_LONG_STRING_THAT_COSTS_MONEY/..., { ... })`.
9. **Old State Replay**: Updating a fulfilled prayer back to unfulfilled by bypassing logic.
   - `updateDoc(/users/UserA_UID/prayers/2024-01-01, { "fajr.qazaCompleted": false })` when it was true.
10. **Timestamp Spoofing**: Client sending a fake `createdAt` date.
11. **Cross-User Data Scraping**: User A trying to query User B's history.
12. **System Field Tampering**: User trying to manually update `lastQazaCalculationDate` to skip sync.

## Verification
- Use `isValidId` for all document IDs.
- Use `affectedKeys().hasOnly()` for all updates.
- Use `isValid[Entity]` for all writes.
