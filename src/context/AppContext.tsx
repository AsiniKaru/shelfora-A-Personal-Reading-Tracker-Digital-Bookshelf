//Holds current user, auth actions (login, register, logout, reset password), books, reading sessions, and shelf settings

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
  updateProfile,
  type User,
} from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import { auth, db } from "../config/firebase";
import type {
  ReadingStatusKey,
  ShelfModeKey,
  ShelfThemeKey,
} from "../constants/options";

export interface BookItem {
  id: string;
  bookId: string;
  title: string;
  author: string;
  coverImage: string;
  description: string;
  genre: string;
  isbn: string;
  publicationYear: string;
  status: ReadingStatusKey;
  rating: number;
  notes: string;
  startDate: string | null;
  finishDate: string | null;
  totalPages: number;
  currentPage: number;
  isFavourite: boolean;
  onShelf: boolean;
}

export interface ReadingSession {
  id: string;
  sessionId: string;
  bookId: string;
  bookTitle: string;
  date: string;
  duration: number;
  pagesRead: number;
  notes: string;
}

export interface ShelfSettings {
  layout: ShelfModeKey;
  theme: ShelfThemeKey;
  selectedDecorations: string[];
}

export interface UserProfile {
  userId: string;
  name: string;
  email: string;
  profileImage: string;
  yearlyGoal: number;
}

interface AppContextValue {
  user: User | null;
  profile: UserProfile | null;
  books: BookItem[];
  readingSessions: ReadingSession[];
  shelfSettings: ShelfSettings;
  authLoading: boolean;
  dataLoading: boolean;
  register: (name: string, email: string, password: string) => Promise<User>;
  login: (email: string, password: string) => Promise<unknown>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updateUserProfile: (updates: Partial<UserProfile>) => Promise<void>;
  addBook: (bookData: Partial<BookItem>) => Promise<void>;
  updateBook: (bookId: string, updates: Partial<BookItem>) => Promise<void>;
  deleteBook: (bookId: string) => Promise<void>;
  addReadingSession: (sessionData: Partial<ReadingSession>) => Promise<void>;
  deleteReadingSession: (sessionId: string) => Promise<void>;
  updateShelfSettings: (updates: Partial<ShelfSettings>) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

const DEFAULT_SHELF_SETTINGS: ShelfSettings = {
  layout: "cover",
  theme: "minimalist",
  selectedDecorations: [],
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [books, setBooks] = useState<BookItem[]>([]);
  const [readingSessions, setReadingSessions] = useState<ReadingSession[]>([]);
  const [shelfSettings, setShelfSettings] = useState<ShelfSettings>(
    DEFAULT_SHELF_SETTINGS
  );
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);

      if (firebaseUser) {
        const userRef = doc(db, "users", firebaseUser.uid);
        const snap = await getDoc(userRef);

        if (!snap.exists()) {
          const initialProfile: UserProfile = {
            userId: firebaseUser.uid,
            name:
              firebaseUser.displayName ||
              firebaseUser.email?.split("@")[0] ||
              "Reader",
            email: firebaseUser.email || "",
            profileImage: "",
            yearlyGoal: 20,
          };
          await setDoc(userRef, {
            ...initialProfile,
            createdAt: serverTimestamp(),
          });
          setProfile(initialProfile);
        } else {
          const data = snap.data() as Partial<UserProfile>;
          setProfile({
            userId: firebaseUser.uid,
            name: data.name || firebaseUser.email?.split("@")[0] || "Reader",
            email: data.email || firebaseUser.email || "",
            profileImage: data.profileImage || "",
            yearlyGoal: data.yearlyGoal ?? 20,
          });
        }
      } else {
        setProfile(null);
        setBooks([]);
        setReadingSessions([]);
        setShelfSettings(DEFAULT_SHELF_SETTINGS);
      }

