//Initializes Firebase App, Auth (with AsyncStorage persistence), and Firestore

import { initializeApp, getApps, getApp } from "firebase/app";
import { initializeAuth, getAuth, type Auth } from "firebase/auth";
// @ts-expect-error getReactNativePersistence is provided in RN bundle at runtime
import { getReactNativePersistence } from "@firebase/auth";
import {
  getFirestore,
  initializeFirestore,
  type Firestore,
} from "firebase/firestore";
import AsyncStorage from "@react-native-async-storage/async-storage";

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

let auth: Auth;
try {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
} catch {
  auth = getAuth(app);
}

// React Native cannot stream responses, so Firestore falls back to long
// polling. Without this the first connection can time out on some devices.
function createFirestore(): Firestore {
  try {
    return initializeFirestore(app, { experimentalForceLongPolling: true });
  } catch {
    // Already initialized (for example after a fast refresh).
    return getFirestore(app);
  }
}

export const db = createFirestore();

// Firestore prints a scary offline warning on the first Android connection
// even though it reconnects by itself. Hide just that message and keep every
// other Firestore error visible.
const logConsoleError = console.error;
console.error = (...args: any[]) => {
  const message = args.map((arg) => String(arg)).join(" ");
  if (message.includes("Could not reach Cloud Firestore backend")) return;
  logConsoleError(...args);
};

export { auth };
export default app;