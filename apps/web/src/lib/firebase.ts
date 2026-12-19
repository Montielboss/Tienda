import { initializeApp, getApps } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCZyYI9SN66IuEnBFs038u91l619h93VrA",
  authDomain: "impulso-market.firebaseapp.com",
  projectId: "impulso-market",
  messagingSenderId: "752146848972",
  appId: "1:752146848972:web:105387e99e3bcb8dc57669",
  measurementId: "G-M901H6PLBV",
};

export const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
export const db = getFirestore(app);
export const auth = getAuth(app);
