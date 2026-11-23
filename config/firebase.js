// Import the functions you need from the SDKs you need
import { initializeApp, getApps, getApp } from "firebase/app";
import { initializeFirestore, getFirestore } from "firebase/firestore";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAWmdHHNGMzYRASAXjmfz4jsvvTMJtcEw4",
  authDomain: "casevault-14f0d.firebaseapp.com",
  projectId: "casevault-14f0d",
  storageBucket: "casevault-14f0d.firebasestorage.app",
  messagingSenderId: "265736702329",
  appId: "1:265736702329:web:0410b1b6c92702fce107a8"
};

// Initialize Firebase
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

let db;
try {
  db = initializeFirestore(app, { experimentalAutoDetectLongPolling: true });
} catch {
  db = getFirestore(app); // already initialized (hot reload)
}

export { db, auth, googleProvider };