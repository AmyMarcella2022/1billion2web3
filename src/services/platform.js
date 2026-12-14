import {
  collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, deleteDoc,
  query, where, onSnapshot, serverTimestamp,
} from 'firebase/firestore';
import { onAuthStateChanged, sendPasswordResetEmail, sendEmailVerification } from 'firebase/auth';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { db, auth, app } from '../firebase';

export { onAuthStateChanged, serverTimestamp, onSnapshot, collection, doc, query, where };
export { db, auth };

export const norm = (email) => (email || '').trim().toLowerCase();

/* ---------- admins ---------- */
// Admin access works WITHOUT any Cloud Function:
//   admin = (email is on the admins/{email} list) AND (email is verified)   ← enforced by Firestore rules
// If the backend functions are deployed, the login also receives the `admin` permission (hasClaim), which
// the minting tools use. Returns { state, email, hasClaim, detail }:
//   'admin'  – allowed in
//   'verify' – on the admin list but the email isn't verified yet
//   'none'   – not on the admin list (detail 'rules' = Firestore rules not published)
//   'error'  – could not read the session
export const getAdminState = async (user) => {
  const email = norm(user.email);
  try {
    await user.reload(); // pick up a freshly verified email
  } catch (e) {
    /* offline — continue with the cached user */
  }
  let tok;
  try {
    tok = await user.getIdTokenResult(true);
  } catch (e) {
    return { state: 'error', email, detail: e.message };
  }
  const claims = tok.claims || {};
  if (claims.admin) return { state: 'admin', email, hasClaim: true };
  let listed = false;
  try {
    listed = (await getDoc(doc(db, 'admins', email))).exists();
  } catch (e) {
    return { state: 'none', email, detail: e.code === 'permission-denied' ? 'rules' : e.message };
  }
  if (!listed) return { state: 'none', email };
  if (!claims.email_verified) return { state: 'verify', email };
  return { state: 'admin', email, hasClaim: false };
};

export const sendVerify = (user) => sendEmailVerification(user);
export const isOnAdminList = async (email) => {
  try {
    return (await getDoc(doc(db, 'admins', norm(email)))).exists();
  } catch (e) {
    return false;
  }
};

// Only allow same-site paths as post-login redirects (blocks ?next=https://evil.com)
export const safeNext = (value) => (typeof value === 'string' && /^\/[^/\\]/.test(value) ? value : null);
export const nextFromUrl = () => safeNext(new URLSearchParams(window.location.search).get('next'));

export const callAdmin = (name, data = {}) => httpsCallable(getFunctions(app), name)(data).then((r) => r.data);
export const addAdmin = (email, addedBy) =>
  setDoc(doc(db, 'admins', norm(email)), { email: norm(email), addedBy, addedAt: serverTimestamp() });
export const removeAdmin = (email) => deleteDoc(doc(db, 'admins', norm(email)));

/* ---------- users ---------- */
export const findUserDoc = async (email) => {
  const q = query(collection(db, 'users'), where('email', '==', norm(email)));
  const snap = await getDocs(q);
  let found = null;
  snap.forEach((d) => {
    if (!found) found = { id: d.id, ...d.data() };
  });
  return found;
};
export const touchUser = (id, data) => updateDoc(doc(db, 'users', id), data);

export const sendReset = (email) => sendPasswordResetEmail(auth, norm(email));

/* ---------- support requests ---------- */
export const createSupportRequest = (data) =>
  addDoc(collection(db, 'supportRequests'), {
    ...data,
    email: norm(data.email),
    status: 'open',
    adminReply: '',
    seenByUser: true,
    createdAt: serverTimestamp(),
  });
export const updateSupportRequest = (id, data) => updateDoc(doc(db, 'supportRequests', id), data);
export const deleteSupportRequest = (id) => deleteDoc(doc(db, 'supportRequests', id));
export const getUnseenReplies = async (email) => {
  const q = query(
    collection(db, 'supportRequests'),
    where('email', '==', norm(email)),
    where('seenByUser', '==', false)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

/* ---------- feedback ---------- */
export const hasFeedback = async (email) => (await getDoc(doc(db, 'feedback', norm(email)))).exists();
export const submitFeedback = (email, name, rating, comment) =>
  setDoc(doc(db, 'feedback', norm(email)), {
    email: norm(email),
    name: name || '',
    rating,
    comment: (comment || '').trim(),
    createdAt: serverTimestamp(),
  });

/* ---------- chatbot FAQ (admin-managed answers) ---------- */
export const loadCustomFaqs = async () => {
  try {
    const snap = await getDocs(collection(db, 'botFaqs'));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (e) {
    return [];
  }
};
export const addFaq = (data) => addDoc(collection(db, 'botFaqs'), { ...data, createdAt: serverTimestamp() });
export const deleteFaq = (id) => deleteDoc(doc(db, 'botFaqs', id));

export const tsToDate = (ts) => (ts && ts.toDate ? ts.toDate() : null);
export const fmtDate = (ts) => {
  const d = tsToDate(ts);
  return d ? d.toLocaleString() : '—';
};

/* ---------- AI knowledge + settings (admin-managed) ---------- */
export const saveKnowledge = (id, data) =>
  id
    ? updateDoc(doc(db, 'botKnowledge', id), { ...data, updatedAt: serverTimestamp() })
    : addDoc(collection(db, 'botKnowledge'), { ...data, updatedAt: serverTimestamp() });
export const deleteKnowledge = (id) => deleteDoc(doc(db, 'botKnowledge', id));
export const saveBotSettings = (data) => setDoc(doc(db, 'botSettings', 'main'), data, { merge: true });