      setAuthLoading(false);
    });

    return unsubAuth;
  }, []);

  useEffect(() => {
    if (!user?.uid) return;

    setDataLoading(true);
    const uid = user.uid;

    const booksQuery = query(
      collection(db, "users", uid, "books"),
      orderBy("createdAt", "desc")
    );
    const unsubBooks = onSnapshot(booksQuery, (snapshot) => {
      const list: BookItem[] = snapshot.docs.map((d) => {
        const raw = d.data() as Partial<BookItem>;
        return {
          id: d.id,
          bookId: d.id,
          title: raw.title || "Untitled Book",
          author: raw.author || "Unknown Author",
          coverImage: raw.coverImage || "",
          description: raw.description || "",
          genre: raw.genre || "General",
          isbn: raw.isbn || "",
          publicationYear: raw.publicationYear || "",
          status: raw.status || "want_to_read",
          rating: Number(raw.rating) || 0,
          notes: raw.notes || "",
          startDate: raw.startDate ?? null,
          finishDate: raw.finishDate ?? null,
          totalPages: Number(raw.totalPages) || 0,
          currentPage: Number(raw.currentPage) || 0,
          isFavourite: Boolean(raw.isFavourite),
          onShelf: raw.onShelf !== undefined ? Boolean(raw.onShelf) : true,
        };
      });
      setBooks(list);
      setDataLoading(false);
    });

    const sessionsQuery = query(
      collection(db, "users", uid, "readingSessions"),
      orderBy("date", "desc")
    );
    const unsubSessions = onSnapshot(sessionsQuery, (snapshot) => {
      const list: ReadingSession[] = snapshot.docs.map((d) => {
        const raw = d.data() as Partial<ReadingSession>;
        return {
          id: d.id,
          sessionId: d.id,
          bookId: raw.bookId || "",
          bookTitle: raw.bookTitle || "",
          date: raw.date || "",
          duration: Number(raw.duration) || 0,
          pagesRead: Number(raw.pagesRead) || 0,
          notes: raw.notes || "",
        };
      });
      setReadingSessions(list);
    });

    const shelfRef = doc(db, "users", uid, "shelfSettings", "default");
    const unsubShelf = onSnapshot(shelfRef, (snap) => {
      if (snap.exists()) {
        const raw = snap.data() as Partial<ShelfSettings>;
        setShelfSettings({
          layout: raw.layout || "cover",
          theme: raw.theme || "minimalist",
          selectedDecorations: Array.isArray(raw.selectedDecorations)
            ? raw.selectedDecorations
            : [],
        });
      } else {
        setDoc(shelfRef, {
          ...DEFAULT_SHELF_SETTINGS,
          updatedAt: serverTimestamp(),
        });
      }
    });

    return () => {
      unsubBooks();
      unsubSessions();
      unsubShelf();
    };
  }, [user?.uid]);

  const register = async (name: string, email: string, password: string) => {
    const cred = await createUserWithEmailAndPassword(
      auth,
      email.trim(),
      password
    );
    const cleanName = name.trim() || email.split("@")[0];
    await updateProfile(cred.user, { displayName: cleanName });

    const profileData: UserProfile = {
      userId: cred.user.uid,
      name: cleanName,
      email: email.trim(),
      profileImage: "",
      yearlyGoal: 20,
    };

    await setDoc(
      doc(db, "users", cred.user.uid),
      { ...profileData, createdAt: serverTimestamp() },
      { merge: true }
    );
    setProfile(profileData);
    return cred.user;
  };

  const login = (email: string, password: string) =>
    signInWithEmailAndPassword(auth, email.trim(), password);

  const logout = () => signOut(auth);

  const resetPassword = (email: string) =>
    sendPasswordResetEmail(auth, email.trim());

  const updateUserProfile = async (updates: Partial<UserProfile>) => {
    if (!user?.uid) return;
    await setDoc(doc(db, "users", user.uid), updates, { merge: true });
    setProfile((prev) => (prev ? { ...prev, ...updates } : prev));
  };

  const addBook = async (bookData: Partial<BookItem>) => {
    if (!user?.uid) throw new Error("Not authenticated");
    await addDoc(collection(db, "users", user.uid, "books"), {
      title: bookData.title?.trim() || "Untitled Book",
      author: bookData.author?.trim() || "Unknown Author",
      coverImage: bookData.coverImage || "",
      description: bookData.description || "",
      genre: bookData.genre || "General",
      isbn: bookData.isbn || "",
      publicationYear: bookData.publicationYear || "",
      status: bookData.status || "want_to_read",
      rating: Number(bookData.rating) || 0,
      notes: bookData.notes || "",
      startDate: bookData.startDate ?? null,
      finishDate: bookData.finishDate ?? null,
      totalPages: Number(bookData.totalPages) || 0,
      currentPage: Number(bookData.currentPage) || 0,
      isFavourite: Boolean(bookData.isFavourite),
      onShelf: bookData.onShelf !== undefined ? Boolean(bookData.onShelf) : true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  };

  const updateBook = async (bookId: string, updates: Partial<BookItem>) => {
    if (!user?.uid || !bookId) return;
    await updateDoc(doc(db, "users", user.uid, "books", bookId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  };

  const deleteBook = async (bookId: string) => {
    if (!user?.uid || !bookId) return;
    await deleteDoc(doc(db, "users", user.uid, "books", bookId));
  };

  const addReadingSession = async (sessionData: Partial<ReadingSession>) => {
    if (!user?.uid) throw new Error("Not authenticated");
    await addDoc(collection(db, "users", user.uid, "readingSessions"), {
      bookId: sessionData.bookId || "",
      bookTitle: sessionData.bookTitle || "",
      date: sessionData.date || "",
      duration: Number(sessionData.duration) || 0,
      pagesRead: Number(sessionData.pagesRead) || 0,
      notes: sessionData.notes || "",
      createdAt: serverTimestamp(),
    });
  };

  const deleteReadingSession = async (sessionId: string) => {
    if (!user?.uid || !sessionId) return;
    await deleteDoc(
      doc(db, "users", user.uid, "readingSessions", sessionId)
    );
  };

  const updateShelfSettings = async (updates: Partial<ShelfSettings>) => {
    if (!user?.uid) return;
    await setDoc(
      doc(db, "users", user.uid, "shelfSettings", "default"),
      { ...updates, updatedAt: serverTimestamp() },
      { merge: true }
    );
  };

  return (
    <AppContext.Provider
      value={{
        user,
        profile,
        books,
        readingSessions,
        shelfSettings,
        authLoading,
        dataLoading,
        register,
        login,
        logout,
        resetPassword,
        updateUserProfile,
        addBook,
        updateBook,
        deleteBook,
        addReadingSession,
        deleteReadingSession,
        updateShelfSettings,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}