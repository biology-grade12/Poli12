import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type Auth,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { UserProfile } from '../types/app';
import {
  buildUserPrivateInfoFields,
  buildUserProfileFields,
  isValidFirestoreId,
  sanitizePhotoUrl,
  validateLoginDisplayName,
} from '../utils/authValidation';

let appInstance: FirebaseApp | null = null;
let dbInstance: Firestore | null = null;
let authInstance: Auth | null = null;
let initError: string | null = null;

try {
  appInstance = initializeApp(firebaseConfig);
  dbInstance = getFirestore(appInstance, firebaseConfig.firestoreDatabaseId);
  authInstance = getAuth(appInstance);
} catch (error) {
  initError = error instanceof Error ? error.message : String(error);
  console.error('Firebase initialization failed:', initError);
}

export const db = dbInstance as Firestore;
export const auth = authInstance as Auth;
export const firebaseInitError = initError;

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: authInstance?.currentUser?.uid,
      email: authInstance?.currentUser?.email,
      emailVerified: authInstance?.currentUser?.emailVerified,
      isAnonymous: authInstance?.currentUser?.isAnonymous,
      tenantId: authInstance?.currentUser?.tenantId,
      providerInfo:
        authInstance?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  if (!dbInstance) return;
  try {
    await getDocFromServer(doc(dbInstance, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

function ensureFirebaseReady(): { db: Firestore; auth: Auth } {
  if (!dbInstance || !authInstance) {
    throw new Error(initError ?? 'Firebase is not initialized.');
  }
  return { db: dbInstance, auth: authInstance };
}

function timestampToIso(value: unknown, fallback?: string): string {
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string' && value) return value;
  return fallback ?? new Date().toISOString();
}

export async function signInWithGoogle(): Promise<FirebaseUser> {
  const { auth: activeAuth } = ensureFirebaseReady();
  const result = await signInWithPopup(activeAuth, googleProvider);
  if (!result.user.emailVerified) {
    await signOut(activeAuth);
    throw new Error('Google account requires email_verified.');
  }
  return result.user;
}

export async function signOutUser(): Promise<void> {
  if (!authInstance) return;
  await signOut(authInstance);
}

/**
 * Fetches an authenticated user's profile and isolated private email document.
 * Returns null if the account has not been initialized in Firestore yet.
 */
export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  if (!dbInstance || !authInstance?.currentUser || authInstance.currentUser.uid !== uid || !isValidFirestoreId(uid)) {
    return null;
  }

  const profilePath = `users/${uid}`;
  const privatePath = `users/${uid}/private/info`;

  let profileSnap;
  try {
    profileSnap = await getDoc(doc(dbInstance, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }

  if (!profileSnap.exists()) {
    return null;
  }

  let privateSnap;
  try {
    privateSnap = await getDoc(doc(dbInstance, 'users', uid, 'private', 'info'));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, privatePath);
  }

  const data = profileSnap.data();
  const privateData = privateSnap.exists() ? privateSnap.data() : undefined;

  return {
    uid,
    name: typeof data.displayName === 'string' ? data.displayName : 'خوێندکار',
    email:
      typeof privateData?.email === 'string'
        ? privateData.email
        : authInstance.currentUser.email ?? undefined,
    photoURL: typeof data.photoURL === 'string' && data.photoURL ? data.photoURL : undefined,
    provider: 'google',
    createdAt: timestampToIso(data.createdAt),
  };
}

/**
 * Atomically creates `/users/{uid}` and `/users/{uid}/private/info` on first Google login,
 * or refreshes changed photoURL/email while preserving any customized display name on return.
 */
export async function upsertUserAccount(
  firebaseUser: FirebaseUser,
  preferredDisplayName?: string
): Promise<UserProfile> {
  const { db: activeDb } = ensureFirebaseReady();
  if (!firebaseUser.emailVerified) {
    throw new Error('Google account requires email_verified.');
  }

  const uid = firebaseUser.uid;
  const profileRef = doc(activeDb, 'users', uid);
  const privateRef = doc(activeDb, 'users', uid, 'private', 'info');
  const profilePath = `users/${uid}`;
  const privatePath = `users/${uid}/private/info`;

  const desiredName = preferredDisplayName?.trim() || firebaseUser.displayName || 'خوێندکار';
  const profileFields = buildUserProfileFields({
    uid,
    displayName: desiredName,
    photoURL: firebaseUser.photoURL,
  });
  const privateFields = buildUserPrivateInfoFields(uid, firebaseUser.email);

  let existingProfile;
  try {
    existingProfile = await getDoc(profileRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }

  if (!existingProfile.exists()) {
    const batch = writeBatch(activeDb);
    batch.set(profileRef, {
      ...profileFields,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(privateRef, {
      ...privateFields,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, profilePath);
    }

    return {
      uid,
      name: profileFields.displayName,
      email: privateFields.email,
      photoURL: profileFields.photoURL || undefined,
      provider: 'google',
      createdAt: new Date().toISOString(),
    };
  }

  const existingData = existingProfile.data();
  const savedName =
    typeof existingData.displayName === 'string' && existingData.displayName.trim().length >= 2
      ? existingData.displayName
      : profileFields.displayName;
  const savedPhoto = typeof existingData.photoURL === 'string' ? existingData.photoURL : '';
  const nextPhoto = sanitizePhotoUrl(firebaseUser.photoURL);

  if (nextPhoto && nextPhoto !== savedPhoto) {
    try {
      await updateDoc(profileRef, {
        photoURL: nextPhoto,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, profilePath);
    }
  }

  let existingPrivate;
  try {
    existingPrivate = await getDoc(privateRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, privatePath);
  }

  const savedEmail =
    existingPrivate.exists() && typeof existingPrivate.data().email === 'string'
      ? existingPrivate.data().email
      : '';

  if (!existingPrivate.exists()) {
    try {
      await setDoc(privateRef, {
        ...privateFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, privatePath);
    }
  } else if (privateFields.email !== savedEmail) {
    try {
      await updateDoc(privateRef, {
        email: privateFields.email,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, privatePath);
    }
  }

  return {
    uid,
    name: savedName,
    email: privateFields.email,
    photoURL: (nextPhoto || savedPhoto) || undefined,
    provider: 'google',
    createdAt: timestampToIso(existingData.createdAt),
  };
}

/**
 * Updates only the displayName field (+ server updatedAt) for the currently signed-in owner.
 */
export async function updateUserDisplayName(uid: string, nextName: string): Promise<string> {
  const { db: activeDb, auth: activeAuth } = ensureFirebaseReady();
  if (!activeAuth.currentUser || activeAuth.currentUser.uid !== uid || !isValidFirestoreId(uid)) {
    throw new Error('تکایە سەرەتا بە هەژماری گۆگڵ بچۆ ژوورەوە.');
  }
  const check = validateLoginDisplayName(nextName);
  if (!check.valid) {
    throw new Error(check.error ?? 'ناوەکە دروست نییە.');
  }

  const profilePath = `users/${uid}`;
  try {
    await updateDoc(doc(activeDb, 'users', uid), {
      displayName: check.value,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, profilePath);
  }
  return check.value;
}
