import { initializeApp } from 'firebase/app';
import { initializeAuth, onAuthStateChanged, signInWithPopup, getRedirectResult, indexedDBLocalPersistence, browserLocalPersistence, browserPopupRedirectResolver, GoogleAuthProvider, signOut } from 'firebase/auth';
import { getFirestore, collection, doc, getDoc, getDocs, setDoc, deleteDoc } from 'firebase/firestore/lite';

const app = initializeApp({
  apiKey: "AIzaSyCZbYV3etql6EVsBc5Yv-UOzVouosHPC8Y",
  authDomain: "hilvana-eb4d9.firebaseapp.com",
  projectId: "hilvana-eb4d9",
  storageBucket: "hilvana-eb4d9.firebasestorage.app",
  messagingSenderId: "1012846261103",
  appId: "1:1012846261103:web:92c9aa5bd0696cb10dee9a"
});
// La sesión se guarda en el teléfono. La ventana de Google solo se prepara cuando hace falta entrar (así abre más rápido).
const auth = initializeAuth(app, {persistence: [indexedDBLocalPersistence, browserLocalPersistence]});
const db = getFirestore(app);
const CAL = 'https://www.googleapis.com/auth/calendar.readonly';
const provider = () => { const p = new GoogleAuthProvider(); p.addScope(CAL); p.setCustomParameters({prompt: 'select_account'}); return p; };
const pack = r => { if(!r) return null; const c = GoogleAuthProvider.credentialFromResult(r); return {token: c && c.accessToken || null, email: r.user && r.user.email || ''}; };

window.FB = {
  onUser: cb => onAuthStateChanged(auth, cb),
  warm: () => getRedirectResult(auth, browserPopupRedirectResolver).then(pack).catch(() => null),
  signIn: async () => pack(await signInWithPopup(auth, provider(), browserPopupRedirectResolver)),
  signOut: () => signOut(auth),
  list: async path => (await getDocs(collection(db, path))).docs.map(d => d.data()),
  get: async path => { const d = await getDoc(doc(db, path)); return d.exists() ? d.data() : null; },
  set: (path, data) => setDoc(doc(db, path), JSON.parse(JSON.stringify(data))),
  del: path => deleteDoc(doc(db, path))
};
window.dispatchEvent(new Event('fb-ready'));
