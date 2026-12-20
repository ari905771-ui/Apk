import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  User,
  UserCredential,
  browserLocalPersistence,
  getAuth,
  sendEmailVerification,
  setPersistence,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  QueryConstraint,
  QueryDocumentSnapshot,
  Timestamp,
  collection,
  doc,
  documentId,
  getCountFromServer,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { CobySkillId } from '../data/cobySkills';
import { getHostedWebAppUrl, isApkRuntime } from './api';

export const OWNER_EMAIL = 'ari905771@gmail.com';
export const SNIPPET_PAGE_SIZE = 10;

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

void setPersistence(auth, browserLocalPersistence).catch(() => {
  // WebView fallback keeps default memory/indexedDB persistence
});

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Avoid repeated getDoc(owners/{uid}) calls within the same session
const initializedOwnerUids = new Set<string>();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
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
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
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
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firestore offline or unreachable in current network environment.');
    }
  }
}
void testConnection();

export function isVerifiedOwner(user: User | null): boolean {
  if (!user) return false;
  return (
    user.emailVerified === true &&
    (user.email ?? '').toLowerCase() === OWNER_EMAIL.toLowerCase()
  );
}

export function encodeApkAuthBridgeCode(
  idToken?: string | null,
  accessToken?: string | null
): string | null {
  if (!idToken && !accessToken) return null;
  try {
    const json = JSON.stringify({
      idToken: idToken || undefined,
      accessToken: accessToken || undefined,
    });
    const encoded = btoa(unescape(encodeURIComponent(json)));
    return `ARIDOP1:${encoded}`;
  } catch {
    return idToken || null;
  }
}

export function extractGoogleBridgeCode(cred: UserCredential): string | null {
  const oauthCred = GoogleAuthProvider.credentialFromResult(cred);
  return encodeApkAuthBridgeCode(oauthCred?.idToken, oauthCred?.accessToken);
}

