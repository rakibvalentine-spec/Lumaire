/**
 * Security Rules Specification Verification Matrix for Lumière Beauty Studio.
 * Run against Firebase Emulator Suite (@firebase/rules-unit-testing) when testing locally.
 */

export const DIRTY_DOZEN_PAYLOADS = [
  {
    name: '1. Unauthenticated Booking Read',
    operation: 'get',
    path: 'bookings/bk_sample',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Booking Status Elevation on Create',
    operation: 'create',
    path: 'bookings/bk_elevate',
    auth: null,
    data: { status: 'confirmed', referenceCode: 'LUM-HACK1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Booking Shadow Field Injection',
    operation: 'create',
    path: 'bookings/bk_shadow',
    auth: null,
    data: { status: 'pending', isAdminOverride: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Booking Timestamp Forgery',
    operation: 'create',
    path: 'bookings/bk_time',
    auth: null,
    data: { status: 'pending', createdAt: new Date('2020-01-01T00:00:00Z') },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Oversized Notes DoS Payload',
    operation: 'create',
    path: 'bookings/bk_dos',
    auth: null,
    data: { status: 'pending', notes: 'x'.repeat(501) },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Client Admin Privilege Escalation',
    operation: 'create',
    path: 'admins/attacker_uid',
    auth: { uid: 'attacker_uid' },
    data: { email: 'attacker@example.com', role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Unapproved Review Read',
    operation: 'get',
    path: 'reviews/rev_unapproved',
    auth: null,
    existingData: { approved: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Booking Lookup Collection Enumeration',
    operation: 'list',
    path: 'booking_lookups',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Booking Lookup PII Injection',
    operation: 'create',
    path: 'booking_lookups/abc123',
    auth: null,
    data: { referenceCode: 'LUM-12345', customerEmail: 'leak@example.com' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Invalid Document ID Poisoning',
    operation: 'create',
    path: `bookings/${'a'.repeat(129)}`,
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Non-Admin Settings Tampering',
    operation: 'update',
    path: 'settings/public',
    auth: { uid: 'regular_user' },
    data: { promoCardEnabled: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Public Slot Lock Deletion',
    operation: 'delete',
    path: 'slots/2026-12-01_1000_staff1',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
] as const;
