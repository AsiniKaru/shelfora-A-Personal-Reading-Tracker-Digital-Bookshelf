// Firebase Authentication helpers and the user profile document.

import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  updateProfile,
  type User,
} from "firebase/auth";
import {
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { auth, db } from "../../config/firebase";
import { DEFAULT_SHELF_SETTINGS } from "./shelfService";

export const DEFAULT_YEARLY_GOAL = 20;

export interface UserProfileData {
  name: string;
  email: string;
  yearlyGoal: number;
}

export function listenToAuthChanges(
  callback: (user: User | null) => void
) {
  return onAuthStateChanged(auth, callback);
}

export function listenToUserProfile(
  uid: string,
  callback: (data: any | null) => void
) {
  return onSnapshot(
    doc(db, "users", uid),
    (snap) => {
      callback(snap.exists() ? snap.data() : null);
    },
    (error) => console.error("Could not load your profile:", error)
  );
}

export async function loginUser(email: string, password: string) {
  await signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function registerUser(
  name: string,
  email: string,
  password: string
) {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  await updateProfile(cred.user, { displayName: name.trim() });
  await setDoc(
    doc(db, "users", cred.user.uid),
    {
      name: name.trim(),
      email: email.trim(),
      yearlyGoal: DEFAULT_YEARLY_GOAL,
      shelfSettings: DEFAULT_SHELF_SETTINGS,
      createdAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function resetUserPassword(email: string) {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function logoutUser() {
  await signOut(auth);
}

export async function updateUserProfileDoc(
  uid: string,
  updates: Partial<UserProfileData>
) {
  await setDoc(doc(db, "users", uid), updates, { merge: true });
  if (updates.name && auth.currentUser) {
    await updateProfile(auth.currentUser, { displayName: updates.name });
  }
}

// Firebase needs a recent login before a password change or account deletion.
export async function reauthenticateUser(password: string) {
  const currentUser = auth.currentUser;
  if (!currentUser?.email) {
    throw new Error("You need to be signed in.");
  }
  const credential = EmailAuthProvider.credential(
    currentUser.email,
    password
  );
  await reauthenticateWithCredential(currentUser, credential);
}

export async function changePassword(
  currentPassword: string,
  newPassword: string
) {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error("You need to be signed in.");
  }
  await reauthenticateUser(currentPassword);
  await updatePassword(currentUser, newPassword);
}

export async function deleteUserProfileDoc() {
  const currentUser = auth.currentUser;
  if (!currentUser) return;
  await deleteDoc(doc(db, "users", currentUser.uid));
}

export async function deleteAuthUser() {
  const currentUser = auth.currentUser;
  if (!currentUser) return;
  await deleteUser(currentUser);
}