export async function signInWithApkBridgeCode(rawInput: string): Promise<UserCredential> {
  let token = rawInput.trim();
  if (!token) {
    throw new Error('Kode login APK kosong.');
  }

  // Extract token if full deep-link URL was pasted
  if (/^com\.apk\.heckking:\/\//i.test(token) || token.includes('token=')) {
    try {
      const normalized = token.replace(/^com\.apk\.heckking:\/\//i, 'https://apk.local/');
      const parsedUrl = new URL(normalized);
      const fromQuery = parsedUrl.searchParams.get('token');
      if (fromQuery) {
        token = fromQuery.trim();
      } else if (parsedUrl.hash.includes('token=')) {
        const hashParams = new URLSearchParams(parsedUrl.hash.replace(/^#/, ''));
        token = (hashParams.get('token') ?? token).trim();
      }
    } catch {
      // Fall back to raw token string
    }
  }

  let idToken: string | null = null;
  let accessToken: string | null = null;

  if (token.startsWith('ARIDOP1:')) {
    try {
      const b64 = token.slice('ARIDOP1:'.length).trim();
      const json = decodeURIComponent(escape(atob(b64)));
      const parsed = JSON.parse(json) as { idToken?: string; accessToken?: string };
      idToken = parsed.idToken ?? null;
      accessToken = parsed.accessToken ?? null;
    } catch {
      throw new Error('Format kode login APK tidak valid atau terpotong.');
    }
  } else if (token.split('.').length === 3) {
    idToken = token;
  } else {
    accessToken = token;
  }

  if (!idToken && !accessToken) {
    throw new Error('Token Google tidak ditemukan di dalam kode login.');
  }

  const credential = GoogleAuthProvider.credential(idToken, accessToken);
  return signInWithCredential(auth, credential);
}

export function openApkAuthBridgeInBrowser(): void {
  const bridgeUrl = `${getHostedWebAppUrl()}/?apk_auth=1`;
  const a = document.createElement('a');
  a.href = bridgeUrl;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export async function signInWithGoogle() {
  if (isApkRuntime()) {
    const err = new Error(
      'Login Google di APK menggunakan Browser Web Aridop agar bebas error redirect.'
    ) as Error & { code: string };
    err.code = 'auth/apk-bridge-required';
    throw err;
  }
  return signInWithPopup(auth, googleProvider);
}

export async function signInWithEmailPassword(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function sendOwnerVerificationEmail(user: User) {
  return sendEmailVerification(user);
}

export function getAuthErrorMessage(error: unknown): string {
  const code =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  const rawMessage = error instanceof Error ? error.message : String(error ?? '');

  switch (code) {
    case 'auth/apk-bridge-required':
      return 'Di dalam APK Android, gunakan "Masuk Google via Browser (APK)" atau Email & Sandi agar tidak terkena error "The requested action is invalid."';
    case 'auth/unauthorized-domain':
    case 'auth/operation-not-supported-in-this-environment':
      return 'Domain WebView APK tidak diizinkan untuk popup Google. Gunakan tombol "Masuk Google via Browser (APK)" atau login Email & Sandi.';
    case 'auth/operation-not-allowed':
      return 'Login Email & Sandi belum diaktifkan di Firebase Console (Authentication → Sign-in method → Email/Password).';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email, sandi, atau kode login APK tidak valid / sudah kedaluwarsa.';
    case 'auth/invalid-email':
      return 'Format alamat email tidak valid.';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan login. Silakan tunggu beberapa saat lalu coba lagi.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Jendela login Google ditutup sebelum selesai.';
    case 'auth/popup-blocked':
      return 'Popup login Google diblokir browser. Izinkan popup atau gunakan kode login APK.';
    case 'auth/web-storage-unsupported':
      return 'Penyimpanan sesi browser/WebView diblokir. Aktifkan cookie/DOM storage di pengaturan.';
    case 'auth/network-request-failed':
      return 'Gagal terhubung ke server autentikasi. Periksa koneksi internet Anda.';
    default:
      if (/requested action is invalid/i.test(rawMessage)) {
        return 'Redirect popup Google ditolak di WebView APK. Gunakan tombol "Masuk Google via Browser (APK)" atau Email & Sandi.';
      }
      return rawMessage && !rawMessage.startsWith('Firebase:')
        ? rawMessage
        : 'Login gagal. Silakan periksa akun atau koneksi internet lalu coba lagi.';
  }
}

export async function signOutOwner() {
  initializedOwnerUids.clear();
  return signOut(auth);
}

export interface SavedCobySnippet {
  id: string;
  ownerId: string;
  skill: CobySkillId;
  title: string;
  prompt: string;
  output: string;
  createdAtText: string;
}

export interface SnippetPageResult {
  items: SavedCobySnippet[];
  lastDoc: QueryDocumentSnapshot | null;
  hasMore: boolean;
}

export async function ensureOwnerMeta(user: User): Promise<void> {
  if (!isVerifiedOwner(user)) return;
  if (initializedOwnerUids.has(user.uid)) return;

  const path = `owners/${user.uid}`;
  const ref = doc(db, 'owners', user.uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: user.uid,
        email: OWNER_EMAIL,
        displayName: (user.displayName || "arie'x_x").slice(0, 120),
        snippetCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (typeof snap.data()?.snippetCount !== 'number') {
      // Backfill snippetCount once for existing owner records using an aggregation query
      const countQuery = query(
        collection(db, 'owners', user.uid, 'cobySnippets'),
        where('ownerId', '==', user.uid)
      );
      const countSnap = await getCountFromServer(countQuery);
      const count = Math.min(10000, Math.max(0, countSnap.data().count));
      await updateDoc(ref, {
        snippetCount: count,
        updatedAt: serverTimestamp(),
      });
    }
    initializedOwnerUids.add(user.uid);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listCobySnippetsPage(
  user: User,
  options?: {
    skillFilter?: 'all' | CobySkillId;
    cursor?: QueryDocumentSnapshot | null;
    pageSize?: number;
  }
): Promise<SnippetPageResult> {
  if (!isVerifiedOwner(user)) {
    return { items: [], lastDoc: null, hasMore: false };
  }

  const pageSize = Math.min(25, Math.max(1, options?.pageSize ?? SNIPPET_PAGE_SIZE));
  const path = `owners/${user.uid}/cobySnippets`;

  try {
    const constraints: QueryConstraint[] = [where('ownerId', '==', user.uid)];

    if (options?.skillFilter && options.skillFilter !== 'all') {
      constraints.push(where('skill', '==', options.skillFilter));
    }

    // Deterministic ordering with documentId() tie-breaker for cursor pagination
    constraints.push(orderBy('createdAt', 'desc'));
    constraints.push(orderBy(documentId(), 'desc'));

    if (options?.cursor) {
      constraints.push(startAfter(options.cursor));
    }

    // Fetch one extra item only to accurately detect whether another page exists
    constraints.push(limit(pageSize + 1));

    const q = query(collection(db, 'owners', user.uid, 'cobySnippets'), ...constraints);
    const snap = await getDocs(q);
    const hasMore = snap.docs.length > pageSize;
    const docs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;

    const items: SavedCobySnippet[] = docs.map((docSnap) => {
      const data = docSnap.data();
      const ts = data.createdAt instanceof Timestamp ? data.createdAt.toDate() : null;
      return {
        id: docSnap.id,
        ownerId: String(data.ownerId ?? user.uid),
        skill: (data.skill as CobySkillId) || 'general',
        title: String(data.title ?? ''),
        prompt: String(data.prompt ?? ''),
        output: String(data.output ?? ''),
        createdAtText: ts
          ? ts.toLocaleDateString('id-ID', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            })
          : 'Baru saja',
      };
    });

    return {
      items,
      lastDoc: docs.length > 0 ? docs[docs.length - 1] : null,
      hasMore,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCobySnippet(
  user: User,
  payload: {
    skill: CobySkillId;
    title: string;
    prompt: string;
    output: string;
  }
): Promise<SavedCobySnippet> {
  if (!isVerifiedOwner(user)) {
    throw new Error('Hanya akun pemilik yang dapat menyimpan snippet.');
  }
  await ensureOwnerMeta(user);

  const snippetId = `snip-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `owners/${user.uid}/cobySnippets/${snippetId}`;
  const title = payload.title.trim().slice(0, 140) || 'Snippet Coby';
  const prompt = payload.prompt.trim().slice(0, 4000) || '-';
  const output = payload.output.trim().slice(0, 20000) || '-';

  try {
    // Atomic write batch: create snippet + increment parent snippetCount together
    const batch = writeBatch(db);
    batch.set(doc(db, 'owners', user.uid, 'cobySnippets', snippetId), {
      ownerId: user.uid,
      skill: payload.skill,
      title,
      prompt,
      output,
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'owners', user.uid), {
      snippetCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    return {
      id: snippetId,
      ownerId: user.uid,
      skill: payload.skill,
      title,
      prompt,
      output,
      createdAtText: new Date().toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCobySnippet(user: User, snippetId: string): Promise<void> {
  if (!isVerifiedOwner(user)) return;
  await ensureOwnerMeta(user);

  const path = `owners/${user.uid}/cobySnippets/${snippetId}`;
  try {
    // Atomic write batch: delete snippet + decrement parent snippetCount together
    const batch = writeBatch(db);
    batch.delete(doc(db, 'owners', user.uid, 'cobySnippets', snippetId));
    batch.update(doc(db, 'owners', user.uid), {
      snippetCount: increment(-1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
