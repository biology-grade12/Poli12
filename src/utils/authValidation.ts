/**
 * Pure validation, sanitization, and payload builders for the Hawl Bda login database.
 * All constants and regexes mirror firebase-blueprint.json and firestore.rules verbatim.
 */

export const AUTH_CONSTRAINTS = {
  UID_MIN_LENGTH: 1,
  UID_MAX_LENGTH: 128,
  UID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  DISPLAY_NAME_MIN_LENGTH: 2,
  DISPLAY_NAME_MAX_LENGTH: 32,
  EMAIL_MIN_LENGTH: 3,
  EMAIL_MAX_LENGTH: 254,
  EMAIL_PATTERN: /^[^@\s]+@[^@\s]+\.[^@\s]+$/,
  PHOTO_URL_MAX_LENGTH: 500,
  PHOTO_URL_PATTERN: /^(|https:\/\/.+)$/,
  PROVIDER_VALUES: ['google'] as const,
} as const;

export const USER_PROFILE_REQUIRED_KEYS = [
  'uid',
  'displayName',
  'provider',
  'createdAt',
  'updatedAt',
] as const;

export const USER_PROFILE_ALLOWED_KEYS = [
  'uid',
  'displayName',
  'photoURL',
  'provider',
  'createdAt',
  'updatedAt',
] as const;

export const USER_PRIVATE_INFO_KEYS = ['uid', 'email', 'createdAt', 'updatedAt'] as const;

export function isValidFirestoreId(id: unknown): id is string {
  return (
    typeof id === 'string' &&
    id.length >= AUTH_CONSTRAINTS.UID_MIN_LENGTH &&
    id.length <= AUTH_CONSTRAINTS.UID_MAX_LENGTH &&
    AUTH_CONSTRAINTS.UID_PATTERN.test(id)
  );
}

export function sanitizeDisplayName(raw: string | null | undefined, fallback = 'خوێندکار'): string {
  const collapsed = (raw ?? '').replace(/\s+/g, ' ').trim();
  if (collapsed.length < AUTH_CONSTRAINTS.DISPLAY_NAME_MIN_LENGTH) {
    return fallback;
  }
  return Array.from(collapsed).slice(0, AUTH_CONSTRAINTS.DISPLAY_NAME_MAX_LENGTH).join('').trim() || fallback;
}

export function validateLoginDisplayName(name: string): { valid: boolean; error?: string; value: string } {
  const trimmed = name.replace(/\s+/g, ' ').trim();
  if (!trimmed) {
    return { valid: false, error: 'تکایە ناوێک بنووسە بۆ بەردەوامبوون.', value: '' };
  }
  if (trimmed.length < AUTH_CONSTRAINTS.DISPLAY_NAME_MIN_LENGTH) {
    return { valid: false, error: 'ناو دەبێت لانیکەم ٢ پیت بێت.', value: trimmed };
  }
  if (trimmed.length > AUTH_CONSTRAINTS.DISPLAY_NAME_MAX_LENGTH) {
    return { valid: false, error: 'ناو دەبێت لە ٣٢ پیت زیاتر نەبێت.', value: trimmed };
  }
  return { valid: true, value: trimmed };
}

export function sanitizePhotoUrl(raw: string | null | undefined): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  if (trimmed.length > AUTH_CONSTRAINTS.PHOTO_URL_MAX_LENGTH) return '';
  return AUTH_CONSTRAINTS.PHOTO_URL_PATTERN.test(trimmed) ? trimmed : '';
}

export function isValidEmail(raw: unknown): raw is string {
  return (
    typeof raw === 'string' &&
    raw.length >= AUTH_CONSTRAINTS.EMAIL_MIN_LENGTH &&
    raw.length <= AUTH_CONSTRAINTS.EMAIL_MAX_LENGTH &&
    AUTH_CONSTRAINTS.EMAIL_PATTERN.test(raw)
  );
}

export interface UserProfileInput {
  uid: string;
  displayName: string | null | undefined;
  photoURL?: string | null | undefined;
}

export interface SanitizedUserProfileData {
  uid: string;
  displayName: string;
  photoURL: string;
  provider: 'google';
}

export interface SanitizedUserPrivateData {
  uid: string;
  email: string;
}

export function buildUserProfileFields(input: UserProfileInput): SanitizedUserProfileData {
  if (!isValidFirestoreId(input.uid)) {
    throw new Error('ناسنامەی هەژمار (UID) دروست نییە.');
  }
  const displayName = sanitizeDisplayName(input.displayName);
  const photoURL = sanitizePhotoUrl(input.photoURL);
  return {
    uid: input.uid,
    displayName,
    photoURL,
    provider: 'google',
  };
}

