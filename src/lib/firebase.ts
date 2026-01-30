import { initializeApp, getApps } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyBFLHJepif31-DTPRoj6_PCho-O2scZ87I",
  authDomain: "job-preference.firebaseapp.com",
  databaseURL: "https://job-preference-default-rtdb.firebaseio.com",
  projectId: "job-preference",
  storageBucket: "job-preference.firebasestorage.app",
  messagingSenderId: "625770838082",
  appId: "1:625770838082:web:0e4915a9d79781807755db"
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);
