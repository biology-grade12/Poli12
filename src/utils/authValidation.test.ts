import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AUTH_CONSTRAINTS,
  buildUserPrivateInfoFields,
  buildUserProfileFields,
  evaluatePrivateInfoCreateRule,
  evaluateUserProfileCreateRule,
  isValidEmail,
  isValidFirestoreId,
  mapFirebaseAuthErrorToKurdish,
  sanitizeDisplayName,
  sanitizePhotoUrl,
  validateLoginDisplayName,
} from './authValidation.ts';

test('isValidFirestoreId accepts valid Firebase UIDs and rejects poisoned IDs', () => {
  assert.equal(isValidFirestoreId('abc123_XYZ-789'), true);
  assert.equal(isValidFirestoreId(''), false);
  assert.equal(isValidFirestoreId('alice$bad!id'), false);
  assert.equal(isValidFirestoreId('alice/bob'), false);
  assert.equal(isValidFirestoreId('a'.repeat(AUTH_CONSTRAINTS.UID_MAX_LENGTH + 1)), false);
});

test('sanitizeDisplayName and validateLoginDisplayName enforce blueprint bounds (2..32)', () => {
  assert.equal(sanitizeDisplayName('  هێمن   ئاکار  '), 'هێمن ئاکار');
  assert.equal(sanitizeDisplayName('ا'), 'خوێندکار');
  assert.equal(sanitizeDisplayName('   '), 'خوێندکار');
  assert.equal(sanitizeDisplayName('ک'.repeat(80)).length, 32);

  assert.equal(validateLoginDisplayName('').valid, false);
  assert.equal(validateLoginDisplayName('   ').valid, false);
  assert.equal(validateLoginDisplayName('ا').valid, false);
  assert.equal(validateLoginDisplayName('ک'.repeat(33)).valid, false);
  assert.equal(validateLoginDisplayName('هێمن').valid, true);
});

test('sanitizePhotoUrl allows only empty string or https URLs within 500 chars', () => {
  assert.equal(sanitizePhotoUrl(''), '');
  assert.equal(sanitizePhotoUrl(null), '');
  assert.equal(sanitizePhotoUrl('https://lh3.googleusercontent.com/a/avatar'), 'https://lh3.googleusercontent.com/a/avatar');
  assert.equal(sanitizePhotoUrl('http://example.com/a.png'), '');
  assert.equal(sanitizePhotoUrl('javascript:alert(1)'), '');
  assert.equal(sanitizePhotoUrl('https://example.com/' + 'a'.repeat(500)), '');
});

test('isValidEmail and payload builders enforce exact schema constraints', () => {
  assert.equal(isValidEmail('student@gmail.com'), true);
  assert.equal(isValidEmail('bad-email'), false);
  assert.equal(isValidEmail('a@b.c' + 'x'.repeat(254)), false);

  const profile = buildUserProfileFields({
    uid: 'user_123',
    displayName: 'هێمن',
    photoURL: 'https://lh3.googleusercontent.com/a/pic',
  });
  assert.deepEqual(profile, {
    uid: 'user_123',
    displayName: 'هێمن',
    photoURL: 'https://lh3.googleusercontent.com/a/pic',
    provider: 'google',
  });

  const priv = buildUserPrivateInfoFields('user_123', '  student@gmail.com  ');
  assert.deepEqual(priv, {
    uid: 'user_123',
    email: 'student@gmail.com',
  });

  assert.throws(() => buildUserProfileFields({ uid: 'bad$id', displayName: 'هێمن' }));
  assert.throws(() => buildUserPrivateInfoFields('user_123', 'not-an-email'));
});

test('Dirty Dozen security rule mirror rejects adversarial payloads and allows valid Google login', () => {
  const validCtx = {
    authUid: 'alice_1',
    authEmail: 'alice@gmail.com',
    emailVerified: true,
    pathUserId: 'alice_1',
  };

  const validProfile = {
    uid: 'alice_1',
    displayName: 'هێمن',
    photoURL: 'https://lh3.googleusercontent.com/a/alice',
    provider: 'google',
    createdAt: '__SERVER_TIME__',
    updatedAt: '__SERVER_TIME__',
  };

  const validPrivate = {
    uid: 'alice_1',
    email: 'alice@gmail.com',
    createdAt: '__SERVER_TIME__',
    updatedAt: '__SERVER_TIME__',
  };

  assert.equal(evaluateUserProfileCreateRule(validProfile, validCtx), true);
  assert.equal(evaluatePrivateInfoCreateRule(validPrivate, validCtx), true);

  // 1. Identity spoofing
  assert.equal(
    evaluateUserProfileCreateRule({ ...validProfile, uid: 'bob_2' }, validCtx),
    false
  );
  // 2. Shadow/ghost field injection
  assert.equal(
    evaluateUserProfileCreateRule({ ...validProfile, isAdmin: true }, validCtx),
    false
  );
  // 3. Unverified email spoof
  assert.equal(
    evaluatePrivateInfoCreateRule(validPrivate, { ...validCtx, emailVerified: false }),
    false
  );
  // 4. Cross-user PII write
  assert.equal(
    evaluatePrivateInfoCreateRule(validPrivate, { ...validCtx, pathUserId: 'bob_2' }),
    false
  );
  // 5. Oversized displayName
  assert.equal(
    evaluateUserProfileCreateRule({ ...validProfile, displayName: 'ا'.repeat(5000) }, validCtx),
    false
  );
  // 6. Poisoned document ID
  assert.equal(
    evaluateUserProfileCreateRule(
      { ...validProfile, uid: 'alice$bad!' },
      { ...validCtx, authUid: 'alice$bad!', pathUserId: 'alice$bad!' }
    ),
    false
  );
  // 7. Client-spoofed timestamp
  assert.equal(
    evaluateUserProfileCreateRule({ ...validProfile, createdAt: '2020-01-01T00:00:00Z' }, validCtx),
    false
  );
  // 8. Whitespace-only displayName
  assert.equal(
    evaluateUserProfileCreateRule({ ...validProfile, displayName: '   ' }, validCtx),
    false
  );
  // 9. Missing required key
  const { displayName: _removed, ...missingName } = validProfile;
  assert.equal(evaluateUserProfileCreateRule(missingName, validCtx), false);
  // 10. Value poisoning: unsafe photoURL / wrong provider
  assert.equal(
    evaluateUserProfileCreateRule({ ...validProfile, photoURL: 'javascript:alert(1)' }, validCtx),
    false
  );
  assert.equal(
    evaluateUserProfileCreateRule({ ...validProfile, provider: 'apple' }, validCtx),
    false
  );
  // 11. Email mismatch against verified auth token
  assert.equal(
    evaluatePrivateInfoCreateRule({ ...validPrivate, email: 'spoof@gmail.com' }, validCtx),
    false
  );
});

test('mapFirebaseAuthErrorToKurdish returns clear Kurdish messages', () => {
  assert.match(mapFirebaseAuthErrorToKurdish({ code: 'auth/popup-closed-by-user' }), /داخرا/);
  assert.match(mapFirebaseAuthErrorToKurdish({ code: 'auth/popup-blocked' }), /بلۆک/);
  assert.match(mapFirebaseAuthErrorToKurdish({ code: 'auth/network-request-failed' }), /ئینتەرنێت/);
  assert.match(mapFirebaseAuthErrorToKurdish(new Error('unknown')), /سەرکەوتوو نەبوو/);
});
