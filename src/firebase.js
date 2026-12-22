// src/firebase.js
import { initializeApp }              from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore }                from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyDDSr8Sui2riHPJL2vqwTIV0IA9XWOiLm4",
  authDomain: "dibsonai-test.firebaseapp.com",
  projectId: "dibsonai-test",
  storageBucket: "dibsonai-test.firebasestorage.app",
  messagingSenderId: "2358950177",
  appId: "1:2358950177:web:8a0224cf4fce8530156660",
  measurementId: "G-8KQ4JJNJLW"
};

const app = initializeApp(firebaseConfig);

export const auth           = getAuth(app);
export const db             = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();

// Request read-only access to Google Calendar
googleProvider.addScope('https://www.googleapis.com/auth/calendar.readonly');
