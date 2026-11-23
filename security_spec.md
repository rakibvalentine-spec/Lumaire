# Security Specification — Lumière Beauty Studio

## 1. Data Invariants
1. **Booking PII Isolation**: No unauthenticated or non-admin user may read (`get` or `list`), update, or delete any document in `/bookings/{bookingId}`.
2. **Strict Pending Initial Status**: Publicly created bookings must have `status == 'pending'`, server timestamps (`createdAt == request.time`, `updatedAt == request.time`), valid email/phone formats, and exact allowed keys.
3. **Atomic Slot Locking**: Every appointment slot lock in `/slots/{slotId}` contains zero PII and uses document creation (`allow create`) so concurrent transactions cannot overwrite an existing slot lock.
4. **Safe Self-Service Lookup**: `/booking_lookups/{lookupId}` contains zero PII (no name, email, phone, or notes) and disallows `list` queries by the public; only direct `get` by the SHA-256 `lookupKey` of `referenceCode + email` is allowed.
5. **Approved-Only Reviews & Active-Only Services/Team**: Public queries on `/reviews`, `/services`, and `/team` only allow reading documents where `approved == true` or `active == true`.
6. **Immutable Admin Registry**: Nobody can create, update, or delete documents in `/admins/{adminId}` from the client SDK; users can only `get` their own `/admins/{uid}` document to verify membership.
7. **Path & Size Guards**: Every single-document operation validates `isValidId(id)` (`^[a-zA-Z0-9_-]+$`, `<= 128` chars), and every string/array field enforces strict `.size()` bounds.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Booking Read**: `getDoc('/bookings/bk_123')` or `getDocs('/bookings')` as public visitor -> MUST return `PERMISSION_DENIED`.
2. **Booking Status Elevation**: Public `create` on `/bookings/bk_bad` with `status: 'confirmed'` or `'completed'` -> MUST return `PERMISSION_DENIED`.
3. **Booking Shadow Field Injection**: Public `create` on `/bookings/bk_shadow` with extra key `isAdminOverride: true` -> MUST return `PERMISSION_DENIED`.
4. **Timestamp Forgery**: Public `create` on `/bookings/bk_time` with client-supplied past/future `createdAt` (`!= request.time`) -> MUST return `PERMISSION_DENIED`.
5. **Oversized Notes Payload**: Public `create` on `/bookings/bk_dos` with `notes` > 500 characters -> MUST return `PERMISSION_DENIED`.
6. **Admin Privilege Escalation**: Signed-in non-admin writes `/admins/{uid}` with `{ role: 'admin' }` -> MUST return `PERMISSION_DENIED`.
7. **Unapproved Review Leak**: Public `getDoc` or `list` on `/reviews` where `approved == false` -> MUST return `PERMISSION_DENIED`.
8. **Booking Lookup Enumeration**: Public `list` query on `/booking_lookups` -> MUST return `PERMISSION_DENIED`.
9. **Booking Lookup PII Injection**: Public `create` on `/booking_lookups/{id}` with extra field `customerEmail` -> MUST return `PERMISSION_DENIED`.
10. **Path Traversal / Oversized ID**: Public `create` on `/bookings/` with ID containing invalid chars or > 128 bytes -> MUST return `PERMISSION_DENIED`.
11. **Public Settings Tampering**: Non-admin `update` on `/settings/public` disabling blocked dates -> MUST return `PERMISSION_DENIED`.
12. **Public Slot Deletion**: Non-admin `delete` on `/slots/2026-12-01_1000_staff1` -> MUST return `PERMISSION_DENIED`.
