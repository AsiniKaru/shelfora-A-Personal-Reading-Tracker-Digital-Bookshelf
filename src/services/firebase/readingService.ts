// Firestore CRUD for reading sessions (calendar entries).

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../../config/firebase";

export interface ReadingSessionItem {
  id: string;
  bookId: string;
  bookTitle: string;
  date: string; // YYYY-MM-DD
  duration: number; // minutes
  pagesRead: number;
  notes: string;
  createdAt?: any;
}

export function listenToReadingSessions(
  uid: string,
  callback: (sessions: ReadingSessionItem[]) => void
) {
  const sessionsColRef = collection(db, "users", uid, "readingSessions");
  return onSnapshot(sessionsColRef, (snap) => {
    const list: ReadingSessionItem[] = snap.docs.map((d) => {
      const raw = d.data();
      return {
        id: d.id,
        bookId: raw.bookId || "",
        bookTitle: raw.bookTitle || "Reading Session",
        date: raw.date || "",
        duration: Number(raw.duration) || 0,
        pagesRead: Number(raw.pagesRead) || 0,
        notes: raw.notes || "",
        createdAt: raw.createdAt || null,
      };
    });
    callback(list);
  }, (error) => console.error("Could not load reading sessions:", error));
}

export async function createReadingSession(
  uid: string,
  session: Omit<ReadingSessionItem, "id" | "createdAt">
) {
  await addDoc(collection(db, "users", uid, "readingSessions"), {
    ...session,
    createdAt: serverTimestamp(),
  });
}

export async function deleteReadingSessionDoc(uid: string, sessionId: string) {
  await deleteDoc(doc(db, "users", uid, "readingSessions", sessionId));
}
