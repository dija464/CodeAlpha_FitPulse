import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDYu5RnqErz1Y4LHqIxm_7Zfi9Ro6-UrA0",
  authDomain: "fitpulse-f9fca.firebaseapp.com",
  projectId: "fitpulse-f9fca",
  storageBucket: "fitpulse-f9fca.firebasestorage.app",
  messagingSenderId: "476960297347",
  appId: "1:476960297347:web:2898635b55e6f87df726b6"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();