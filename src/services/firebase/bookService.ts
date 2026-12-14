// Firestore CRUD for the books inside a user's library.

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { db } from "../../config/firebase";
import type { ReadingStatusKey } from "../../constants/bookStatuses";

export interface BookItem {
  id: string;
  title: string;
  author: string;
  coverImage?: string;
  description?: string;
  genre?: string;
  isbn?: string;
  publicationYear?: string;
  totalPages: number;
  currentPage: number;
  status: ReadingStatusKey;
  rating: number;
  notes?: string;
  isFavourite: boolean;
  onShelf?: boolean;
  shelfId?: string;
  startDate?: string | null;
  finishDate?: string | null;
  createdAt?: any;
}

export function listenToBooks(
  uid: string,
  callback: (books: BookItem[]) => void
) {
  const booksColRef = collection(db, "users", uid, "books");
  return onSnapshot(booksColRef, (snap) => {
    const list: BookItem[] = snap.docs.map((d) => {
      const raw = d.data();
      return {
        id: d.id,
        title: raw.title || "Untitled",
        author: raw.author || "Unknown Author",
        coverImage: raw.coverImage || "",
        description: raw.description || "",
        genre: raw.genre || "General",
        isbn: raw.isbn || "",
        publicationYear: raw.publicationYear || "",
        totalPages: Number(raw.totalPages) || 0,
        currentPage: Number(raw.currentPage) || 0,
        status: raw.status || "want_to_read",
        rating: Number(raw.rating) || 0,
        notes: raw.notes || "",
        isFavourite: Boolean(raw.isFavourite),
        onShelf: raw.onShelf !== undefined ? Boolean(raw.onShelf) : true,
        shelfId: raw.shelfId || "main",
        startDate: raw.startDate || null,
        finishDate: raw.finishDate || null,
        createdAt: raw.createdAt || null,
      };
    });
    callback(list);
  }, (error) => console.error("Could not load books:", error));
}

export async function createBook(
  uid: string,
  book: Omit<BookItem, "id" | "createdAt">
) {
  const docRef = await addDoc(collection(db, "users", uid, "books"), {
    ...book,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function updateBookDoc(
  uid: string,
  bookId: string,
  patch: Partial<BookItem>
) {
  const bookRef = doc(db, "users", uid, "books", bookId);
  await setDoc(bookRef, patch, { merge: true });
}

export async function deleteBookDoc(uid: string, bookId: string) {
  await deleteDoc(doc(db, "users", uid, "books", bookId));
}