export function buildUserPrivateInfoFields(uid: string, email: string | null | undefined): SanitizedUserPrivateData {
  if (!isValidFirestoreId(uid)) {
    throw new Error('ناسنامەی هەژمار (UID) دروست نییە.');
  }
  const trimmedEmail = (email ?? '').trim();
  if (!isValidEmail(trimmedEmail)) {
    throw new Error('ئیمەیڵی گۆگڵ دروست نییە.');
  }
  return {
    uid,
    email: trimmedEmail,
  };
}

export function mapFirebaseAuthErrorToKurdish(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'پەنجەرەی چوونە ژوورەوەی گۆگڵ داخرا. تکایە دووبارە هەوڵ بدەرەوە.';
    case 'auth/popup-blocked':
      return 'پەنجەرەی چوونە ژوورەوە بلۆک کرا. تکایە ڕێگە بە popup بدە یان بە میوانی بەردەوام بە.';
    case 'auth/network-request-failed':
      return 'کێشەی هێڵی ئینتەرنێت هەیە. تکایە پەیوەندییەکەت بپشکنە.';
    case 'auth/account-exists-with-different-credential':
      return 'ئەم ئیمەیڵە پێشتر بە شێوازێکی تر تۆمار کراوە.';
    case 'auth/unauthorized-domain':
      return 'ئەم ناونیشانە لە Firebase ڕێگەپێدراو نییە بۆ چوونە ژوورەوەی گۆگڵ.';
    default:
      if (error instanceof Error && error.message.includes('email_verified')) {
        return 'تکایە ئیمەیڵی گۆگڵەکەت پشتڕاست کراوە بێت.';
      }
      return 'چوونە ژوورەوە بە گۆگڵ سەرکەوتوو نەبوو. تکایە دووبارە هەوڵ بدەرەوە.';
  }
}

export interface ProfilePayloadValidationContext {
  authUid: string | null;
  authEmail?: string | null;
  emailVerified: boolean;
  pathUserId: string;
}

/**
 * Pure mirror evaluator of firestore.rules for /users/{userId} create payloads.
 * Used in unit tests to verify all Dirty Dozen adversarial cases deterministically.
 */
export function evaluateUserProfileCreateRule(
  data: Record<string, unknown>,
  ctx: ProfilePayloadValidationContext
): boolean {
  if (!ctx.authUid || !ctx.emailVerified || ctx.authUid !== ctx.pathUserId) return false;
  if (!isValidFirestoreId(ctx.pathUserId)) return false;

  const keys = Object.keys(data);
  if (!USER_PROFILE_REQUIRED_KEYS.every((k) => keys.includes(k))) return false;
  if (!keys.every((k) => (USER_PROFILE_ALLOWED_KEYS as readonly string[]).includes(k))) return false;

  if (!isValidFirestoreId(data.uid) || data.uid !== ctx.pathUserId || data.uid !== ctx.authUid) {
    return false;
  }
  if (
    typeof data.displayName !== 'string' ||
    data.displayName.length < AUTH_CONSTRAINTS.DISPLAY_NAME_MIN_LENGTH ||
    data.displayName.length > AUTH_CONSTRAINTS.DISPLAY_NAME_MAX_LENGTH ||
    !/[^\s]/.test(data.displayName)
  ) {
    return false;
  }
  if ('photoURL' in data) {
    if (
      typeof data.photoURL !== 'string' ||
      data.photoURL.length > AUTH_CONSTRAINTS.PHOTO_URL_MAX_LENGTH ||
      !AUTH_CONSTRAINTS.PHOTO_URL_PATTERN.test(data.photoURL)
    ) {
      return false;
    }
  }
  if (data.provider !== 'google') return false;
  if (data.createdAt !== '__SERVER_TIME__' || data.updatedAt !== '__SERVER_TIME__') return false;
  return true;
}

/**
 * Pure mirror evaluator of firestore.rules for /users/{userId}/private/info create payloads.
 */
export function evaluatePrivateInfoCreateRule(
  data: Record<string, unknown>,
  ctx: ProfilePayloadValidationContext
): boolean {
  if (!ctx.authUid || !ctx.emailVerified || ctx.authUid !== ctx.pathUserId) return false;
  if (!isValidFirestoreId(ctx.pathUserId)) return false;

  const keys = Object.keys(data);
  if (keys.length !== USER_PRIVATE_INFO_KEYS.length) return false;
  if (!USER_PRIVATE_INFO_KEYS.every((k) => keys.includes(k))) return false;

  if (!isValidFirestoreId(data.uid) || data.uid !== ctx.pathUserId || data.uid !== ctx.authUid) {
    return false;
  }
  if (!isValidEmail(data.email)) return false;
  if (typeof ctx.authEmail !== 'string' || data.email !== ctx.authEmail) return false;
  if (data.createdAt !== '__SERVER_TIME__' || data.updatedAt !== '__SERVER_TIME__') return false;
  return true;
}
